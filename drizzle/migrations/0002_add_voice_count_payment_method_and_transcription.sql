ALTER TYPE public.service_type ADD VALUE IF NOT EXISTS 'transcricao';
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS voice_count integer;
ALTER TABLE public.deposits ADD COLUMN IF NOT EXISTS payment_method text;