-- Moto Master Car Care — Seed Data SQL (Currently used storefront data & images only)
-- Safe to paste into TiDB Cloud SQL Editor or MySQL after running database/schema.sql.

USE motomaster;

INSERT INTO store_settings (
  id, store_name, tagline, currency_code, currency_symbol, free_shipping_threshold, shipping_fee, non_weight_shipping_enabled, non_weight_fixed_charge, non_weight_free_shipping_threshold, weight_pricing_mode, weight_base_grams, weight_base_charge, weight_additional_kg_charge, weight_shipping_slabs, announcement_text, header_badge_text, hero_eyebrow, hero_title, hero_subtitle, hero_image_url, hero_mobile_image_url, hero_banners, offer_eyebrow, offer_title, offer_subtitle, offer_image_url, offer_mobile_image_url, offer_product_slug, logo_url, support_email, dispatch_hours, footer_badge_text, about_text, about_image_url, store_address, social_links
) VALUES
  (1, 'Moto Master Car Care', 'Car care for the detail-minded.', 'INR', '₹', '4999.00', '149.00', 1, '199.00', '1000.00', 'per_kg', 1000, '50.00', '30.00', '[{"charge":99,"id":"slab-1kg","label":"Up to 1 kg","maxGrams":1000,"minGrams":0},{"charge":149,"id":"slab-3kg","label":"1 kg – 3 kg","maxGrams":3000,"minGrams":1001},{"charge":249,"id":"slab-5kg","label":"3 kg – 5 kg","maxGrams":5000,"minGrams":3001},{"charge":399,"id":"slab-10kg","label":"5 kg – 10 kg","maxGrams":10000,"minGrams":5001},{"charge":549,"id":"slab-10kg-plus","label":"Above 10 kg","maxGrams":null,"minGrams":10001}]', 'Complimentary shipping on orders ₹4,999+', 'Authorized Rupes & Menzerna Detailing Store', 'Complete Car Care & Detailing Products', 'Protect, Clean & Shine — Inside and Out.', 'Professional car care products—shampoos, waxes, ceramic coatings, interior cleaners, and accessories—for lasting protection and a showroom shine.', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798192476/motomaster/banners/lklaonmhlspwmv37go8t.png, https://res.cloudinary.com/awrduh8v/image/upload/v1798193260/motomaster/banners/komo85bqmfhruqmyb9se.png', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798190687/motomaster/banners/u3ydsvcevozuaikqkytu.png, https://res.cloudinary.com/awrduh8v/image/upload/v1798193621/motomaster/banners/rffldof6avmrsoyjpns7.png', '[{"categorySlug":"car-care-products","desktopImageUrl":"https://res.cloudinary.com/awrduh8v/image/upload/v1798192476/motomaster/banners/lklaonmhlspwmv37go8t.png","eyebrow":"Complete Car Care & Detailing Products","id":"hero-2","mobileImageUrl":"https://res.cloudinary.com/awrduh8v/image/upload/v1798190687/motomaster/banners/u3ydsvcevozuaikqkytu.png","subtitle":"Professional car care products—shampoos, waxes, ceramic coatings, interior cleaners, and accessories—for lasting protection and a showroom shine.","title":"Protect, Clean & Shine — Inside and Out."},{"categorySlug":"car-wash-products","desktopImageUrl":"https://res.cloudinary.com/awrduh8v/image/upload/v1798193260/motomaster/banners/komo85bqmfhruqmyb9se.png","eyebrow":"Premium Car Wash Products","id":"hero-1798187967243","mobileImageUrl":"https://res.cloudinary.com/awrduh8v/image/upload/v1798193621/motomaster/banners/rffldof6avmrsoyjpns7.png","subtitle":"Professional-grade car wash essentials—high-foam shampoos, foam cannons, and ultra-soft microfiber tools for a safe, scratch-free showroom shine.","title":"Deep Clean. Thick Foam. Showroom Shine."}]', '', '', '', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798194976/motomaster/banners/bxctvdcfujvjpu3yev0e.png', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798195612/motomaster/banners/lcnia3ngk5hkpazwyvjp.png', '3m-car-wash-shampoo-500ml', '/moto-master-logo.png', 'orders@motomaster.in', 'Mon – Sat, 9:30 AM – 6:30 PM IST', 'Rupes & Menzerna Paint Correction Specialists', 'Moto Master Car Care brings together professional paint correction and finishing systems from Rupes and Menzerna—from heavy-cut dual-action compounds to ultra-fine mirror polishes.', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798036099/motomaster/about/b7mwfhphhql2wwplsyqb.jpg', 'idukki,kerala', '{"facebook":"https://dribbble.com/","instagram":"https://dribbble.com/","whatsapp":"https://dribbble.com/","youtube":"https://dribbble.com/"}')
ON DUPLICATE KEY UPDATE
  store_name = VALUES(store_name),
  tagline = VALUES(tagline),
  currency_code = VALUES(currency_code),
  currency_symbol = VALUES(currency_symbol),
  free_shipping_threshold = VALUES(free_shipping_threshold),
  shipping_fee = VALUES(shipping_fee),
  non_weight_shipping_enabled = VALUES(non_weight_shipping_enabled),
  non_weight_fixed_charge = VALUES(non_weight_fixed_charge),
  non_weight_free_shipping_threshold = VALUES(non_weight_free_shipping_threshold),
  weight_pricing_mode = VALUES(weight_pricing_mode),
  weight_base_grams = VALUES(weight_base_grams),
  weight_base_charge = VALUES(weight_base_charge),
  weight_additional_kg_charge = VALUES(weight_additional_kg_charge),
  weight_shipping_slabs = VALUES(weight_shipping_slabs),
  announcement_text = VALUES(announcement_text),
  header_badge_text = VALUES(header_badge_text),
  hero_eyebrow = VALUES(hero_eyebrow),
  hero_title = VALUES(hero_title),
  hero_subtitle = VALUES(hero_subtitle),
  hero_image_url = VALUES(hero_image_url),
  hero_mobile_image_url = VALUES(hero_mobile_image_url),
  hero_banners = VALUES(hero_banners),
  offer_eyebrow = VALUES(offer_eyebrow),
  offer_title = VALUES(offer_title),
  offer_subtitle = VALUES(offer_subtitle),
  offer_image_url = VALUES(offer_image_url),
  offer_mobile_image_url = VALUES(offer_mobile_image_url),
  offer_product_slug = VALUES(offer_product_slug),
  logo_url = VALUES(logo_url),
  support_email = VALUES(support_email),
  dispatch_hours = VALUES(dispatch_hours),
  footer_badge_text = VALUES(footer_badge_text),
  about_text = VALUES(about_text),
  about_image_url = VALUES(about_image_url),
  store_address = VALUES(store_address),
  social_links = VALUES(social_links);

INSERT INTO brands (
  id, name, slug, logo_url, description, is_active, sort_order
) VALUES
  (1, 'Rupes', 'rupes', NULL, 'Italian precision BigFoot polishing systems, compounds, and ultra-finishing formulas.', 1, 1),
  (90002, 'Shineup', 'shineup', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797317998/motomaster/brands/lqmfzbl4u1sfeozy8okr.png', NULL, 1, 10),
  (90003, 'Mafra', 'mafra', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797318107/motomaster/brands/bvtzlrxmfzklxqpdsaah.png', NULL, 1, 10),
  (90004, 'Vista', 'vista', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797318156/motomaster/brands/oa5ji6daiels8pll7dkx.png', NULL, 1, 10),
  (90005, 'AutoKrom', 'autokrom', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797318201/motomaster/brands/trjbnmuzatwjxctgwzfa.png', NULL, 1, 10),
  (90006, '3M', '3m', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797318363/motomaster/brands/bnhcogtaxbqtg6qbi56t.png', NULL, 1, 10),
  (120002, 'Menzerna', 'menzerna', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797319289/motomaster/brands/e5s1mpv9yd5il6wczziw.png', NULL, 1, 20),
  (120003, 'Turtle wax', 'turtle-wax', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797319346/motomaster/brands/xzedsikv2ibzh5eaqclf.png', NULL, 1, 30),
  (120004, 'Sirius', 'sirius', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797319377/motomaster/brands/u48zs2vfuozhubthveiv.png', NULL, 1, 40),
  (120005, 'Fireball', 'fireball', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797319444/motomaster/brands/jnoxhrnrczbbgoeoa6vp.png', NULL, 1, 50),
  (180002, 'Maxshine', 'maxshine', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797337663/motomaster/brands/gmqxfc4seoeegffuwvky.png', NULL, 1, 60)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  slug = VALUES(slug),
  logo_url = VALUES(logo_url),
  description = VALUES(description),
  is_active = VALUES(is_active),
  sort_order = VALUES(sort_order);

INSERT INTO categories (
  id, parent_id, name, slug, description, image_url, sort_order, is_active
) VALUES
  (1318278, NULL, 'Car care products', 'car-care-products', NULL, 'https://res.cloudinary.com/awrduh8v/image/upload/v1798136832/motomaster/categories/cnqkef9wdr4w8epx37rb.webp', 10, 1),
  (1318283, 1318278, 'Car Wash Shampoos', 'car-wash-shampoos', NULL, NULL, 60, 1),
  (1318284, 1318278, 'Interior Care', 'interior-care', NULL, NULL, 70, 1),
  (1318285, 1318278, 'Glass Care', 'glass-care', NULL, NULL, 80, 1),
  (1318286, 1318278, 'Bike Care', 'bike-care', NULL, NULL, 90, 1),
  (1318287, 1318278, 'Applicator Pads', 'applicator-pads', NULL, NULL, 100, 1),
  (1318288, 1318278, 'Anti Corrosion', 'anti-corrosion', NULL, NULL, 110, 1),
  (1318279, NULL, 'Car wash products', 'car-wash-products', NULL, 'https://res.cloudinary.com/awrduh8v/image/upload/v1798138467/motomaster/categories/efwkfy47l2u1e23mmgn5.webp', 20, 1),
  (1318289, 1318279, 'Car Wash Chemicals', 'car-wash-chemicals', NULL, NULL, 120, 1),
  (1318290, 1318279, 'Car Wash Tools', 'car-wash-tools', NULL, NULL, 130, 1),
  (1318291, 1318279, 'Car Care Chemicals', 'car-care-chemicals', NULL, NULL, 140, 1),
  (1318292, 1318279, 'Car Cleaning Brushes', 'car-cleaning-brushes', NULL, NULL, 150, 1),
  (1318293, 1318279, 'Microfiber Cloths', 'microfiber-cloths', NULL, NULL, 160, 1),
  (1318294, 1318279, 'Car Perfumes', 'car-perfumes', NULL, NULL, 170, 1),
  (1318280, NULL, 'Car detailing products', 'car-detailing-products', NULL, 'https://res.cloudinary.com/awrduh8v/image/upload/v1798138488/motomaster/categories/mugxltv5ggmrd0j12gjg.webp', 30, 1),
  (1318295, 1318280, 'Polishing Compounds', 'polishing-compounds', NULL, NULL, 180, 1),
  (1318296, 1318280, 'Polishing Pads', 'polishing-pads', NULL, NULL, 190, 1),
  (1318297, 1318280, 'Sealants', 'sealants', NULL, NULL, 200, 1),
  (1318298, 1318280, 'Coatings', 'coatings', NULL, NULL, 210, 1),
  (1318299, 1318280, 'Detailing Tools', 'detailing-tools', NULL, NULL, 220, 1),
  (1318300, 1318280, 'Detailing Organizers', 'detailing-organizers', NULL, NULL, 230, 1),
  (1318281, NULL, 'Car wash machines', 'car-wash-machines', NULL, 'https://res.cloudinary.com/awrduh8v/image/upload/v1798138507/motomaster/categories/audr9hznrunczqycrbgr.webp', 40, 1),
  (1318301, 1318281, 'High Pressure Car Washer', 'high-pressure-car-washer', NULL, NULL, 240, 1),
  (1318302, 1318281, 'Car Wash Boom', 'car-wash-boom', NULL, NULL, 250, 1),
  (1318303, 1318281, 'Foam Dispenser', 'foam-dispenser', NULL, NULL, 260, 1),
  (1318304, 1318281, 'Underbody Lance', 'underbody-lance', NULL, NULL, 270, 1),
  (1318305, 1318281, 'Vacuum Cleaner', 'vacuum-cleaner', NULL, NULL, 280, 1),
  (1318306, 1318281, 'Spray Extractor', 'spray-extractor', NULL, NULL, 290, 1),
  (1318282, NULL, 'Car detailing machines', 'car-detailing-machines', NULL, 'https://res.cloudinary.com/awrduh8v/image/upload/v1798138525/motomaster/categories/b1ltb1rgeo3rrtks1i7f.webp', 50, 1),
  (1318307, 1318282, 'Polishing Machine', 'polishing-machine', NULL, NULL, 300, 1),
  (1318308, 1318282, 'Polishing Pads', 'polishing-pads-2', NULL, NULL, 310, 1),
  (1318309, 1318282, 'Heat Gun', 'heat-gun', NULL, NULL, 320, 1),
  (1318310, 1318282, 'Blower', 'blower', NULL, NULL, 330, 1),
  (1318311, 1318282, 'Driller', 'driller', NULL, NULL, 340, 1),
  (1318312, 1318282, 'Steamer', 'steamer', NULL, NULL, 350, 1)
ON DUPLICATE KEY UPDATE
  parent_id = VALUES(parent_id),
  name = VALUES(name),
  slug = VALUES(slug),
  description = VALUES(description),
  image_url = VALUES(image_url),
  sort_order = VALUES(sort_order),
  is_active = VALUES(is_active);

INSERT INTO products (
  id, slug, sku, name, subtitle, brand_id, category_id, price, compare_at_price, pack_count, volume_label, size_variants, cut_level, gloss_level, description, how_to_use, primary_image_url, gallery_urls, stock_qty, is_new_arrival, is_best_seller, best_seller_rank, is_featured, is_active, shipping_type, weight, weight_unit, shipping_review_required
) VALUES
  (317532, 'mafra-mafrasol-touchless-shampoo-5l', 'MM-RUP-MAFRAM-1000ML-461', 'Mafra Mafrasol Touchless Shampoo 5L', 'Mafra Mafrasol Touchless Shampoo 5L is a high-quality emollient prewash shampoo designed for fast and efficient cleaning of cars', 90003, NULL, '1549.00', '1821.90', NULL, '5000 ml', NULL, 5, 8, 'Key Features:\nÅ Touchless Cleaning Formula: Removes dirt and grime without scrubbing or brushing.\nÅ High-Performance Prewash: Ideal for APD (automatic pressure detergent) cleaning systems.\nÅ Safe on All Exterior Surfaces: Compatible with rubbers, plastics, and metal alloys.\nÅ Restores Paint Shine: Cleans deeply while keeping the paint glossy and vibrant.\nÅ Fast & Efficient Cleaning: Perfect for rapid washing of cars, SUVs, trucks & fleets.\nÅ Dilution Flexible: Can be adjusted from 1:30 to 1:150 depending on dirt level.', 'Rinse vehicle to remove loose dirt.\n\nDilute Mafrasol as required (1:30 for heavy dirt, 1:150 for maintenance wash).\n\nApply using foam lance, sprayer, or nebulizer evenly across the surface.\n\nAllow the product to dwell for 1–2 minutes (do not let it dry).\n\nRinse thoroughly with high-pressure water.\n\nDry with air blower or microfiber towels if needed.', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797330602/motomaster/products/eqsylxu2zzeurnazy4gw.jpg', '["https://res.cloudinary.com/awrduh8v/image/upload/v1797330602/motomaster/products/eqsylxu2zzeurnazy4gw.jpg"]', 25, 1, 0, NULL, 0, 1, 'non_weight_based', NULL, 'g', 1),
  (347533, 'maxshine-m312-dual-action-electric-polisher-550w', 'MM-SHI-MAXSHI-1000ML-574', 'MaxShine M312 Dual Action Electric Polisher 550W', 'MaxShine M312 Dual Action Electric Polisher is a compact professional 550W orbital polishing machine designed for precision paint correction, swirl removal, scratch removal, oxidation removal, and finishing work on small or curved vehicle panels.', 180002, NULL, '15195.00', '17877.00', NULL, '1000 ml', NULL, 5, 8, 'Key Features\n550W powerful dual action electric polisher\n3 inch backing plate for tight and detailed areas\n12mm orbit/throw for efficient correction and finishing\n6-speed adjustable control for polishing flexibility\nSpeed range approx. 2000–5500 OPM\nSoft start with constant speed system\nErgonomic rubber-coated grip for better comfort and control\nCNC machined steel counterweight for balanced operation\nSuitable for professional detailers and car care enthusiasts', 'Attach the correct 3 inch polishing pad to the backing plate.\nApply compound, polish, wax, or sealant to the pad or work area.\nStart at a low speed to spread the product evenly.\nIncrease speed as required for correction or polishing.\nWork in small sections using slow overlapping passes.\nWipe residue with a clean microfiber cloth.\nClean the pad after use and store the machine safely.\nNote: Use the correct pad and polish combination according to paint condition. Avoid applying heavy pressure on edges, trims, and delicate areas.', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797337813/motomaster/products/diyvrfgrn0odgk5bvpbf.jpg', '["https://res.cloudinary.com/awrduh8v/image/upload/v1797337813/motomaster/products/diyvrfgrn0odgk5bvpbf.jpg"]', 22, 1, 0, NULL, 1, 1, 'non_weight_based', NULL, 'g', 1),
  (347534, 'mafra-glass-cleaner-degreaser', 'MM-SHI-MAFRAG-1000ML-294', 'Mafra Glass Cleaner & Degreaser', 'Mafra Glass Cleaner & Degreaser is a glass cleaner from Mafra for automotive glass or headlight care workflows. Relevant product themes include Glass Care, Glass Cleaning.', 90002, 1318285, '768.00', '903.00', NULL, '1000 ml', '[]', 5, 8, 'It is intended for automotive glass or headlight care workflows. Use it for the stated automotive glass or headlight-care task and follow any surface-preparation and application guidance provided for the product.', 'This glass cleaner is relevant to automotive glass or headlight care workflows. Use the product-specific directions for the exact surface, machine, material or process involved, and avoid transferring settings or instructions from a different product.', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797338051/motomaster/products/lnr8lktluqnrwp1tpcbp.jpg', '["https://res.cloudinary.com/awrduh8v/image/upload/v1797338051/motomaster/products/lnr8lktluqnrwp1tpcbp.jpg"]', 24, 0, 1, NULL, 1, 1, 'non_weight_based', NULL, 'g', 0),
  (347535, 'mafra-nebula-foam', 'MM-SHI-MAFRAN-1000ML-863', 'Mafra Nebula Foam', 'Mafra Nebula Foam is a decontamination cleaner from Mafra for surface decontamination and preparation workflows. Relevant product themes include Detailing Tools, Foam Guns & Sprayers, Sprayer.', 90003, NULL, '5299.00', '6899.00', NULL, '1000 ml', NULL, 5, 8, 'Mafra Nebula Foam is intended for customers who need a decontamination cleaner within surface decontamination and preparation workflows. It belongs in a decontamination or surface-preparation stage; follow the manufacturer directions for the specific surface and contamination being treated.', 'Use a compatible foam or microfiber pad and follow the instructions on the bottle.', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797338280/motomaster/products/aq6s2qrjake7szgkvutb.jpg', '["https://res.cloudinary.com/awrduh8v/image/upload/v1797338280/motomaster/products/aq6s2qrjake7szgkvutb.jpg"]', 25, 0, 1, NULL, 1, 1, 'non_weight_based', NULL, 'g', 1),
  (377532, 'rupes-uno-pure', 'MM-RUP-UNO-1L', 'UNO Pure', 'Ultra-finishing polish', 1, NULL, '3499.00', '3899.00', NULL, '1000 ml', NULL, 2, 10, 'A fine finishing polish designed to refine the surface and bring out gloss after paint correction.', 'Use a compatible finishing pad and follow the instructions on the bottle.', '/assets/rupes-uno.webp', '["/assets/rupes-uno.webp"]', 32, 1, 1, 3, 1, 1, 'non_weight_based', NULL, 'g', 0),
  (377533, 'rupes-da-fine', 'MM-RUP-DAF-1L', 'D-A Fine', 'Fine polishing compound', 1, NULL, '3849.00', '4199.00', NULL, '1000 ml', NULL, 6, 9, 'A dual-action fine polishing compound for refining light defects and restoring paint clarity.', 'Use a compatible fine polishing pad and follow the instructions on the bottle.', '/assets/rupes-fine.webp', '["/assets/rupes-fine.webp"]', 28, 0, 1, 1, 0, 1, 'non_weight_based', NULL, 'g', 0),
  (437532, 'pro-short-pressure-washer-gun-with-4-nozzle-tips', 'MM-RUP-PROSHO-1000ML-253', 'Pro Short Pressure Washer Gun with 4 Nozzle Tips', '4000 PSI Compact Car Wash Spray Gun with 1/4" Quick Connect & Built-In Nozzle Holder', 120005, 1318301, '2299.00', NULL, NULL, '1', '[]', 5, 8, 'Upgrade your car washing and detailing setup with this heavy-duty Short Pressure Washer Trigger Gun. Designed for maximum control and reduced wrist fatigue, its compact ergonomic grip makes maneuvering around wheels, wheel arches, and tight panels effortless.', 'Connect your high-pressure washer hose to the bottom inlet plug (use an M22 adapter if required for your machine).\nPull back the brass 1/4" quick-connect collar at the front, insert your chosen spray nozzle or snow foam cannon, and release to lock securely.\nRelease the safety trigger lock, point away from people or delicate surfaces, and squeeze the trigger to spray.\nAlways test the spray pressure on an inconspicuous area first—avoid using the 0° (red) nozzle directly on vehicle paintwork.', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798010041/motomaster/products/awbpr0n5ef3gydudi1vw.webp', '["https://res.cloudinary.com/awrduh8v/image/upload/v1798010041/motomaster/products/awbpr0n5ef3gydudi1vw.webp"]', 24, 1, 1, NULL, 0, 1, 'weight_based', '500.000', 'g', 0),
  (467532, 'caggo-pre-wash-shampoo', 'MM-RUP-CAGGOP-1000ML-252', 'Caggo Pre-Wash Shampoo', 'Dissolve, Safe & Prepare Car Exterior Pre-Wash Formula (473 ml)', 180002, 1318289, '400.00', '599.00', NULL, '473 ml', '[{"compareAtPrice":599,"id":"sv_mxzt6so6_b6u","price":400,"sizeLabel":"500 ml","sku":"MM-RUP-CAGGOP-1000ML-252-500ML","stockQty":25},{"compareAtPrice":1100,"id":"sv_mxzt7cue_xvl","price":700,"sizeLabel":"1 Litre","sku":"MM-RUP-CAGGOP-1000ML-252-1LITRE","stockQty":25}]', 5, 8, 'Caggo Pre-Wash Shampoo is a specialized Stage 1 exterior cleaning formula designed to dissolve, loosen, and lift stubborn road grime, traffic film, mud, and bug residue before contact washing. By breaking down heavy dirt safely, it prepares your vehicle''s paintwork for a scratch-free main wash.', 'Dilute the shampoo with clean water in a foam cannon (typically 1:10) or pump sprayer (typically 1:20) depending on the level of dirt.\nSpray evenly over a cool, dry exterior surface from bottom to top.\nAllow the foam to dwell for 3–5 minutes to dissolve and loosen grime (do not let it dry in direct sunlight).\nRinse thoroughly from top to bottom with a high-pressure washer before moving on to your contact shampoo wash.', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798010936/motomaster/products/q5ou5phir9qaspgqaiet.webp', '["https://res.cloudinary.com/awrduh8v/image/upload/v1798010936/motomaster/products/q5ou5phir9qaspgqaiet.webp"]', 25, 1, 0, NULL, 0, 1, 'non_weight_based', NULL, 'g', 0),
  (498137, '3m-car-wash-shampoo-500ml', 'MM-RUP-3MCARW-1000ML-488', '3M Car Wash Shampoo 500ml', 'Safely wash away road grime and restore your car gloss with 3M Auto Care Car Shampoo.', 90006, 1318283, '399.00', '698.00', NULL, '500 ml', '[]', NULL, NULL, '3M AS Shampoo 500ml is a high-foaming car wash concentrate that safely lifts grime, road dust, and mud without stripping pre-existing wax or sealant protection. Specially designed for frequent car washing in India, it produces rich suds for smooth lubricity and scratch-free cleaning.', 'Mix the required quantity in a bucket of clean water, agitate to create rich foam, apply with a wash mitt, and rinse off thoroughly before drying with a soft towel.', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798011420/motomaster/products/lvunj4h3begnbyxylirk.webp', '["https://res.cloudinary.com/awrduh8v/image/upload/v1798011420/motomaster/products/lvunj4h3begnbyxylirk.webp"]', 24, 1, 1, NULL, 0, 1, 'weight_based', '500.000', 'g', 0),
  (528137, '3m-professional-shampoo-5-l', 'MM-RUP-3MPROF-1000ML-814', '3m Professional Shampoo 5 L', 'High-foaming, pH-neutral car shampoo formulated for safe and streak-free vehicle washing.', 90004, 1318283, '1549.00', '1927.00', NULL, '5L', '[]', NULL, NULL, '3M™ Professional Shampoo is a liquid shampoo that develops good suds and helps quickly remove contaminants from exterior automotive surfaces. Ideal for all vehicles.', 'Shake the can well. Add approx. 20 ml/ 2 lids full of shampoo to 1 litre of water in a clean bucket.\nRinse the vehicle thoroughly to remove any grit that could scratch the paint surface.\nApply diluted solution onto the vehicle exterior surface.\nScrub and wash gently using appropriate brushes and sponge if required.\nRinse thoroughly and dry using a clean, soft, detailing cloth towel', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798012071/motomaster/products/jdyhq2j0ghakc9g9qamn.webp', '["https://res.cloudinary.com/awrduh8v/image/upload/v1798012071/motomaster/products/jdyhq2j0ghakc9g9qamn.webp"]', 25, 1, 0, NULL, 0, 1, 'weight_based', '5.500', 'kg', 0)
ON DUPLICATE KEY UPDATE
  slug = VALUES(slug),
  sku = VALUES(sku),
  name = VALUES(name),
  subtitle = VALUES(subtitle),
  brand_id = VALUES(brand_id),
  category_id = VALUES(category_id),
  price = VALUES(price),
  compare_at_price = VALUES(compare_at_price),
  pack_count = VALUES(pack_count),
  volume_label = VALUES(volume_label),
  size_variants = VALUES(size_variants),
  cut_level = VALUES(cut_level),
  gloss_level = VALUES(gloss_level),
  description = VALUES(description),
  how_to_use = VALUES(how_to_use),
  primary_image_url = VALUES(primary_image_url),
  gallery_urls = VALUES(gallery_urls),
  stock_qty = VALUES(stock_qty),
  is_new_arrival = VALUES(is_new_arrival),
  is_best_seller = VALUES(is_best_seller),
  best_seller_rank = VALUES(best_seller_rank),
  is_featured = VALUES(is_featured),
  is_active = VALUES(is_active),
  shipping_type = VALUES(shipping_type),
  weight = VALUES(weight),
  weight_unit = VALUES(weight_unit),
  shipping_review_required = VALUES(shipping_review_required);

INSERT INTO users (
  id, name, email, phone, password_hash, role, email_verified
) VALUES
  (1, 'Moto Master Admin', 'admin@motomaster.in', '+91 98765 43210', '1461c3d6592e98086692415134ab72b2:89bbd0784414f438bbc3c00e9096bc89d988a4bd7fcee31463172fcb89e017c2b56e5218f3cad6b78ab354a43c4cb67757d7de202ea1c2b5df963e49e9edb0d4', 'admin', 1),
  (155877, 'Muhammed Jaseemkc', 'muhammedjaseemkc277@gmail.com', '097876778980', '085efe5405a2bbfa3e2431017b5d27df:db50a22ee96ea0f01164a2228e41b05984d304b27cd0dde042e7be1af596b098d537541872aa1dbe6faf3d7c9dcb2e90e98bb3d3fc68e209ee01f152f95f052d', 'customer', 1),
  (185877, 'mrithul m', 'mrithulmridhu6@gmail.com', '+918086202359', 'e594066ba310bf0fbbc1ed79c443b212:190be44be0a489f924cb54e3c45add2085758183fb1792db12096a537b1a77ca7f5553429507f3fc7db127f41a4e858c9398392e5a2bbcde2dc99045cc0d06d8', 'customer', 1),
  (920673, 'machu', 'baixo787@gmail.com', NULL, '146471ecfb6d3d849e5fcb5c4163b79e:75a3d489820998e406144b51281593a7f93848ae3a1cdf3a1e08011768db6bd26f052cc9e4e39f72b28f5d1a6b4bbee6650f44a28a2acc8dec31c2ac00bc2bac', 'customer', 1),
  (950673, 'Admin', 'mailme2john@gmail.com', NULL, '2381adbb2d8ebc3a445c683fdcc5941c:6ae65604564c6c438dead7310a51eea7a263e9c7b5d208bae7d82e9b620b1bca62d3fdd01a7f05b8f706cc09a5ef7f4c5dd9c83a375a38a7b83a773afc808ede', 'admin', 1)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  email = VALUES(email),
  phone = VALUES(phone),
  password_hash = VALUES(password_hash),
  role = VALUES(role),
  email_verified = VALUES(email_verified);

INSERT INTO media_assets (
  id, public_id, url, folder, width, height, format, bytes
) VALUES
  (2030001, 'motomaster/brands/lqmfzbl4u1sfeozy8okr', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797317998/motomaster/brands/lqmfzbl4u1sfeozy8okr.png', 'motomaster/brands', 1254, 1254, 'png', 37700),
  (2030002, 'motomaster/brands/bvtzlrxmfzklxqpdsaah', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797318107/motomaster/brands/bvtzlrxmfzklxqpdsaah.png', 'motomaster/brands', 244, 40, 'png', 4800),
  (2030003, 'motomaster/brands/oa5ji6daiels8pll7dkx', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797318156/motomaster/brands/oa5ji6daiels8pll7dkx.png', 'motomaster/brands', 220, 73, 'png', 2476),
  (2030004, 'motomaster/brands/trjbnmuzatwjxctgwzfa', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797318201/motomaster/brands/trjbnmuzatwjxctgwzfa.png', 'motomaster/brands', 300, 136, 'png', 12498),
  (2030005, 'motomaster/brands/bnhcogtaxbqtg6qbi56t', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797318363/motomaster/brands/bnhcogtaxbqtg6qbi56t.png', 'motomaster/brands', 159, 28, 'png', 864),
  (2060001, 'motomaster/brands/e5s1mpv9yd5il6wczziw', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797319289/motomaster/brands/e5s1mpv9yd5il6wczziw.png', 'motomaster/brands', 219, 50, 'png', 3066),
  (2060002, 'motomaster/brands/xzedsikv2ibzh5eaqclf', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797319346/motomaster/brands/xzedsikv2ibzh5eaqclf.png', 'motomaster/brands', 76, 69, 'png', 2048),
  (2060003, 'motomaster/brands/u48zs2vfuozhubthveiv', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797319377/motomaster/brands/u48zs2vfuozhubthveiv.png', 'motomaster/brands', 600, 242, 'png', 15838),
  (2060004, 'motomaster/brands/jnoxhrnrczbbgoeoa6vp', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797319444/motomaster/brands/jnoxhrnrczbbgoeoa6vp.png', 'motomaster/brands', 628, 80, 'png', 9089),
  (8039158, 'motomaster/products/eqsylxu2zzeurnazy4gw', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797330602/motomaster/products/eqsylxu2zzeurnazy4gw.jpg', 'motomaster/products', 533, 533, 'jpg', 50328),
  (8069159, 'motomaster/brands/gmqxfc4seoeegffuwvky', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797337663/motomaster/brands/gmqxfc4seoeegffuwvky.png', 'motomaster/brands', 1920, 287, 'png', 13930),
  (8069160, 'motomaster/products/diyvrfgrn0odgk5bvpbf', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797337813/motomaster/products/diyvrfgrn0odgk5bvpbf.jpg', 'motomaster/products', 466, 494, 'jpg', 20711),
  (8069161, 'motomaster/products/lnr8lktluqnrwp1tpcbp', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797338051/motomaster/products/lnr8lktluqnrwp1tpcbp.jpg', 'motomaster/products', 990, 990, 'jpg', 45813),
  (8069162, 'motomaster/products/aq6s2qrjake7szgkvutb', 'https://res.cloudinary.com/awrduh8v/image/upload/v1797338280/motomaster/products/aq6s2qrjake7szgkvutb.jpg', 'motomaster/products', 493, 493, 'jpg', 15469),
  (12150768, 'motomaster/products/awbpr0n5ef3gydudi1vw', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798010041/motomaster/products/awbpr0n5ef3gydudi1vw.webp', 'motomaster/products', 1200, 1200, 'webp', 70842),
  (14150768, 'motomaster/products/q5ou5phir9qaspgqaiet', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798010936/motomaster/products/q5ou5phir9qaspgqaiet.webp', 'motomaster/products', 1200, 1200, 'webp', 28404),
  (16135299, 'motomaster/products/lvunj4h3begnbyxylirk', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798011420/motomaster/products/lvunj4h3begnbyxylirk.webp', 'motomaster/products', 1200, 1200, 'webp', 59792),
  (18122095, 'motomaster/products/jdyhq2j0ghakc9g9qamn', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798012071/motomaster/products/jdyhq2j0ghakc9g9qamn.webp', 'motomaster/products', 900, 1200, 'webp', 62842),
  (20152095, 'motomaster/about/b7mwfhphhql2wwplsyqb', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798036099/motomaster/about/b7mwfhphhql2wwplsyqb.jpg', 'motomaster/about', 1200, 900, 'jpg', 173057),
  (20242096, 'motomaster/categories/cnqkef9wdr4w8epx37rb', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798136832/motomaster/categories/cnqkef9wdr4w8epx37rb.webp', 'motomaster/categories', 800, 598, 'webp', 43576),
  (22049728, 'motomaster/categories/efwkfy47l2u1e23mmgn5', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798138467/motomaster/categories/efwkfy47l2u1e23mmgn5.webp', 'motomaster/categories', 800, 536, 'webp', 50948),
  (22049729, 'motomaster/categories/mugxltv5ggmrd0j12gjg', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798138488/motomaster/categories/mugxltv5ggmrd0j12gjg.webp', 'motomaster/categories', 800, 442, 'webp', 61782),
  (22049730, 'motomaster/categories/audr9hznrunczqycrbgr', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798138507/motomaster/categories/audr9hznrunczqycrbgr.webp', 'motomaster/categories', 667, 800, 'webp', 54654),
  (22049731, 'motomaster/categories/b1ltb1rgeo3rrtks1i7f', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798138525/motomaster/categories/b1ltb1rgeo3rrtks1i7f.webp', 'motomaster/categories', 800, 523, 'webp', 86056),
  (22144056, 'motomaster/banners/u3ydsvcevozuaikqkytu', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798190687/motomaster/banners/u3ydsvcevozuaikqkytu.png', 'motomaster/banners', 2130, 1856, 'png', 1388088),
  (22174054, 'motomaster/banners/lklaonmhlspwmv37go8t', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798192476/motomaster/banners/lklaonmhlspwmv37go8t.png', 'motomaster/banners', 3504, 1152, 'png', 1316799),
  (23887317, 'motomaster/banners/komo85bqmfhruqmyb9se', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798193260/motomaster/banners/komo85bqmfhruqmyb9se.png', 'motomaster/banners', 3504, 1152, 'png', 1980744),
  (23887318, 'motomaster/banners/rffldof6avmrsoyjpns7', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798193621/motomaster/banners/rffldof6avmrsoyjpns7.png', 'motomaster/banners', 2130, 1856, 'png', 1650058),
  (25887318, 'motomaster/banners/bxctvdcfujvjpu3yev0e', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798194976/motomaster/banners/bxctvdcfujvjpu3yev0e.png', 'motomaster/banners', 3186, 740, 'png', 741670),
  (25887319, 'motomaster/banners/lcnia3ngk5hkpazwyvjp', 'https://res.cloudinary.com/awrduh8v/image/upload/v1798195612/motomaster/banners/lcnia3ngk5hkpazwyvjp.png', 'motomaster/banners', 1100, 956, 'png', 338187)
ON DUPLICATE KEY UPDATE
  public_id = VALUES(public_id),
  url = VALUES(url),
  folder = VALUES(folder),
  width = VALUES(width),
  height = VALUES(height),
  format = VALUES(format),
  bytes = VALUES(bytes);
