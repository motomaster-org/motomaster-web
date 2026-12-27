-- Moto Master Car Care — Hostinger MySQL Schema (mysql2 compatible, no Prisma)
-- Engine: InnoDB / utf8mb4

CREATE TABLE IF NOT EXISTS store_settings (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY DEFAULT 1,
  store_name VARCHAR(120) NOT NULL DEFAULT 'Moto Master Car Care',
  tagline VARCHAR(255) NOT NULL DEFAULT 'Car care for the detail-minded.',
  currency_code VARCHAR(10) NOT NULL DEFAULT 'INR',
  currency_symbol VARCHAR(8) NOT NULL DEFAULT '₹',
  free_shipping_threshold DECIMAL(10,2) NOT NULL DEFAULT 4999.00,
  shipping_fee DECIMAL(10,2) NOT NULL DEFAULT 149.00,
  non_weight_shipping_enabled TINYINT(1) NOT NULL DEFAULT 1,
  non_weight_fixed_charge DECIMAL(10,2) NOT NULL DEFAULT 149.00,
  non_weight_free_shipping_threshold DECIMAL(10,2) NOT NULL DEFAULT 1000.00,
  weight_pricing_mode ENUM('per_kg', 'slabs') NOT NULL DEFAULT 'per_kg',
  weight_base_grams INT UNSIGNED NOT NULL DEFAULT 1000,
  weight_base_charge DECIMAL(10,2) NOT NULL DEFAULT 99.00,
  weight_additional_kg_charge DECIMAL(10,2) NOT NULL DEFAULT 50.00,
  weight_shipping_slabs JSON NULL,
  announcement_text VARCHAR(255) NOT NULL DEFAULT 'Complimentary shipping on orders ₹4,999+',
  header_badge_text VARCHAR(160) NOT NULL DEFAULT 'Authorized Rupes & Menzerna Detailing Store',
  hero_eyebrow VARCHAR(120) NOT NULL DEFAULT 'Moto Master Car Care',
  hero_title VARCHAR(160) NOT NULL DEFAULT 'Care for the drive.',
  hero_subtitle TEXT NOT NULL,
  hero_image_url TEXT NOT NULL,
  hero_mobile_image_url TEXT NULL,
  hero_banners JSON NULL,
  offer_eyebrow VARCHAR(120) NULL DEFAULT NULL,
  offer_title VARCHAR(160) NULL DEFAULT NULL,
  offer_subtitle TEXT NULL,
  offer_image_url TEXT NOT NULL,
  offer_mobile_image_url TEXT NULL,
  offer_product_slug VARCHAR(160) NULL,
  logo_url TEXT NOT NULL,
  support_email VARCHAR(190) NOT NULL DEFAULT 'motomastercarcare@gmail.com',
  dispatch_hours VARCHAR(160) NOT NULL DEFAULT 'Mon – Sat, 9:30 AM – 6:30 PM IST',
  footer_badge_text VARCHAR(160) NOT NULL DEFAULT 'Rupes & Menzerna Paint Correction Specialists',
  about_text TEXT NOT NULL,
  about_image_url TEXT NULL,
  store_address TEXT NULL,
  location_url TEXT NULL,
  social_links JSON NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(32) NULL,
  password_hash VARCHAR(255) NOT NULL,
  -- Explicit MySQL RBAC role: 'customer' for storefront shoppers, 'admin' for Admin Console
  role ENUM('customer', 'admin') NOT NULL DEFAULT 'customer',
  email_verified TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS password_resets (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  email VARCHAR(190) NOT NULL,
  code_hash VARCHAR(128) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  used_at TIMESTAMP NULL,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_password_resets_email (email),
  CONSTRAINT fk_password_resets_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_addresses (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  label VARCHAR(60) NOT NULL DEFAULT 'Home',
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  line1 VARCHAR(255) NOT NULL,
  line2 VARCHAR(255) NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  postal_code VARCHAR(30) NOT NULL,
  country VARCHAR(80) NOT NULL DEFAULT 'India',
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_addresses_user (user_id),
  CONSTRAINT fk_addresses_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS brands (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(120) NOT NULL,
  logo_url TEXT NULL,
  description TEXT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_brands_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  parent_id INT UNSIGNED NULL,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(120) NOT NULL,
  description VARCHAR(255) NULL,
  image_url TEXT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  UNIQUE KEY uq_categories_slug (slug),
  KEY idx_categories_parent (parent_id),
  CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id) REFERENCES categories (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(160) NOT NULL,
  sku VARCHAR(80) NOT NULL,
  name VARCHAR(180) NOT NULL,
  subtitle VARCHAR(255) NOT NULL,
  brand_id INT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NULL,
  price DECIMAL(10,2) NOT NULL,
  compare_at_price DECIMAL(10,2) NULL,
  pack_count TINYINT UNSIGNED NULL,
  volume_label VARCHAR(60) NOT NULL DEFAULT '1000 ml',
  cut_level TINYINT UNSIGNED NULL,
  gloss_level TINYINT UNSIGNED NULL,
  description TEXT NOT NULL,
  how_to_use TEXT NOT NULL,
  primary_image_url TEXT NOT NULL,
  gallery_urls JSON NULL,
  size_variants JSON NULL,
  stock_qty INT NOT NULL DEFAULT 25,
  is_new_arrival TINYINT(1) NOT NULL DEFAULT 0,
  is_best_seller TINYINT(1) NOT NULL DEFAULT 0,
  best_seller_rank INT NULL,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  shipping_type ENUM('weight_based', 'non_weight_based') NOT NULL DEFAULT 'non_weight_based',
  weight DECIMAL(10,3) NULL,
  weight_unit ENUM('g', 'kg') NOT NULL DEFAULT 'g',
  shipping_review_required TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_products_slug (slug),
  UNIQUE KEY uq_products_sku (sku),
  KEY idx_products_brand (brand_id),
  KEY idx_products_category (category_id),
  KEY idx_products_active (is_active),
  CONSTRAINT fk_products_brand FOREIGN KEY (brand_id) REFERENCES brands (id) ON DELETE RESTRICT,
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS wishlists (
  user_id BIGINT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, product_id),
  CONSTRAINT fk_wishlists_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_wishlists_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(40) NOT NULL,
  tracking_token VARCHAR(64) NOT NULL,
  user_id BIGINT UNSIGNED NULL,
  checkout_type ENUM('account', 'guest') NOT NULL DEFAULT 'guest',
  customer_name VARCHAR(120) NOT NULL,
  customer_email VARCHAR(190) NOT NULL,
  customer_phone VARCHAR(32) NOT NULL,
  shipping_line1 VARCHAR(255) NOT NULL,
  shipping_line2 VARCHAR(255) NULL,
  shipping_city VARCHAR(100) NOT NULL,
  shipping_state VARCHAR(100) NOT NULL,
  shipping_postal_code VARCHAR(30) NOT NULL,
  shipping_country VARCHAR(80) NOT NULL DEFAULT 'India',
  order_notes TEXT NULL,
  currency_code VARCHAR(10) NOT NULL DEFAULT 'INR',
  subtotal DECIMAL(10,2) NOT NULL,
  shipping_fee DECIMAL(10,2) NOT NULL,
  weight_shipping_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  non_weight_shipping_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  total_shipping_weight_grams DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  non_weight_shipping_free TINYINT(1) NOT NULL DEFAULT 0,
  discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  total_amount DECIMAL(10,2) NOT NULL,
  payment_provider ENUM('razorpay', 'razorpay_demo') NOT NULL DEFAULT 'razorpay',
  payment_status ENUM('pending', 'paid', 'failed', 'refunded') NOT NULL DEFAULT 'pending',
  razorpay_order_id VARCHAR(100) NULL,
  razorpay_payment_id VARCHAR(100) NULL,
  razorpay_signature VARCHAR(255) NULL,
  order_status ENUM('pending_payment', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending_payment',
  tracking_number VARCHAR(100) NULL,
  tracking_carrier VARCHAR(100) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_orders_number (order_number),
  UNIQUE KEY uq_orders_token (tracking_token),
  KEY idx_orders_user (user_id),
  KEY idx_orders_email (customer_email),
  KEY idx_orders_razorpay (razorpay_order_id),
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NULL,
  product_name VARCHAR(180) NOT NULL,
  brand_name VARCHAR(100) NOT NULL,
  sku VARCHAR(80) NOT NULL,
  pack_count TINYINT UNSIGNED NULL,
  image_url TEXT NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  line_total DECIMAL(10,2) NOT NULL,
  shipping_type ENUM('weight_based', 'non_weight_based') NOT NULL DEFAULT 'non_weight_based',
  unit_weight_grams DECIMAL(10,2) NULL,
  KEY idx_order_items_order (order_id),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS email_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NULL,
  recipient_email VARCHAR(190) NOT NULL,
  template_type VARCHAR(60) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  provider VARCHAR(40) NOT NULL DEFAULT 'brevo',
  provider_message_id VARCHAR(160) NULL,
  status ENUM('sent', 'skipped_unconfigured', 'failed') NOT NULL,
  error_message TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_email_logs_order (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS media_assets (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  public_id VARCHAR(255) NOT NULL,
  url TEXT NOT NULL,
  folder VARCHAR(120) NOT NULL DEFAULT 'motomaster',
  width INT NULL,
  height INT NULL,
  format VARCHAR(20) NULL,
  bytes INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  status ENUM('subscribed', 'unsubscribed') NOT NULL DEFAULT 'subscribed',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_newsletter_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contact_messages (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(32) NOT NULL DEFAULT '',
  subject VARCHAR(160) NOT NULL DEFAULT 'General Inquiry',
  message TEXT NOT NULL,
  status ENUM('new', 'read', 'resolved') NOT NULL DEFAULT 'new',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_contact_messages_status (status),
  KEY idx_contact_messages_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

