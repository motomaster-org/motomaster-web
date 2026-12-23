-- MotoMaster Main Category & Subcategory Hierarchy Migration (004)
-- 1. Add parent_id to categories
ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS parent_id INT UNSIGNED NULL,
  ADD KEY idx_categories_parent (parent_id);

-- 2. Allow products.category_id to be NULL (ON DELETE SET NULL) so old categories can be safely removed
ALTER TABLE products
  MODIFY COLUMN category_id INT UNSIGNED NULL;

-- 3. Clear old mistaken categories while keeping existing products intact (category_id -> NULL)
UPDATE products SET category_id = NULL;
DELETE FROM categories;
