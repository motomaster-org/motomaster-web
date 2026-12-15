-- Moto Master Car Care — Seed Data SQL
-- Safe to paste into TiDB Cloud SQL Editor or Hostinger phpMyAdmin after running database/schema.sql.
-- Note: The initial admin user is created by `pnpm db:setup` so its password is scrypt-hashed.

USE motomaster;

INSERT INTO store_settings (
  id, store_name, tagline, currency_code, currency_symbol, free_shipping_threshold,
  shipping_fee, announcement_text, header_badge_text, hero_eyebrow, hero_title, hero_subtitle,
  hero_image_url, offer_eyebrow, offer_title, offer_subtitle, offer_image_url, logo_url,
  support_email, dispatch_hours, footer_badge_text, about_text
) VALUES (
  1,
  'Moto Master Car Care',
  'Car care for the detail-minded.',
  'INR',
  '₹',
  4999.00,
  149.00,
  'Complimentary shipping on orders ₹4,999+',
  'Authorized Rupes & Menzerna Detailing Store',
  'Moto Master Car Care',
  'Care for the drive.',
  'Polishes and compounds for paint correction, refinement, and a high-gloss finish.',
  '/assets/after-dark.webp',
  '03 / Shipping offer',
  'Free shipping on orders ₹4,999+',
  'Mix and match polishes and compounds. No code needed.',
  '/assets/moto-offer.webp',
  '/assets/moto-master-logo.webp',
  'orders@motomaster.in',
  'Mon – Sat, 9:30 AM – 6:30 PM IST',
  'Rupes & Menzerna Paint Correction Specialists',
  'Moto Master Car Care brings together professional paint correction and finishing systems from Rupes and Menzerna—from heavy-cut dual-action compounds to ultra-fine mirror polishes.'
)
ON DUPLICATE KEY UPDATE
  store_name = VALUES(store_name);

