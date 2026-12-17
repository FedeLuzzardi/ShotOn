-- Rende gestore di ShotOn un account già creato dall'app. Metti il nome utente, in minuscolo, al posto di NOME.
insert into public.gestore(user_id) select id from auth.users where email='NOME@shoton.fedeluzzardi.github.io' on conflict do nothing;
select split_part(u.email,'@',1) as gestori from public.gestore g join auth.users u on u.id=g.user_id;
