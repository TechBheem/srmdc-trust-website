BEGIN;
CREATE OR REPLACE FUNCTION public.phase24_expense_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE a public.village_activities%ROWTYPE;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Use the Recycle Bin instead of permanent deletion';
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF NEW.village_id IS DISTINCT FROM OLD.village_id THEN
      RAISE EXCEPTION 'Village cannot be changed';
    END IF;
  END IF;
  SELECT * INTO a FROM public.village_activities
    WHERE id = NEW.activity_id AND village_id = NEW.village_id FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Select an activity in the same village';
  END IF;
  IF a.deleted_at IS NOT NULL OR a.status = 'cancelled' THEN
    IF TG_OP = 'INSERT' THEN
      RAISE EXCEPTION 'Select an active activity';
    ELSIF NEW.activity_id IS DISTINCT FROM OLD.activity_id THEN
      RAISE EXCEPTION 'Cannot transfer expenses to an archived activity';
    END IF;
  END IF;
  IF NEW.expense_amount <= 0 OR NEW.amount_paid < 0 OR NEW.amount_paid > NEW.expense_amount THEN
    RAISE EXCEPTION 'Invalid expense or payment amount';
  END IF;
  IF NEW.status <> 'cancelled' THEN
    NEW.status := CASE WHEN NEW.amount_paid = 0 THEN 'pending'
      WHEN NEW.amount_paid = NEW.expense_amount THEN 'paid' ELSE 'part_paid' END;
  END IF;
  NEW.updated_at := clock_timestamp();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.phase24_expense_guard() FROM PUBLIC;
COMMIT;
