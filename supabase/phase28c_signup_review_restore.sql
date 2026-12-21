BEGIN;

CREATE OR REPLACE FUNCTION public.phase28c_removed_signups()
RETURNS TABLE(user_id uuid, email text, created_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_srmdc_super_admin() IS NOT TRUE THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501';
  END IF;

  RETURN QUERY
  SELECT u.id, u.email::text, u.created_at
  FROM public.village_signup_review_removals r
  JOIN auth.users u ON u.id=r.user_id
  WHERE u.email IS NOT NULL AND u.email_confirmed_at IS NULL
    AND u.invited_at IS NULL AND NOT u.is_anonymous
    AND NULLIF(u.encrypted_password, '') IS NOT NULL
    AND EXISTS (SELECT 1 FROM auth.identities i WHERE i.user_id=u.id AND i.provider='email')
  ORDER BY r.removed_at DESC, u.id
  LIMIT 100;
END;
$$;

CREATE OR REPLACE FUNCTION public.phase28c_restore_signup_to_review(p_target uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_srmdc_super_admin() IS NOT TRUE THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('phase28c_signup_resend', 0));
  DELETE FROM public.village_signup_review_removals WHERE user_id=p_target;
END;
$$;

REVOKE ALL ON FUNCTION public.phase28c_removed_signups(), public.phase28c_restore_signup_to_review(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.phase28c_removed_signups(), public.phase28c_restore_signup_to_review(uuid)
  TO authenticated;

COMMIT;
