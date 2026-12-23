-- MotoMaster Mobile Responsive Banner Images Migration (003)
ALTER TABLE store_settings
  ADD COLUMN IF NOT EXISTS hero_mobile_image_url TEXT NULL,
  ADD COLUMN IF NOT EXISTS offer_mobile_image_url TEXT NULL;
