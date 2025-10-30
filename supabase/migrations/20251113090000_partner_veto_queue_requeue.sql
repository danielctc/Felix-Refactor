-- Reset veto queue timestamps when a veto row returns to pending
CREATE OR REPLACE FUNCTION public.partner_veto_queue_set_requeue_timestamps()
RETURNS trigger AS $$
BEGIN
  IF NEW.status = 'pending' THEN
    NEW.enqueued_at = now();
    NEW.processed_at = NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_requeue_timestamps_partner_veto_queue ON public.partner_veto_queue;

CREATE TRIGGER set_requeue_timestamps_partner_veto_queue
BEFORE UPDATE ON public.partner_veto_queue
FOR EACH ROW
EXECUTE FUNCTION public.partner_veto_queue_set_requeue_timestamps();
