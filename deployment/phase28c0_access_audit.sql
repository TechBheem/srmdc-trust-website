-- READ ONLY: metadata only, no donor data or user emails.
BEGIN READ ONLY;
-- 1. Sensitive table RLS and effective privileges.
SELECT n.nspname AS schema_name,c.relname AS table_name,c.relrowsecurity AS rls_enabled,
       c.relforcerowsecurity AS force_rls,
       has_table_privilege('anon',c.oid,'SELECT') AS anon_select,
       has_table_privilege('authenticated',c.oid,'SELECT') AS authenticated_select
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname IN ('public','storage') AND c.relkind IN ('r','p','v','m')
AND (c.relname ~ '^(village_|temple_|admin_|donation|receipt|offline_|profiles)' OR (n.nspname='storage' AND c.relname IN ('objects','buckets')))
ORDER BY 1,2;
-- 2. Actual deployed policies (anonymous grants do not by themselves bypass RLS).
SELECT schemaname,tablename,policyname,permissive,roles,cmd,qual,with_check
FROM pg_policies WHERE schemaname IN ('public','storage')
AND (tablename ~ '^(village_|temple_|admin_|donation|receipt|offline_|profiles)' OR (schemaname='storage' AND tablename IN ('objects','buckets')))
ORDER BY 1,2,3;
-- 3. Public RPC entry points and sensitive report functions.
SELECT n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) AS arguments,
p.prosecdef AS security_definer,has_function_privilege('anon',p.oid,'EXECUTE') AS anon_execute,
has_function_privilege('authenticated',p.oid,'EXECUTE') AS authenticated_execute
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public' AND p.prokind='f'
AND (p.proname ~ '(village|bodabanda|temple|member|donat|receipt|admin|gallery|report)' OR p.prosecdef)
ORDER BY 2,3;
-- 4. Storage buckets and public status, no object paths.
SELECT id,public FROM storage.buckets ORDER BY id;
COMMIT;
