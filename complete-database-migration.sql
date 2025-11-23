-- ====================================
-- COMPLETE DATABASE MIGRATION
-- Combines v1.1 features + bug fixes
-- ====================================

-- PART 1: v1.1 Features (Claims improvements)
-- Add new columns to claims table
ALTER TABLE claims
  ADD COLUMN IF NOT EXISTS project_naam TEXT,
  ADD COLUMN IF NOT EXISTS project_fase TEXT,
  ADD COLUMN IF NOT EXISTS actief BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS m2_geclaimd NUMERIC(10,2);

-- Migrate existing data
UPDATE claims
SET
  project_naam = SPLIT_PART(project_number, '-', 1),
  project_fase = SPLIT_PART(project_number, '-', 2)
WHERE project_naam IS NULL AND project_number IS NOT NULL;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_claims_project_naam ON claims(project_naam);
CREATE INDEX IF NOT EXISTS idx_claims_project_fase ON claims(project_fase);
CREATE INDEX IF NOT EXISTS idx_claims_project_naam_fase ON claims(project_naam, project_fase);
CREATE INDEX IF NOT EXISTS idx_claims_actief ON claims(actief) WHERE actief = TRUE;

CREATE INDEX IF NOT EXISTS idx_plates_grouping ON plates(
  material_prefix,
  quality,
  thickness,
  width,
  length,
  location
) WHERE is_consumed = FALSE;

-- Database function: Bulk release claims
DROP FUNCTION IF EXISTS bulk_release_claims(TEXT, TEXT);

CREATE OR REPLACE FUNCTION bulk_release_claims(
  p_project_naam TEXT,
  p_project_fase TEXT
)
RETURNS JSON AS $$
DECLARE
  claims_released INTEGER := 0;
  plates_freed INTEGER := 0;
  claim_record RECORD;
BEGIN
  -- Loop through all active claims for this project-phase
  FOR claim_record IN
    SELECT id, plate_id
    FROM claims
    WHERE project_naam = p_project_naam
      AND project_fase = p_project_fase
      AND actief = TRUE
  LOOP
    -- Mark claim as inactive
    UPDATE claims
    SET actief = FALSE
    WHERE id = claim_record.id;

    claims_released := claims_released + 1;

    -- Check if plate has no more active claims
    IF NOT EXISTS (
      SELECT 1 FROM claims
      WHERE plate_id = claim_record.plate_id
        AND actief = TRUE
        AND id != claim_record.id
    ) THEN
      plates_freed := plates_freed + 1;
    END IF;
  END LOOP;

  RETURN json_build_object(
    'claims_released', claims_released,
    'plates_freed', plates_freed
  );
END;
$$ LANGUAGE plpgsql;

-- Database function: Get project suggestions
DROP FUNCTION IF EXISTS get_project_suggestions(TEXT, INTEGER);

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
  ORDER BY aantal_claims DESC, c.project_naam
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- Database function: Get fase suggestions
DROP FUNCTION IF EXISTS get_fase_suggestions(TEXT, TEXT, INTEGER);

CREATE OR REPLACE FUNCTION get_fase_suggestions(
  p_project_naam TEXT,
  p_search TEXT,
  p_limit INTEGER DEFAULT 5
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
    AND (p_search IS NULL OR c.project_fase ILIKE p_search || '%')
  GROUP BY c.project_fase
  ORDER BY aantal_claims DESC, c.project_fase
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- PART 2: Bug Fix - Material Schema Restructure
-- Add new columns to materials table
ALTER TABLE materials
  ADD COLUMN IF NOT EXISTS naam TEXT,
  ADD COLUMN IF NOT EXISTS plaatcode TEXT;

-- Migrate existing data
UPDATE materials
SET
  naam = CASE
    WHEN qualities IS NOT NULL AND jsonb_array_length(qualities) > 0
    THEN qualities->>0  -- First quality from JSONB array
    ELSE prefix  -- Fallback: use prefix as naam if no qualities
  END,
  plaatcode = prefix
WHERE naam IS NULL;

-- Add NOT NULL constraints after data migration
ALTER TABLE materials
  ALTER COLUMN naam SET NOT NULL,
  ALTER COLUMN plaatcode SET NOT NULL;

-- Make plaatcode unique
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'materials_plaatcode_unique'
  ) THEN
    ALTER TABLE materials ADD CONSTRAINT materials_plaatcode_unique UNIQUE (plaatcode);
  END IF;
END $$;

-- Check for materials with multiple qualities (should not exist)
DO $$
DECLARE
  multi_quality_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO multi_quality_count
  FROM materials
  WHERE jsonb_array_length(qualities) > 1;

  IF multi_quality_count > 0 THEN
    RAISE WARNING 'There are % materials with multiple qualities. These need manual migration!', multi_quality_count;
  ELSE
    -- Drop qualities column if all materials have been migrated
    ALTER TABLE materials DROP COLUMN IF EXISTS qualities;
    RAISE NOTICE 'Materials table successfully migrated to new schema';
  END IF;
END $$;

-- PART 3: Verify Migration
DO $$
BEGIN
  RAISE NOTICE '=== Migration Complete ===';
  RAISE NOTICE 'Claims table updated with project_naam, project_fase, actief, m2_geclaimd';
  RAISE NOTICE 'Materials table updated with naam and plaatcode';
  RAISE NOTICE 'Database functions created for bulk operations and autocomplete';
  RAISE NOTICE 'Indexes created for performance';
END $$;

-- Show current state
SELECT
  'Claims columns' as check_type,
  COUNT(*) FILTER (WHERE project_naam IS NOT NULL) as with_project_naam,
  COUNT(*) FILTER (WHERE actief = TRUE) as active_claims,
  COUNT(*) as total_claims
FROM claims
UNION ALL
SELECT
  'Materials' as check_type,
  COUNT(*) FILTER (WHERE naam IS NOT NULL) as with_naam,
  COUNT(*) FILTER (WHERE plaatcode IS NOT NULL) as with_plaatcode,
  COUNT(*) as total_materials
FROM materials;
