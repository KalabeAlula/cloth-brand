-- Add unique constraint to reviews table to prevent duplicate reviews per user per product
-- This enforces one-review-per-product at the database level, preventing race conditions

ALTER TABLE reviews 
ADD CONSTRAINT reviews_user_product_unique 
UNIQUE (user_id, product_id);
