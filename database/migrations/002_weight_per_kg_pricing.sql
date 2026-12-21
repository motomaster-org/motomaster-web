-- MotoMaster Per-KG Weight Shipping Pricing Migration (002)
-- Safe, additive migration for MySQL / TiDB Cloud.

ALTER TABLE store_settings
  ADD COLUMN IF NOT EXISTS weight_pricing_mode ENUM('per_kg', 'slabs') NOT NULL DEFAULT 'per_kg',
  ADD COLUMN IF NOT EXISTS weight_base_grams INT UNSIGNED NOT NULL DEFAULT 1000,
  ADD COLUMN IF NOT EXISTS weight_base_charge DECIMAL(10,2) NOT NULL DEFAULT 99.00,
  ADD COLUMN IF NOT EXISTS weight_additional_kg_charge DECIMAL(10,2) NOT NULL DEFAULT 50.00;
