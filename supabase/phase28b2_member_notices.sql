BEGIN;
CREATE OR REPLACE FUNCTION public.phase28_member_notices()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE vid uuid := public.phase28_member_village(); result jsonb;
BEGIN
 IF vid IS NULL THEN RAISE EXCEPTION 'Village membership required' USING ERRCODE='42501'; END IF;
 SELECT COALESCE(jsonb_agg(to_jsonb(q) ORDER BY q.created_at DESC,q.id),'[]'::jsonb) INTO result
 FROM (
 SELECT 'activity:'||a.id::text AS id, COALESCE(NULLIF(a.name_telugu,''),a.name) AS title,'activities'::text AS section,a.created_at
 FROM public.village_activities a WHERE a.village_id=vid AND a.is_published AND a.deleted_at IS NULL AND a.status<>'cancelled'
 UNION ALL
 SELECT 'album:'||g.event_id::text,COALESCE(NULLIF(g.event_title_telugu,''),g.event_title),'gallery',MAX(m.created_at)
 FROM public.phase27f4_public_gallery('bodabanda') g JOIN public.village_gallery_media m ON m.id=g.media_id AND m.village_id=vid
 GROUP BY g.event_id,g.event_title_telugu,g.event_title
 ORDER BY created_at DESC,id LIMIT 50
 ) q;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.phase28_member_notices() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.phase28_member_notices() TO authenticated;
COMMIT;
NOTIFY pgrst,'reload schema';
