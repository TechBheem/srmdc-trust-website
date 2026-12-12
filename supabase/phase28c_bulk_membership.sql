BEGIN;

CREATE OR REPLACE FUNCTION public.phase28c_bulk_membership(
  p_village uuid, p_emails text[], p_active boolean, p_apply boolean DEFAULT false
)
RETURNS TABLE(email text, status text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  address text;
  account_id uuid;
  verified boolean;
  anonymous_account boolean;
  current_access boolean;
  by_id boolean;
BEGIN
  IF auth.uid() IS NULL OR public.is_srmdc_super_admin() IS NOT TRUE THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501';
  END IF;
  IF p_active IS NULL OR p_apply IS NULL OR coalesce(cardinality(p_emails),0) NOT BETWEEN 1 AND 50 THEN
    RAISE EXCEPTION 'Provide 1 to 50 email addresses';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.villages v WHERE v.id=p_village AND v.is_active AND v.slug='bodabanda') THEN
    RAISE EXCEPTION 'Village unavailable';
  END IF;

  FOR address IN SELECT DISTINCT lower(trim(value)) FROM unnest(p_emails) AS item(value) ORDER BY 1
  LOOP
    email := address;
    status := 'Invalid email or user ID';
    by_id := NOT p_active AND address ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$';
    IF address IS NULL OR length(address)>254 OR (NOT by_id AND address !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$') THEN
      RETURN NEXT;
      CONTINUE;
    END IF;

    BEGIN
      SELECT u.id, u.email_confirmed_at IS NOT NULL, u.is_anonymous
        INTO STRICT account_id, verified, anonymous_account
      FROM auth.users u
      WHERE CASE WHEN by_id THEN u.id::text=address ELSE lower(u.email)=address END;
    EXCEPTION WHEN no_data_found OR too_many_rows THEN
      status := 'No unique account found';
      RETURN NEXT;
      CONTINUE;
    END;

    IF account_id=auth.uid()
      OR EXISTS (SELECT 1 FROM public.admin_profiles a WHERE a.user_id=account_id AND a.is_active)
      OR EXISTS (SELECT 1 FROM public.village_admins a WHERE a.user_id=account_id AND a.is_active) THEN
      status := 'Protected administrator';
    ELSIF p_active AND anonymous_account IS TRUE THEN
      status := 'Anonymous account';
    ELSIF p_active AND NOT verified THEN
      status := 'Awaiting email verification';
    ELSE
      IF p_apply THEN
        PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_village::text||account_id::text,0));
      END IF;
      SELECT m.is_active INTO current_access FROM public.village_portal_members m
      WHERE m.village_id=p_village AND m.user_id=account_id;

      IF current_access IS TRUE AND p_active THEN
        status := 'Already active';
      ELSIF current_access IS NOT TRUE AND NOT p_active THEN
        status := 'No active membership';
      ELSIF NOT p_apply THEN
        status := 'Ready';
      ELSE
        IF p_active THEN
          PERFORM public.phase28c_membership_set(p_village,address,true);
          status := 'Activated';
        ELSE
          UPDATE public.village_portal_members m SET is_active=false
          WHERE m.village_id=p_village AND m.user_id=account_id AND m.is_active;
          INSERT INTO public.village_audit_log(village_id,user_id,action,table_name,record_id,old_data,new_data)
          VALUES(p_village,auth.uid(),'membership_disabled','village_portal_members',account_id::text,
            jsonb_build_object('is_active',true),jsonb_build_object('is_active',false));
          status := 'Access removed';
        END IF;
      END IF;
    END IF;
    RETURN NEXT;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.phase28c_bulk_membership(uuid,text[],boolean,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.phase28c_bulk_membership(uuid,text[],boolean,boolean) TO authenticated;

COMMIT;
