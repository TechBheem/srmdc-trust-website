BEGIN;
-- Only active Trust super administrators may manage ordinary village membership.
CREATE OR REPLACE FUNCTION public.phase28c_members(p_village uuid)
RETURNS TABLE(user_id uuid,email text,is_active boolean,created_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_srmdc_super_admin() THEN
   RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501';
 END IF;
 IF NOT EXISTS (SELECT 1 FROM public.villages v WHERE v.id=p_village AND v.is_active AND v.slug='bodabanda') THEN RAISE EXCEPTION 'Village unavailable'; END IF;
 RETURN QUERY SELECT m.user_id,u.email::text,m.is_active,m.created_at FROM public.village_portal_members m JOIN auth.users u ON u.id=m.user_id WHERE m.village_id=p_village ORDER BY u.email,m.user_id;
END; $$;
CREATE OR REPLACE FUNCTION public.phase28c_membership_set(p_village uuid,p_email text,p_active boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE target uuid; old_active boolean;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_srmdc_super_admin() THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 IF p_active IS NULL OR p_email IS NULL OR length(trim(p_email)) NOT BETWEEN 3 AND 254 THEN RAISE EXCEPTION 'Invalid request'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.villages v WHERE v.id=p_village AND v.is_active AND v.slug='bodabanda') THEN RAISE EXCEPTION 'Village unavailable'; END IF;
 SELECT u.id INTO STRICT target FROM auth.users u WHERE lower(u.email)=lower(trim(p_email)) AND u.email_confirmed_at IS NOT NULL;
 IF target=auth.uid() OR EXISTS (SELECT 1 FROM public.admin_profiles a WHERE a.user_id=target AND a.is_active) OR EXISTS (SELECT 1 FROM public.village_admins a WHERE a.user_id=target AND a.is_active) THEN RAISE EXCEPTION 'Administrator memberships are not managed here'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_village::text||target::text,0));
 SELECT m.is_active INTO old_active FROM public.village_portal_members m WHERE m.village_id=p_village AND m.user_id=target;
 IF old_active IS NULL AND NOT p_active THEN RAISE EXCEPTION 'No membership to disable'; END IF;
 IF old_active IS NOT DISTINCT FROM p_active THEN RETURN; END IF;
 INSERT INTO public.village_portal_members(village_id,user_id,is_active) VALUES(p_village,target,p_active)
 ON CONFLICT(village_id,user_id) DO UPDATE SET is_active=EXCLUDED.is_active;
 INSERT INTO public.village_audit_log(village_id,user_id,action,table_name,record_id,old_data,new_data)
 VALUES(p_village,auth.uid(),CASE WHEN p_active THEN 'membership_activated' ELSE 'membership_disabled' END,'village_portal_members',target::text,
 jsonb_build_object('is_active',old_active),jsonb_build_object('is_active',p_active));
EXCEPTION WHEN no_data_found OR too_many_rows THEN RAISE EXCEPTION 'No unique verified account found';
END; $$;
REVOKE ALL ON FUNCTION public.phase28c_members(uuid),public.phase28c_membership_set(uuid,text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.phase28c_members(uuid),public.phase28c_membership_set(uuid,text,boolean) TO authenticated;
COMMIT;
