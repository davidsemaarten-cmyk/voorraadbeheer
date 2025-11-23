-- Complete fix voor generate_plate_number functie
-- Run dit VOLLEDIG in Supabase SQL Editor

-- Verwijder alle oude versies
DROP FUNCTION IF EXISTS generate_plate_number(TEXT);
DROP FUNCTION IF EXISTS generate_plate_number(p_material_prefix TEXT);

-- Maak de functie opnieuw met correcte naam
CREATE OR REPLACE FUNCTION generate_plate_number(p_material_prefix TEXT)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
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
        WHERE plates.plate_number = p_material_prefix || '-' || LPAD(num::TEXT, 3, '0')
        AND plates.is_consumed = FALSE
      )
    ),
    1000
  ) INTO next_number;

  new_plate_number := p_material_prefix || '-' || LPAD(next_number::TEXT, 3, '0');
  RETURN new_plate_number;
END;
$$;

-- Test de functie
SELECT generate_plate_number('S235') as s235_number;
SELECT generate_plate_number('ALU') as alu_number;
SELECT generate_plate_number('RVS') as rvs_number;

-- Verwacht resultaat:
-- s235_number: S235-001
-- alu_number: ALU-001
-- rvs_number: RVS-001
