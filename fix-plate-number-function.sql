-- Fix: "column reference material_prefix is ambiguous" error
-- Run dit in Supabase SQL Editor

-- Drop de oude functie
DROP FUNCTION IF EXISTS generate_plate_number(TEXT);

-- Maak nieuwe functie met gefixte parameter naam
CREATE OR REPLACE FUNCTION generate_plate_number(p_material_prefix TEXT)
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
        WHERE plate_number = p_material_prefix || '-' || LPAD(num::TEXT, 3, '0')
        AND is_consumed = FALSE
      )
    ),
    1000 -- Fallback if somehow all 999 are in use
  ) INTO next_number;

  new_plate_number := p_material_prefix || '-' || LPAD(next_number::TEXT, 3, '0');
  RETURN new_plate_number;
END;
$$ LANGUAGE plpgsql;

-- Test de functie
SELECT generate_plate_number('S235');
SELECT generate_plate_number('ALU');
SELECT generate_plate_number('RVS');

-- Je zou moeten zien:
-- S235-001
-- ALU-001
-- RVS-001
