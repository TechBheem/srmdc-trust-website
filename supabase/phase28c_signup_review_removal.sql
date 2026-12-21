BEGIN;

CREATE TABLE IF NOT EXISTS public.village_signup_review_removals (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  removed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  removed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.village_signup_review_removals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.village_signup_review_removals FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.phase28c_remove_signup_from_review(p_target uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_srmdc_super_admin() IS NOT TRUE THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('phase28c_signup_resend', 0));
  INSERT INTO public.village_signup_review_removals(user_id, removed_by)
  SELECT u.id, auth.uid() FROM auth.users u
  WHERE u.id=p_target AND u.email IS NOT NULL AND u.email_confirmed_at IS NULL
    AND u.invited_at IS NULL AND NOT u.is_anonymous
    AND NULLIF(u.encrypted_password, '') IS NOT NULL
    AND EXISTS (SELECT 1 FROM auth.identities i WHERE i.user_id=u.id AND i.provider='email')
  ON CONFLICT (user_id) DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.phase28c_remove_signup_from_review(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.phase28c_remove_signup_from_review(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.phase28c_pending_signups()
RETURNS TABLE(user_id uuid, email text, created_at timestamptz, retry_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_srmdc_super_admin() IS NOT TRUE THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501';
  END IF;

  RETURN QUERY
  SELECT u.id, u.email::text, u.created_at,
    (SELECT max(r.requested_at) + interval '5 minutes'
       FROM public.village_signup_confirmation_resends r WHERE r.target_id=u.id)
  FROM auth.users u
  WHERE u.email IS NOT NULL AND u.email_confirmed_at IS NULL
    AND NOT EXISTS (SELECT 1 FROM public.village_signup_review_removals d WHERE d.user_id=u.id)
    AND u.invited_at IS NULL AND NOT u.is_anonymous
    AND NULLIF(u.encrypted_password, '') IS NOT NULL
    AND EXISTS (SELECT 1 FROM auth.identities i WHERE i.user_id=u.id AND i.provider='email')
  ORDER BY u.created_at DESC, u.id
  LIMIT 100;
END;
$$;

CREATE OR REPLACE FUNCTION public.phase28c_reserve_signup_resend(p_actor uuid, p_target uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE target_email text;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.admin_profiles a
    WHERE a.user_id=p_actor AND a.is_active AND lower(a.role) IN ('super_admin', 'super admin')
  ) THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('phase28c_signup_resend', 0));
  SELECT u.email INTO target_email FROM auth.users u
  WHERE u.id=p_target AND u.email IS NOT NULL AND u.email_confirmed_at IS NULL
    AND NOT EXISTS (SELECT 1 FROM public.village_signup_review_removals d WHERE d.user_id=u.id)
    AND u.invited_at IS NULL AND NOT u.is_anonymous
    AND NULLIF(u.encrypted_password, '') IS NOT NULL
    AND EXISTS (SELECT 1 FROM auth.identities i WHERE i.user_id=u.id AND i.provider='email');
  IF target_email IS NULL THEN RAISE EXCEPTION 'No pending signup found'; END IF;

  IF (SELECT count(*) FROM public.village_signup_confirmation_resends
        WHERE requested_at > now()-interval '1 hour') >= 10
    OR EXISTS (SELECT 1 FROM public.village_signup_confirmation_resends
                 WHERE target_id=p_target AND requested_at > now()-interval '5 minutes') THEN
    RAISE EXCEPTION 'Confirmation resend rate limit' USING ERRCODE='P0001', HINT='resend_limit';
  END IF;

  INSERT INTO public.village_signup_confirmation_resends(target_id, actor_id) VALUES(p_target, p_actor);
  RETURN target_email;
END;
$$;

REVOKE ALL ON FUNCTION public.phase28c_pending_signups() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.phase28c_pending_signups() TO authenticated;
REVOKE ALL ON FUNCTION public.phase28c_reserve_signup_resend(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.phase28c_reserve_signup_resend(uuid, uuid) TO service_role;

COMMIT;
