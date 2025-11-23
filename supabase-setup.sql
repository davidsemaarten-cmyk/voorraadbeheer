-- MC Kersten Voorraadbeheer - Complete Database Setup
-- Voer dit script uit in Supabase SQL Editor

-- ============================================
-- 1. CREATE TABLES
-- ============================================

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'werkvoorbereider', 'werkplaats')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Materials table
CREATE TABLE IF NOT EXISTS materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prefix TEXT NOT NULL UNIQUE,
  qualities JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Plates table
CREATE TABLE IF NOT EXISTS plates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plate_number TEXT NOT NULL UNIQUE,
  material_prefix TEXT NOT NULL,
  quality TEXT NOT NULL,
  thickness NUMERIC(10,2) NOT NULL,
  width NUMERIC(10,2) NOT NULL,
  length NUMERIC(10,2) NOT NULL,
  weight NUMERIC(10,2),
  location TEXT,
  notes TEXT,
  barcode TEXT,
  is_consumed BOOLEAN DEFAULT FALSE,
  consumed_at TIMESTAMPTZ,
  consumed_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID NOT NULL REFERENCES profiles(id),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT valid_dimensions CHECK (thickness > 0 AND width > 0 AND length > 0)
);

-- Claims table
CREATE TABLE IF NOT EXISTS claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plate_id UUID NOT NULL REFERENCES plates(id) ON DELETE CASCADE,
  project_number TEXT NOT NULL,
  area_needed NUMERIC(12,2) NOT NULL,
  claimed_by UUID NOT NULL REFERENCES profiles(id),
  claimed_at TIMESTAMPTZ DEFAULT NOW(),
  notes TEXT,

  CONSTRAINT positive_area CHECK (area_needed > 0)
);

-- Audit logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 2. CREATE INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_plates_material ON plates(material_prefix);
CREATE INDEX IF NOT EXISTS idx_plates_consumed ON plates(is_consumed);
CREATE INDEX IF NOT EXISTS idx_plates_number ON plates(plate_number);
CREATE INDEX IF NOT EXISTS idx_plates_barcode ON plates(barcode) WHERE barcode IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_claims_plate ON claims(plate_id);
CREATE INDEX IF NOT EXISTS idx_claims_user ON claims(claimed_by);
CREATE INDEX IF NOT EXISTS idx_claims_project ON claims(project_number);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

-- ============================================
-- 3. CREATE FUNCTIONS
-- ============================================

-- Function to generate plate numbers
CREATE OR REPLACE FUNCTION generate_plate_number(material_prefix TEXT)
RETURNS TEXT AS $$
DECLARE
  next_number INTEGER;
  new_plate_number TEXT;
BEGIN
  -- Find lowest available number (including recycled numbers from consumed plates)
  SELECT COALESCE(
    (
      SELECT MIN(num)
      FROM generate_series(1, 999) AS num
      WHERE NOT EXISTS (
        SELECT 1 FROM plates
        WHERE plate_number = material_prefix || '-' || LPAD(num::TEXT, 3, '0')
        AND is_consumed = FALSE
      )
    ),
    1000
  ) INTO next_number;

  new_plate_number := material_prefix || '-' || LPAD(next_number::TEXT, 3, '0');
  RETURN new_plate_number;
END;
$$ LANGUAGE plpgsql;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 4. CREATE TRIGGERS
-- ============================================

DROP TRIGGER IF EXISTS profiles_updated_at ON profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS materials_updated_at ON materials;
CREATE TRIGGER materials_updated_at
  BEFORE UPDATE ON materials
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS plates_updated_at ON plates;
CREATE TRIGGER plates_updated_at
  BEFORE UPDATE ON plates
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ============================================
-- 5. INSERT INITIAL DATA
-- ============================================

