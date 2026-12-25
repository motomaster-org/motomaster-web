-- Migration 006: Make offer banner text columns optional (image-only offer banner)
ALTER TABLE store_settings
  MODIFY COLUMN offer_eyebrow VARCHAR(120) NULL DEFAULT NULL,
  MODIFY COLUMN offer_title VARCHAR(160) NULL DEFAULT NULL,
  MODIFY COLUMN offer_subtitle TEXT NULL;

UPDATE store_settings
SET offer_eyebrow = NULL, offer_title = NULL, offer_subtitle = NULL
WHERE id = 1;
