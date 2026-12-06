CREATE OR REPLACE FUNCTION public.apply_deposit_credit_on_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status <> 'pending' THEN
      RAISE EXCEPTION 'Only pending deposits can change status';
    END IF;

    IF NEW.status = 'approved' THEN
      UPDATE public.profiles
      SET credits = credits + NEW.credits_amount,
          updated_at = now()
      WHERE user_id = NEW.user_id;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Deposit owner profile not found';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER apply_deposit_credit_on_approval
BEFORE UPDATE OF status ON public.deposits
FOR EACH ROW
EXECUTE FUNCTION public.apply_deposit_credit_on_approval();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'profiles'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
  END IF;
END;
$$;