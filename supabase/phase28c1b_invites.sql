BEGIN;
CREATE TABLE IF NOT EXISTS public.village_member_invites (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 email text NOT NULL,
 actor_id uuid NOT NULL REFERENCES auth.users(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL DEFAULT 'requested' CHECK(status IN ('requested','sent','failed')),
 invited_user_id uuid REFERENCES auth.users(id)
);
ALTER TABLE public.village_member_invites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.village_member_invites FROM PUBLIC,anon,authenticated;
GRANT SELECT,UPDATE ON public.village_member_invites TO service_role;
CREATE OR REPLACE FUNCTION public.phase28c_invite_reserve(p_actor uuid,p_email text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.admin_profiles a WHERE a.user_id=p_actor AND a.is_active AND lower(a.role) IN ('super_admin','super admin')) THEN
  RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501';
 END IF;
 IF p_email IS NULL OR length(p_email)>254 OR p_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' THEN RAISE EXCEPTION 'Invalid email'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('phase28c_invite',0));
 IF EXISTS(SELECT 1 FROM auth.users u WHERE lower(u.email)=lower(p_email)) THEN RAISE EXCEPTION 'Account already exists'; END IF;
 IF (SELECT count(*) FROM public.village_member_invites WHERE created_at>now()-interval '1 hour')>=10 THEN RAISE EXCEPTION 'Invitation rate limit'; END IF;
 IF EXISTS(SELECT 1 FROM public.village_member_invites WHERE email=lower(p_email) AND created_at>now()-interval '5 minutes') THEN RAISE EXCEPTION 'Please wait before retrying'; END IF;
 INSERT INTO public.village_member_invites(email,actor_id) VALUES(lower(p_email),p_actor) RETURNING id INTO result;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.phase28c_invite_reserve(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.phase28c_invite_reserve(uuid,text) TO service_role;
CREATE OR REPLACE FUNCTION public.phase28c_invites()
RETURNS TABLE(email text,status text,created_at timestamptz,verified boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_srmdc_super_admin() THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT i.email,i.status,i.created_at,(u.email_confirmed_at IS NOT NULL) FROM public.village_member_invites i LEFT JOIN auth.users u ON u.id=i.invited_user_id ORDER BY i.created_at DESC LIMIT 100;
END; $$;
CREATE OR REPLACE FUNCTION public.phase28c_members_v2(p_village uuid)
RETURNS TABLE(user_id uuid,email text,is_active boolean,created_at timestamptz,protected boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_srmdc_super_admin() THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT m.user_id,m.email,m.is_active,m.created_at,
 (m.user_id=auth.uid() OR EXISTS(SELECT 1 FROM public.admin_profiles a WHERE a.user_id=m.user_id AND a.is_active) OR EXISTS(SELECT 1 FROM public.village_admins a WHERE a.user_id=m.user_id AND a.is_active))
 FROM public.phase28c_members(p_village) m;
END; $$;
REVOKE ALL ON FUNCTION public.phase28c_invites(),public.phase28c_members_v2(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.phase28c_invites(),public.phase28c_members_v2(uuid) TO authenticated;
COMMIT;
