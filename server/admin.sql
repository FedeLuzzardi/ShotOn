-- Dopo aver creato l'account dall'app, lo rende gestore di ShotOn. Si esegue in Supabase, SQL Editor.
insert into public.gestore(user_id) select id from auth.users where email='admin22@shoton.fedeluzzardi.github.io' on conflict do nothing;
select split_part(u.email,'@',1) as gestori from public.gestore g join auth.users u on u.id=g.user_id;
