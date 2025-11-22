-- Phase 1: Premium Infrastructure Only

-- Create user_type enum
CREATE TYPE user_type AS ENUM (
  'superadmin',
  'admin',
  'channel_partner',
  'vendor',
  'distributor',
  'end_user'
);

-- Create products table
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_key TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed premium products
INSERT INTO products (product_key, name, description) VALUES
  ('deep_research', 'Deep Research', 'Ultra-processor research reports with chart-ready outputs and comprehensive analysis'),
  ('prospect_dataset_enriched', 'Enriched Prospects', 'FindAll-powered prospect discovery with automatic enrichment and company insights'),
  ('topic_monitor', 'Topic Monitor', 'Real-time tracking of topics, trends, and market developments with alerts'),
  ('lead_enrichment', 'Lead Enrichment', 'Bulk lead enrichment with company data, contact details, and firmographic information');

-- Create product access control table
CREATE TABLE product_access_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  user_type user_type NOT NULL,
  premium_only BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(product_id, user_type)
);

-- Seed access rules: premium required for non-admin users
INSERT INTO product_access_roles (product_id, user_type, premium_only)
SELECT p.id, ut.user_type::user_type, true
FROM products p
CROSS JOIN (
  VALUES ('end_user'), ('channel_partner'), ('vendor'), ('distributor')
) AS ut(user_type);

-- Admins/superadmins always have access
INSERT INTO product_access_roles (product_id, user_type, premium_only)
SELECT p.id, ut.user_type::user_type, false
FROM products p
CROSS JOIN (
  VALUES ('admin'), ('superadmin')
) AS ut(user_type);

-- Add premium fields to user_profiles
ALTER TABLE user_profiles 
  ADD COLUMN user_type user_type DEFAULT 'end_user',
  ADD COLUMN is_premium BOOLEAN DEFAULT false,
  ADD COLUMN premium_expires_at TIMESTAMPTZ;

-- Create index for permission checks
CREATE INDEX idx_user_profiles_premium ON user_profiles(user_type, is_premium);

-- Enable RLS on new tables
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_access_roles ENABLE ROW LEVEL SECURITY;

-- RLS policies: readable by all authenticated users
CREATE POLICY "Products readable by authenticated" 
  ON products FOR SELECT 
  TO authenticated 
  USING (true);

CREATE POLICY "Product access readable by authenticated" 
  ON product_access_roles FOR SELECT 
  TO authenticated 
  USING (true);