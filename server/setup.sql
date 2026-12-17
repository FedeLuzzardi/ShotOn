-- ShotOn: dati e foto di ogni account. Si esegue in Supabase, SQL Editor. Si può rieseguire.

-- Un rigo per ogni rullino, scatto, fotocamera, pellicola o preferenza.
-- up = quando è stato modificato sul telefono, at = quando è arrivato al server.
create table if not exists public.record(
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check(kind in('prefs','rolls','shots','cams','films')),
  id text not null check(length(id) between 1 and 40),
  up bigint not null,
  data jsonb not null check(pg_column_size(data)<16000),
  at timestamptz not null default clock_timestamp(),
  primary key(user_id,kind,id));
create index if not exists record_at on public.record(user_id,at,kind,id);

-- Ognuno vede e modifica solo i propri dati
alter table public.record enable row level security;
revoke all on public.record from anon,authenticated;
grant select,insert,update on public.record to authenticated;
drop policy if exists "leggo i miei" on public.record;
drop policy if exists "aggiungo i miei" on public.record;
drop policy if exists "modifico i miei" on public.record;
create policy "leggo i miei" on public.record for select to authenticated using((select auth.uid())=user_id);
create policy "aggiungo i miei" on public.record for insert to authenticated with check((select auth.uid())=user_id);
create policy "modifico i miei" on public.record for update to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);

-- Salva un gruppo di record. Se sul server ce n'è uno più recente, resta quello.
create or replace function public.salva(r jsonb) returns void language sql security invoker set search_path='' as $$
  insert into public.record as t(user_id,kind,id,up,data,at)
  select auth.uid(),x->>'kind',x->>'id',(x->>'up')::bigint,x->'data',clock_timestamp() from jsonb_array_elements(r) x
  on conflict(user_id,kind,id) do update set up=excluded.up,data=excluded.data,at=excluded.at where excluded.up>t.up $$;

-- Elimina il proprio account e tutti i suoi dati
create or replace function public.elimina_account() returns void language plpgsql security definer set search_path='' as $$
begin if auth.uid() is null then raise exception 'serve l''accesso'; end if;
  delete from auth.users where id=auth.uid(); end $$;

-- Password dimenticata. Si usa solo da qui: select shoton_nuova_password('nome','nuova password');
create or replace function public.shoton_nuova_password(nome text,nuova text) returns text language plpgsql security invoker set search_path='' as $$
declare u uuid; begin
  if length(nuova)<8 then return 'Almeno 8 caratteri'; end if;
  update auth.users set encrypted_password=extensions.crypt(nuova,extensions.gen_salt('bf',10)),updated_at=now() where email=lower(nome)||'@shoton.fedeluzzardi.github.io' returning id into u;
  if u is null then return 'Account non trovato'; end if;
  delete from auth.sessions where user_id=u; return 'Fatto'; end $$;

-- Chi gestisce ShotOn. L'elenco si modifica solo da qui (server/admin.sql), mai dall'app.
create table if not exists public.gestore(user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.gestore enable row level security;
revoke all on public.gestore from anon,authenticated;
create or replace function public.sono_admin() returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.gestore where user_id=auth.uid()) $$;
-- Gli altri account si leggono solo con queste funzioni, così non si mescolano mai con i propri dati
create or replace function public.admin_iscritti() returns table(id uuid,nome text,creato timestamptz,ultimo timestamptz,rullini bigint,scatti bigint,foto bigint) language plpgsql stable security definer set search_path='' as $$
begin if not public.sono_admin() then raise exception 'non consentito' using errcode='42501'; end if;
  return query select u.id,split_part(u.email,'@',1),u.created_at,max(r.at),
    count(*) filter(where r.kind='rolls' and not r.data ? 'del'),count(*) filter(where r.kind='shots' and not r.data ? 'del'),
    (select count(*) from storage.objects o where o.bucket_id='foto' and (storage.foldername(o.name))[1]=u.id::text)
  from auth.users u left join public.record r on r.user_id=u.id group by u.id,u.email,u.created_at order by max(r.at) desc nulls last; end $$;
create or replace function public.admin_dati(chi uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin if not public.sono_admin() then raise exception 'non consentito' using errcode='42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('kind',kind,'id',id,'data',data)),'[]') from public.record where user_id=chi); end $$;
create or replace function public.admin_password(chi uuid,nuova text) returns void language plpgsql security definer set search_path='' as $$
begin if not public.sono_admin() then raise exception 'non consentito' using errcode='42501'; end if;
  if length(nuova)<8 then raise exception 'almeno 8 caratteri'; end if;
  update auth.users set encrypted_password=extensions.crypt(nuova,extensions.gen_salt('bf',10)),updated_at=now() where id=chi;
  delete from auth.sessions where user_id=chi; end $$;
create or replace function public.admin_elimina(chi uuid) returns void language plpgsql security definer set search_path='' as $$
begin if not public.sono_admin() then raise exception 'non consentito' using errcode='42501'; end if;
  if chi=auth.uid() then raise exception 'il proprio account si elimina dalle impostazioni'; end if;
  delete from auth.users where id=chi; end $$;

revoke all on function public.salva(jsonb),public.elimina_account(),public.shoton_nuova_password(text,text),public.sono_admin(),public.admin_iscritti(),public.admin_dati(uuid),public.admin_password(uuid,text),public.admin_elimina(uuid) from public,anon,authenticated;
grant execute on function public.salva(jsonb),public.elimina_account(),public.sono_admin(),public.admin_iscritti(),public.admin_dati(uuid),public.admin_password(uuid,text),public.admin_elimina(uuid) to authenticated;

-- Foto: deposito privato, ognuno nella cartella con il proprio codice, solo JPEG fino a 4 MB
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('foto','foto',false,4194304,array['image/jpeg'])
on conflict(id) do update set public=false,file_size_limit=4194304,allowed_mime_types=array['image/jpeg'];
drop policy if exists "shoton leggo le mie foto" on storage.objects;
drop policy if exists "shoton carico le mie foto" on storage.objects;
drop policy if exists "shoton tolgo le mie foto" on storage.objects;
create policy "shoton leggo le mie foto" on storage.objects for select to authenticated using(bucket_id='foto' and ((storage.foldername(name))[1]=(select auth.uid())::text or (select public.sono_admin())));
create policy "shoton carico le mie foto" on storage.objects for insert to authenticated with check(bucket_id='foto' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "shoton tolgo le mie foto" on storage.objects for delete to authenticated using(bucket_id='foto' and ((storage.foldername(name))[1]=(select auth.uid())::text or (select public.sono_admin())));

select 'ShotOn: server pronto' as esito;
