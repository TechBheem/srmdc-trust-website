BEGIN;
CREATE OR REPLACE FUNCTION public.phase27f3_public_gallery_object(p_bucket text,p_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(
 SELECT 1 FROM public.village_gallery_media m
 JOIN public.village_gallery_events e ON e.id=m.event_id AND e.village_id=m.village_id
 JOIN public.villages v ON v.id=m.village_id
 WHERE v.is_active AND m.public_approved AND m.is_published AND e.is_published
 AND m.deleted_at IS NULL AND e.deleted_at IS NULL
 AND ((p_bucket='village-gallery' AND m.storage_path IS NULL AND m.media_url=p_path
 AND p_path LIKE m.village_id::text||'/'||m.event_id::text||'/%')
 OR (p_bucket='village-records-private' AND m.storage_path=p_path
 AND p_path LIKE m.village_id::text||'/%'
 AND NOT EXISTS(SELECT 1 FROM public.village_documents d WHERE d.storage_path=p_path)))
 AND p_path ~* '[.](png|jpe?g|webp|mp4|webm)$'
 );
$$;
REVOKE ALL ON FUNCTION public.phase27f3_public_gallery_object(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.phase27f3_public_gallery_object(text,text) TO anon,authenticated;
CREATE OR REPLACE FUNCTION public.phase27f4_public_gallery(p_slug text)
RETURNS TABLE(event_id uuid,event_title text,event_title_telugu text,event_date date,media_id uuid,media_type text,media_title text,caption text,bucket_id text,object_path text,is_cover boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT g.*,m.is_cover FROM public.phase27f3_public_gallery(p_slug) g
 JOIN public.village_gallery_media m ON m.id=g.media_id
 ORDER BY g.event_date DESC NULLS LAST,g.event_id,m.display_order,m.id;
$$;
REVOKE ALL ON FUNCTION public.phase27f4_public_gallery(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.phase27f4_public_gallery(text) TO anon,authenticated;
COMMIT;