INSERT INTO brands (id, name, slug, description, is_active, sort_order) VALUES
  (1, 'Rupes', 'rupes', 'Italian precision BigFoot polishing systems, compounds, and ultra-finishing formulas.', 1, 1),
  (2, 'Menzerna', 'menzerna', 'German-engineered automotive polishing compounds built for clarity and deep gloss.', 1, 2)
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO categories (id, name, slug, description, image_url, sort_order, is_active) VALUES
  (1, 'Polishes', 'polishes', 'Refine the surface and bring out gloss.', '/assets/rupes-uno.webp', 1, 1),
  (2, 'Compounds', 'compounds', 'Cut and refine paint defects.', '/assets/rupes-coarse.webp', 2, 1),
  (3, 'Duos', 'duos', 'Two bottles of the same formula.', '/assets/rupes-uno.webp', 3, 1),
  (4, 'Trios', 'trios', 'Three bottles of the same formula.', '/assets/rupes-coarse.webp', 4, 1)
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO products (
  slug, sku, name, subtitle, brand_id, category_id, price, compare_at_price,
  pack_count, volume_label, cut_level, gloss_level, description, how_to_use,
  primary_image_url, gallery_urls, stock_qty, is_new_arrival, is_best_seller, best_seller_rank, is_featured, is_active
) VALUES
  ('rupes-uno-pure', 'MM-RUP-UNO-1L', 'UNO Pure', 'Ultra-finishing polish', 1, 1, 3499.00, 3899.00, NULL, '1000 ml', 2, 10, 'A fine finishing polish designed to refine the surface and bring out gloss after paint correction.', 'Use a compatible finishing pad and follow the instructions on the bottle.', '/assets/rupes-uno.webp', '["/assets/rupes-uno.webp"]', 32, 1, 1, 3, 1, 1),
  ('rupes-da-fine', 'MM-RUP-DAF-1L', 'D-A Fine', 'Fine polishing compound', 1, 2, 3849.00, 4199.00, NULL, '1000 ml', 6, 9, 'A dual-action fine polishing compound for refining light defects and restoring paint clarity.', 'Use a compatible fine polishing pad and follow the instructions on the bottle.', '/assets/rupes-fine.webp', '["/assets/rupes-fine.webp"]', 28, 0, 1, 1, 0, 1),
  ('menzerna-super-finish-plus-3800', 'MM-MEN-3800-1L', 'Super Finish Plus 3800', 'High-gloss finishing polish', 2, 1, 3249.00, 3599.00, NULL, '1000 ml', 2, 10, 'A finishing polish made for the final refining step, when the goal is an even, high-gloss finish.', 'Use a compatible finishing pad and follow the instructions on the bottle.', '/assets/menzerna-3800.webp', '["/assets/menzerna-3800.webp"]', 24, 1, 1, 4, 0, 1),
  ('rupes-da-coarse', 'MM-RUP-DAC-1L', 'D-A Coarse', 'Heavy-cut polishing compound', 1, 2, 3999.00, 4399.00, NULL, '1000 ml', 9, 7, 'A dual-action cutting compound designed for the first stage of paint correction, before refining and finishing.', 'Use a compatible cutting pad and follow the instructions on the bottle.', '/assets/rupes-coarse.webp', '["/assets/rupes-coarse.webp"]', 20, 0, 1, 2, 0, 1),
  ('rupes-uno-pure-duo', 'MM-RUP-UNO-DUO', 'UNO Pure Duo', 'Ultra-finishing polish (2 x 1000 ml)', 1, 1, 6699.00, 6998.00, 2, '2 × 1000 ml', 2, 10, 'Workshop twin-pack of 2 bottles. A fine finishing polish designed to refine the surface and bring out gloss after paint correction.', 'Use a compatible finishing pad and follow the instructions on the bottle.', '/assets/rupes-uno.webp', '["/assets/rupes-uno.webp"]', 16, 1, 0, NULL, 0, 1),
  ('rupes-da-fine-duo', 'MM-RUP-DAF-DUO', 'D-A Fine Duo', 'Fine polishing compound (2 x 1000 ml)', 1, 2, 7399.00, 7698.00, 2, '2 × 1000 ml', 6, 9, 'Workshop twin-pack of 2 bottles. A dual-action fine polishing compound for refining light defects and restoring paint clarity.', 'Use a compatible fine polishing pad and follow the instructions on the bottle.', '/assets/rupes-fine.webp', '["/assets/rupes-fine.webp"]', 14, 0, 0, NULL, 0, 1),
  ('menzerna-3800-duo', 'MM-MEN-3800-DUO', 'Super Finish Plus 3800 Duo', 'High-gloss finishing polish (2 x 1000 ml)', 2, 1, 6249.00, 6498.00, 2, '2 × 1000 ml', 2, 10, 'Workshop twin-pack of 2 bottles. A finishing polish made for the final refining step.', 'Use a compatible finishing pad and follow the instructions on the bottle.', '/assets/menzerna-3800.webp', '["/assets/menzerna-3800.webp"]', 15, 0, 0, NULL, 0, 1),
  ('rupes-da-coarse-duo', 'MM-RUP-DAC-DUO', 'D-A Coarse Duo', 'Heavy-cut polishing compound (2 x 1000 ml)', 1, 2, 7699.00, 7998.00, 2, '2 × 1000 ml', 9, 7, 'Workshop twin-pack of 2 bottles. A dual-action cutting compound designed for the first stage of paint correction.', 'Use a compatible cutting pad and follow the instructions on the bottle.', '/assets/rupes-coarse.webp', '["/assets/rupes-coarse.webp"]', 12, 1, 0, NULL, 0, 1),
  ('rupes-uno-pure-trio', 'MM-RUP-UNO-TRIO', 'UNO Pure Trio', 'Ultra-finishing polish (3 x 1000 ml)', 1, 1, 9899.00, 10497.00, 3, '3 × 1000 ml', 2, 10, 'Studio value pack of 3 bottles. A fine finishing polish designed to refine the surface and bring out gloss.', 'Use a compatible finishing pad and follow the instructions on the bottle.', '/assets/rupes-uno.webp', '["/assets/rupes-uno.webp"]', 10, 0, 0, NULL, 0, 1),
  ('rupes-da-coarse-trio', 'MM-RUP-DAC-TRIO', 'D-A Coarse Trio', 'Heavy-cut polishing compound (3 x 1000 ml)', 1, 2, 11299.00, 11997.00, 3, '3 × 1000 ml', 9, 7, 'Studio value pack of 3 bottles. A dual-action cutting compound designed for heavy paint correction.', 'Use a compatible cutting pad and follow the instructions on the bottle.', '/assets/rupes-coarse.webp', '["/assets/rupes-coarse.webp"]', 10, 0, 0, NULL, 0, 1)
ON DUPLICATE KEY UPDATE name = VALUES(name);

