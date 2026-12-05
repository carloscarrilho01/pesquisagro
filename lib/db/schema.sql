-- Habilita extensão de busca fuzzy
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS postgis;

-- =============================================
-- PRODUTOS (catálogo normalizado do AGROFIT)
-- =============================================
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  active_ingredients TEXT[] NOT NULL DEFAULT '{}',
  category TEXT NOT NULL CHECK (category IN (
    'fungicida','herbicida','inseticida','fertilizante',
    'acaricida','nematicida','adjuvante','inoculante','semente','outro'
  )),
  mapa_registration TEXT UNIQUE,
  formulation TEXT,
  manufacturer TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_products_name_trgm ON products USING GIN (name gin_trgm_ops);
CREATE INDEX idx_products_brand_trgm ON products USING GIN (brand gin_trgm_ops);
CREATE INDEX idx_products_active_ingredients ON products USING GIN (active_ingredients);
CREATE INDEX idx_products_mapa_reg ON products (mapa_registration);
CREATE INDEX idx_products_category ON products (category);

-- =============================================
-- USUÁRIOS (perfil extendido do Supabase Auth)
-- =============================================
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free','premium')),
  consultations_used INTEGER NOT NULL DEFAULT 0,
  consultations_limit INTEGER NOT NULL DEFAULT 5,
  whatsapp TEXT,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- PREÇOS (extraídos de NF-e)
-- =============================================
CREATE TABLE prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  price_per_unit DECIMAL(12,4) NOT NULL,
  unit TEXT NOT NULL DEFAULT 'L',
  nfe_description TEXT NOT NULL,
  supplier_cnpj TEXT NOT NULL,
  supplier_name TEXT NOT NULL,
  supplier_city TEXT NOT NULL,
  supplier_state TEXT NOT NULL DEFAULT 'SP',
  buyer_city TEXT NOT NULL,
  buyer_state TEXT NOT NULL DEFAULT 'SP',
  distance_km DECIMAL(10,2),
  payment_type TEXT NOT NULL DEFAULT 'a_vista' CHECK (payment_type IN ('a_vista','a_prazo','safra')),
  payment_days INTEGER,
  freight_type TEXT NOT NULL DEFAULT 'fob' CHECK (freight_type IN ('cif','fob','sem_frete')),
  quantity_min DECIMAL(12,2),
  quantity_max DECIMAL(12,2),
  nfe_date DATE NOT NULL,
  source TEXT NOT NULL DEFAULT 'upload' CHECK (source IN ('upload','cooperativa','erp')),
  nfe_key TEXT UNIQUE,
  nfe_item_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_prices_product_id ON prices (product_id);
CREATE INDEX idx_prices_buyer_city ON prices (buyer_city, buyer_state);
CREATE INDEX idx_prices_supplier_city ON prices (supplier_city, supplier_state);
CREATE INDEX idx_prices_nfe_date ON prices (nfe_date DESC);
CREATE INDEX idx_prices_payment_type ON prices (payment_type);
CREATE INDEX idx_prices_price ON prices (price_per_unit);

-- =============================================
-- NF-E UPLOADS
-- =============================================
CREATE TABLE nfe_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  xml_path TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','done','error')),
  prices_extracted INTEGER DEFAULT 0,
  consultations_earned INTEGER DEFAULT 0,
  error_message TEXT,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_nfe_uploads_user_id ON nfe_uploads (user_id);
CREATE INDEX idx_nfe_uploads_status ON nfe_uploads (status);

-- =============================================
-- ALERTAS DE PREÇO
-- =============================================
CREATE TABLE price_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  radius_km INTEGER NOT NULL DEFAULT 200,
  max_price DECIMAL(12,4) NOT NULL,
  unit TEXT NOT NULL DEFAULT 'L',
  notify_whatsapp BOOLEAN NOT NULL DEFAULT false,
  notify_email BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_triggered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_alerts_user_id ON price_alerts (user_id);
CREATE INDEX idx_alerts_product_id ON price_alerts (product_id);
CREATE INDEX idx_alerts_active ON price_alerts (is_active) WHERE is_active = true;

-- =============================================
-- FILA DE NORMALIZAÇÃO (revisão admin)
-- =============================================
CREATE TABLE normalization_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nfe_description TEXT NOT NULL,
  suggested_product_id UUID REFERENCES products(id),
  confidence DECIMAL(5,4),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','manual')),
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- CONSULTAS (log para limite do freemium)
-- =============================================
CREATE TABLE consultations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_consultations_user_month ON consultations (user_id, created_at);

-- =============================================
-- FUNÇÃO: busca preços por região
-- =============================================
CREATE OR REPLACE FUNCTION search_prices_by_region(
  p_product_id UUID,
  p_city TEXT,
  p_state TEXT,
  p_radius_km INTEGER DEFAULT 200,
  p_days INTEGER DEFAULT 90,
  p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  id UUID,
  price_per_unit DECIMAL,
  unit TEXT,
  nfe_description TEXT,
  supplier_cnpj TEXT,
  supplier_name TEXT,
  supplier_city TEXT,
  supplier_state TEXT,
  distance_km DECIMAL,
  payment_type TEXT,
  payment_days INTEGER,
  freight_type TEXT,
  quantity_min DECIMAL,
  quantity_max DECIMAL,
  nfe_date DATE,
  days_ago INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.price_per_unit,
    p.unit,
    p.nfe_description,
    p.supplier_cnpj,
    p.supplier_name,
    p.supplier_city,
    p.supplier_state,
    p.distance_km,
    p.payment_type,
    p.payment_days,
    p.freight_type,
    p.quantity_min,
    p.quantity_max,
    p.nfe_date,
    EXTRACT(DAY FROM NOW() - p.nfe_date::TIMESTAMPTZ)::INTEGER AS days_ago
  FROM prices p
  WHERE
    p.product_id = p_product_id
    AND p.buyer_state = p_state
    AND (p.distance_km IS NULL OR p.distance_km <= p_radius_km)
    AND p.nfe_date >= CURRENT_DATE - p_days
  ORDER BY p.price_per_unit ASC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- RLS (Row Level Security)
-- =============================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE nfe_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE price_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_own" ON users FOR ALL USING (auth.uid() = id);
CREATE POLICY "nfe_own" ON nfe_uploads FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "alerts_own" ON price_alerts FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "consultations_own" ON consultations FOR ALL USING (auth.uid() = user_id);

-- produtos e preços são públicos para leitura
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE prices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "products_public_read" ON products FOR SELECT USING (true);
CREATE POLICY "prices_public_read" ON prices FOR SELECT USING (true);

-- =============================================
-- TRIGGER: atualiza consultations_used
-- =============================================
CREATE OR REPLACE FUNCTION increment_consultations()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE users
  SET consultations_used = consultations_used + 1
  WHERE id = NEW.user_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_consultation_insert
  AFTER INSERT ON consultations
  FOR EACH ROW EXECUTE FUNCTION increment_consultations();

-- Reset mensal (via cron no Supabase)
CREATE OR REPLACE FUNCTION reset_monthly_consultations()
RETURNS void AS $$
BEGIN
  UPDATE users SET consultations_used = 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
