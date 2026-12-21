BEGIN;
CREATE OR REPLACE FUNCTION public.import_paper_village_receipts(p_village_id uuid, p_book_id uuid, p_rows jsonb)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    entry record;
    selected_receipt uuid;
    selected_payment uuid;
    matches integer;
    imported integer := 0;
BEGIN
    IF auth.uid() IS NULL OR public.is_village_admin(p_village_id) IS DISTINCT FROM TRUE THEN
        RAISE EXCEPTION 'Village administrator access is required' USING ERRCODE = '42501';
    END IF;
    IF jsonb_typeof(p_rows) IS DISTINCT FROM 'array' THEN
        RAISE EXCEPTION 'Expected an array of receipts';
    END IF;
    IF jsonb_array_length(p_rows) NOT BETWEEN 1 AND 100 THEN
        RAISE EXCEPTION 'Import 1–100 receipts at a time';
    END IF;
    IF EXISTS (SELECT 1 FROM jsonb_array_elements(p_rows) AS j(item)
               GROUP BY item->>'receipt_number' HAVING count(*) > 1) THEN
        RAISE EXCEPTION 'The same paper receipt appears more than once';
    END IF;

    -- Lock all receipts before posting any row to coordinate with single-receipt entry.
    PERFORM r.id FROM public.offline_receipts r
    WHERE r.village_id = p_village_id AND r.book_id = p_book_id
      AND r.receipt_number IN (SELECT item->>'receipt_number' FROM jsonb_array_elements(p_rows) AS j(item))
    ORDER BY r.id FOR UPDATE;

    FOR entry IN SELECT item, line FROM jsonb_array_elements(p_rows) WITH ORDINALITY AS j(item,line)
    LOOP
        BEGIN
            SELECT r.id INTO STRICT selected_receipt FROM public.offline_receipts r
            WHERE r.village_id = p_village_id AND r.book_id = p_book_id
              AND r.receipt_number = entry.item->>'receipt_number' AND r.status = 'reserved';

            selected_payment := NULL;
            CASE entry.item->>'posting'
                WHEN 'link_payment' THEN
                    SELECT count(*), (array_agg(p.id))[1] INTO matches, selected_payment
                    FROM public.village_commitment_payments p
                    WHERE p.village_id = p_village_id AND p.receipt_number = entry.item->>'payment_receipt_number';
                    IF matches <> 1 THEN
                        RAISE EXCEPTION 'Existing payment receipt number must match exactly one payment in the village';
                    END IF;
                WHEN 'existing_commitment' THEN
                    IF nullif(entry.item->>'commitment_id', '') IS NULL THEN
                        RAISE EXCEPTION 'Commitment ID is required';
                    END IF;
                WHEN 'new_donor' THEN NULL;
                ELSE RAISE EXCEPTION 'Unknown posting option';
            END CASE;

            PERFORM public.post_paper_village_donation(
                selected_receipt,
                CASE WHEN entry.item->>'posting' = 'existing_commitment' THEN (entry.item->>'commitment_id')::uuid END,
                selected_payment, entry.item->'details'
            );
            imported := imported + 1;
        EXCEPTION
            WHEN no_data_found THEN
                RAISE EXCEPTION 'Receipt % is not reserved in the selected book', entry.item->>'receipt_number';
            WHEN OTHERS THEN
                RAISE EXCEPTION 'Receipt %: %', entry.item->>'receipt_number', SQLERRM;
        END;
    END LOOP;
    RETURN imported;
END;
$$;
REVOKE ALL ON FUNCTION public.import_paper_village_receipts(uuid,uuid,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.import_paper_village_receipts(uuid,uuid,jsonb) TO authenticated;
COMMIT;
