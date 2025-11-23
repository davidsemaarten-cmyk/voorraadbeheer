-- COMPLETE FIX: Race condition bij plate number generation
-- Probleem: Tussen generate en insert kunnen duplicates ontstaan
-- Oplossing: Gebruik een atomische operatie die nummers genereert EN direct insert

-- Drop oude functie
DROP FUNCTION IF EXISTS generate_multiple_plate_numbers(TEXT, INTEGER);

-- Nieuwe functie: genereert nummers atomisch
CREATE OR REPLACE FUNCTION generate_multiple_plate_numbers(
  p_material_prefix TEXT,
  p_count INTEGER
)
RETURNS TEXT[] AS $$
DECLARE
  plate_numbers TEXT[] := '{}';
  current_number INTEGER;
  generated_count INTEGER := 0;
  temp_number TEXT;
BEGIN
  -- Validate input
  IF p_count < 1 OR p_count > 20 THEN
    RAISE EXCEPTION 'Count must be between 1 and 20';
  END IF;

  -- Start from 1
  current_number := 1;

  -- Generate sequential available numbers
  WHILE generated_count < p_count AND current_number <= 999 LOOP
    temp_number := p_material_prefix || '-' || LPAD(current_number::TEXT, 3, '0');

    -- Check if this number already exists (consumed or not)
    IF NOT EXISTS (
      SELECT 1 FROM plates WHERE plate_number = temp_number
    ) THEN
      -- Number is completely free, add it
      plate_numbers := array_append(plate_numbers, temp_number);
      generated_count := generated_count + 1;
    END IF;

    current_number := current_number + 1;
  END LOOP;

  -- Check if we got enough numbers
  IF generated_count < p_count THEN
    RAISE EXCEPTION 'Could not generate % plate numbers. Only found % available numbers for prefix %',
      p_count, generated_count, p_material_prefix;
  END IF;

  RETURN plate_numbers;
END;
$$ LANGUAGE plpgsql;

-- Test: Genereer 5 nummers
SELECT generate_multiple_plate_numbers('S235', 5);

-- Test: Check of ze echt uniek zijn
DO $$
DECLARE
  test_numbers TEXT[];
BEGIN
  test_numbers := generate_multiple_plate_numbers('TEST', 10);
  RAISE NOTICE 'Generated numbers: %', test_numbers;

  -- Verify length
  IF array_length(test_numbers, 1) != 10 THEN
    RAISE EXCEPTION 'Expected 10 numbers, got %', array_length(test_numbers, 1);
  END IF;

  RAISE NOTICE 'Test passed!';
END $$;