-- Insert materials
INSERT INTO materials (prefix, qualities) VALUES
  ('S235', '["S235 zwart", "S235 gebeitst", "S235 gestraald"]'::jsonb),
  ('ALU', '["Aluminium"]'::jsonb),
  ('RVS', '["RVS 304", "RVS 316"]'::jsonb)
ON CONFLICT (prefix) DO NOTHING;

-- ============================================
-- 6. ROW LEVEL SECURITY (RLS)
-- ============================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE plates ENABLE ROW LEVEL SECURITY;
ALTER TABLE claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Profiles policies
DROP POLICY IF EXISTS "Users can read all profiles" ON profiles;
CREATE POLICY "Users can read all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can manage all profiles" ON profiles;
CREATE POLICY "Admins can manage all profiles"
  ON profiles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Materials policies
DROP POLICY IF EXISTS "Everyone can read materials" ON materials;
CREATE POLICY "Everyone can read materials"
  ON materials FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can manage materials" ON materials;
CREATE POLICY "Admins can manage materials"
  ON materials FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Plates policies
DROP POLICY IF EXISTS "Everyone can read active plates" ON plates;
DROP POLICY IF EXISTS "Users can read plates" ON plates;
DROP POLICY IF EXISTS "Werkvoorbereider and Admin can insert plates" ON plates;
DROP POLICY IF EXISTS "Werkvoorbereider and Admin can update plates" ON plates;
DROP POLICY IF EXISTS "Werkplaats can consume plates" ON plates;
DROP POLICY IF EXISTS "Users can update plates based on role" ON plates;
DROP POLICY IF EXISTS "All roles can update plates" ON plates;
DROP POLICY IF EXISTS "Admins can delete plates" ON plates;

CREATE POLICY "Users can read plates"
  ON plates FOR SELECT
  TO authenticated
  USING (
    is_consumed = FALSE
    OR
    consumed_by = auth.uid()
  );

CREATE POLICY "Werkvoorbereider and Admin can insert plates"
  ON plates FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'werkvoorbereider')
    )
  );

CREATE POLICY "All roles can update plates"
  ON plates FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'werkvoorbereider', 'werkplaats')
    )
    AND (
      EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid() AND role IN ('admin', 'werkvoorbereider')
      )
      OR
      (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE id = auth.uid() AND role = 'werkplaats'
        )
        AND is_consumed = FALSE
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'werkvoorbereider', 'werkplaats')
    )
    AND (
      EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid() AND role IN ('admin', 'werkvoorbereider')
      )
      OR
      (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE id = auth.uid() AND role = 'werkplaats'
        )
        AND is_consumed = TRUE
        AND consumed_by = auth.uid()
      )
    )
  );

CREATE POLICY "Admins can delete plates"
  ON plates FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Claims policies
DROP POLICY IF EXISTS "Everyone can read claims" ON claims;
CREATE POLICY "Everyone can read claims"
  ON claims FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users can create their own claims" ON claims;
CREATE POLICY "Users can create their own claims"
  ON claims FOR INSERT
  TO authenticated
  WITH CHECK (claimed_by = auth.uid());

DROP POLICY IF EXISTS "Users can delete their own claims" ON claims;
CREATE POLICY "Users can delete their own claims"
  ON claims FOR DELETE
  TO authenticated
  USING (claimed_by = auth.uid());

DROP POLICY IF EXISTS "Admins can delete any claim" ON claims;
CREATE POLICY "Admins can delete any claim"
  ON claims FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Audit logs policies
DROP POLICY IF EXISTS "Admins can read all logs" ON audit_logs;
CREATE POLICY "Admins can read all logs"
  ON audit_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Everyone can insert audit logs" ON audit_logs;
CREATE POLICY "Everyone can insert audit logs"
  ON audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- ============================================
-- 7. VERIFICATION QUERIES
-- ============================================

-- Run these to verify setup:
-- SELECT * FROM materials;
-- SELECT tablename FROM pg_tables WHERE schemaname = 'public';
-- SELECT * FROM profiles;

COMMIT;
