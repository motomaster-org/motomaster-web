-- MotoMaster Hybrid Shipping System Migration (001)
-- Safe, additive migration for MySQL / TiDB Cloud. Preserves all existing records.

-- 1. Store settings: non-weight-based shipping & weight-based slabs
ALTER TABLE store_settings
  ADD COLUMN IF NOT EXISTS non_weight_shipping_enabled TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS non_weight_fixed_charge DECIMAL(10,2) NOT NULL DEFAULT 149.00,
  ADD COLUMN IF NOT EXISTS non_weight_free_shipping_threshold DECIMAL(10,2) NOT NULL DEFAULT 1000.00,
  ADD COLUMN IF NOT EXISTS weight_shipping_slabs JSON NULL;

-- 2. Products: shipping_type, weight, weight_unit, and admin review flag for legacy products
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS shipping_type ENUM('weight_based', 'non_weight_based') NOT NULL DEFAULT 'non_weight_based',
  ADD COLUMN IF NOT EXISTS weight DECIMAL(10,3) NULL,
  ADD COLUMN IF NOT EXISTS weight_unit ENUM('g', 'kg') NOT NULL DEFAULT 'g',
  ADD COLUMN IF NOT EXISTS shipping_review_required TINYINT(1) NOT NULL DEFAULT 0;

-- Flag pre-existing products without weights so admin can review and confirm their shipping type
UPDATE products
SET shipping_review_required = 1
WHERE weight IS NULL AND shipping_type = 'non_weight_based';

-- 3. Orders & order_items: hybrid shipping breakdown
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS weight_shipping_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS non_weight_shipping_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS total_shipping_weight_grams DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS non_weight_shipping_free TINYINT(1) NOT NULL DEFAULT 0;

ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS shipping_type ENUM('weight_based', 'non_weight_based') NOT NULL DEFAULT 'non_weight_based',
  ADD COLUMN IF NOT EXISTS unit_weight_grams DECIMAL(10,2) NULL;
