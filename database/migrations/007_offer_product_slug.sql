-- Migration 007: Add offer_product_slug to store_settings for Offer Banner "Shop Now" button target
ALTER TABLE store_settings
  ADD COLUMN IF NOT EXISTS offer_product_slug VARCHAR(160) NULL AFTER offer_mobile_image_url;

