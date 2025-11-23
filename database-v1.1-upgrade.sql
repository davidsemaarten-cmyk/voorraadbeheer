-- PlateStock v1.1 Database Upgrade
-- Run this script in Supabase SQL Editor AFTER the base setup

-- ============================================
-- 1. UPDATE CLAIMS TABLE STRUCTURE
-- ============================================

-- Add new columns for project management
ALTER TABLE claims
  ADD COLUMN IF NOT EXISTS project_naam TEXT,
  ADD COLUMN IF NOT EXISTS project_fase TEXT,
  ADD COLUMN IF NOT EXISTS actief BOOLEAN DEFAULT TRUE;

-- Migrate existing data (project_number → project_naam and project_fase)
-- Format: "ProjectNaam-Fase" → separate columns
UPDATE claims
SET
  project_naam = SPLIT_PART(project_number, '-', 1),
  project_fase = SPLIT_PART(project_number, '-', 2)
WHERE project_naam IS NULL;

-- Make new columns required (after migration)
ALTER TABLE claims
  ALTER COLUMN project_naam SET NOT NULL,
  ALTER COLUMN project_fase SET NOT NULL,
  ALTER COLUMN actief SET NOT NULL;

-- ============================================
-- 2. CREATE ADDITIONAL INDEXES FOR PERFORMANCE
-- ============================================

-- For autocomplete queries (project/fase suggestions)
CREATE INDEX IF NOT EXISTS idx_claims_project_naam ON claims(project_naam);
CREATE INDEX IF NOT EXISTS idx_claims_project_fase ON claims(project_fase);
CREATE INDEX IF NOT EXISTS idx_claims_actief ON claims(actief) WHERE actief = TRUE;

-- Composite index for filtering by project + fase
CREATE INDEX IF NOT EXISTS idx_claims_project_naam_fase ON claims(project_naam, project_fase);

-- For plate grouping queries (material + dimensions + location)
CREATE INDEX IF NOT EXISTS idx_plates_grouping ON plates(
  material_prefix,
  quality,
  thickness,
  width,
  length,
  location,
  is_consumed
) WHERE is_consumed = FALSE;

-- For claims count per plate (performance optimization)
CREATE INDEX IF NOT EXISTS idx_claims_plate_actief ON claims(plate_id, actief);

-- ============================================
-- 3. CREATE HELPER FUNCTIONS
-- ============================================

-- Function to generate multiple plate numbers at once
CREATE OR REPLACE FUNCTION generate_multiple_plate_numbers(
  p_material_prefix TEXT,
  p_count INTEGER
)
RETURNS TEXT[] AS $$
DECLARE
  plate_numbers TEXT[] := '{}';
  next_number INTEGER;
  i INTEGER;
BEGIN
  -- Validate input
  IF p_count < 1 OR p_count > 20 THEN
    RAISE EXCEPTION 'Count must be between 1 and 20';
  END IF;

  -- Find first available number
  SELECT COALESCE(
    (
      SELECT MIN(num)
      FROM generate_series(1, 999) AS num
      WHERE NOT EXISTS (
        SELECT 1 FROM plates
        WHERE plate_number = p_material_prefix || '-' || LPAD(num::TEXT, 3, '0')
        AND is_consumed = FALSE
      )
    ),
    1000
  ) INTO next_number;

  -- Generate sequential numbers
  FOR i IN 0..(p_count - 1) LOOP
    -- Check if number is available (skip consumed numbers)
    WHILE EXISTS (
      SELECT 1 FROM plates
      WHERE plate_number = p_material_prefix || '-' || LPAD((next_number + i)::TEXT, 3, '0')
      AND is_consumed = FALSE
    ) LOOP
      i := i + 1;
    END LOOP;

    plate_numbers := array_append(
      plate_numbers,
      p_material_prefix || '-' || LPAD((next_number + i)::TEXT, 3, '0')
    );
  END LOOP;

  RETURN plate_numbers;
END;
$$ LANGUAGE plpgsql;

-- Function to get project suggestions for autocomplete
CREATE OR REPLACE FUNCTION get_project_suggestions(
  p_search TEXT,
  p_limit INTEGER DEFAULT 5
)
RETURNS TABLE (
  project_naam TEXT,
  aantal_claims BIGINT,
  heeft_actieve BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.project_naam,
    COUNT(*)::BIGINT as aantal_claims,
    BOOL_OR(c.actief) as heeft_actieve
  FROM claims c
  WHERE c.project_naam ILIKE p_search || '%'
  GROUP BY c.project_naam
  ORDER BY COUNT(*) DESC, c.project_naam
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- Function to get fase suggestions for a project
CREATE OR REPLACE FUNCTION get_fase_suggestions(
  p_project_naam TEXT
)
RETURNS TABLE (
  project_fase TEXT,
  aantal_claims BIGINT,
  heeft_actieve BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.project_fase,
    COUNT(*)::BIGINT as aantal_claims,
    BOOL_OR(c.actief) as heeft_actieve
  FROM claims c
  WHERE c.project_naam = p_project_naam
  GROUP BY c.project_fase
  ORDER BY c.project_fase DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to bulk release claims for a project-fase
CREATE OR REPLACE FUNCTION bulk_release_claims(
  p_project_naam TEXT,
  p_project_fase TEXT
)
RETURNS TABLE (
  claims_released INTEGER,
  plates_freed INTEGER
) AS $$
DECLARE
  v_claims_released INTEGER;
  v_plates_freed INTEGER;
BEGIN
  -- Set claims inactive
  UPDATE claims
  SET actief = FALSE
  WHERE project_naam = p_project_naam
    AND project_fase = p_project_fase
    AND actief = TRUE;

  GET DIAGNOSTICS v_claims_released = ROW_COUNT;

  -- Count plates that will be freed (no other active claims)
  SELECT COUNT(DISTINCT plate_id)::INTEGER
  INTO v_plates_freed
  FROM claims
  WHERE project_naam = p_project_naam
    AND project_fase = p_project_fase
    AND NOT EXISTS (
      SELECT 1 FROM claims c2
      WHERE c2.plate_id = claims.plate_id
        AND c2.actief = TRUE
    );

  -- Note: We don't update plate status here
  -- That should be done in application logic or a separate trigger
  -- to maintain better control and audit trail

  RETURN QUERY SELECT v_claims_released, v_plates_freed;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 4. UPDATE RLS POLICIES FOR CLAIMS
-- ============================================

-- Update claims policies to handle actief column
DROP POLICY IF EXISTS "Users can update their own claims" ON claims;
CREATE POLICY "Users can update their own claims"
  ON claims FOR UPDATE
  TO authenticated
  USING (claimed_by = auth.uid())
  WITH CHECK (claimed_by = auth.uid());

DROP POLICY IF EXISTS "Admins can update any claim" ON claims;
CREATE POLICY "Admins can update any claim"
  ON claims FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================
-- 5. VERIFICATION QUERIES
-- ============================================

-- Test multiple plate number generation:
-- SELECT generate_multiple_plate_numbers('S235', 5);

-- Test project suggestions:
-- SELECT * FROM get_project_suggestions('Wees', 5);

-- Test fase suggestions:
-- SELECT * FROM get_fase_suggestions('Weesperstraat');

-- Verify new columns:
-- SELECT project_naam, project_fase, actief FROM claims LIMIT 10;

COMMIT;
