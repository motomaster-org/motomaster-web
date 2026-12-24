-- Migration 005: Add multi-slide hero banners, footer store address, and social links to store_settings
ALTER TABLE store_settings
  ADD COLUMN IF NOT EXISTS hero_banners JSON NULL AFTER hero_mobile_image_url,
  ADD COLUMN IF NOT EXISTS store_address TEXT NULL AFTER about_image_url,
  ADD COLUMN IF NOT EXISTS social_links JSON NULL AFTER store_address;

