-- DEFINITIEVE FIX: generate_multiple_plate_numbers
-- Probleem: FOR loop variabele (i) wordt aangepast in WHILE loop -> undefined behavior
-- Oplossing: Gebruik aparte variabelen voor loop index en current number

DROP FUNCTION IF EXISTS generate_multiple_plate_numbers(TEXT, INTEGER);

CREATE OR REPLACE FUNCTION generate_multiple_plate_numbers(
  p_material_prefix TEXT,
  p_count INTEGER
)
RETURNS TEXT[] AS $$
DECLARE
  plate_numbers TEXT[] := '{}';
  current_num INTEGER := 1;  -- Start bij 1
  generated_count INTEGER := 0;  -- Teller voor gegenereerde nummers
  candidate_number TEXT;
BEGIN
  -- Validate input
  IF p_count < 1 OR p_count > 20 THEN
    RAISE EXCEPTION 'Count must be between 1 and 20';
  END IF;

  -- Loop totdat we genoeg nummers hebben
  WHILE generated_count < p_count AND current_num <= 999 LOOP
    -- Maak kandidaat nummer
    candidate_number := p_material_prefix || '-' || LPAD(current_num::TEXT, 3, '0');

    -- Check of dit nummer NIET bestaat (ongeacht consumed status)
    -- Dit voorkomt duplicate key errors
    IF NOT EXISTS (
      SELECT 1
      FROM plates
      WHERE plate_number = candidate_number
    ) THEN
      -- Nummer is beschikbaar, voeg toe
      plate_numbers := array_append(plate_numbers, candidate_number);
      generated_count := generated_count + 1;
    END IF;

    -- Ga naar volgend nummer
    current_num := current_num + 1;
  END LOOP;

  -- Check of we genoeg nummers hebben gevonden
  IF generated_count < p_count THEN
    RAISE EXCEPTION 'Kon slechts % van % nummers genereren voor prefix %. Nummers raken op!',
      generated_count, p_count, p_material_prefix;
  END IF;

  RETURN plate_numbers;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- TESTS
-- ============================================

-- Test 1: Genereer 5 nummers
DO $$
DECLARE
  numbers TEXT[];
BEGIN
  RAISE NOTICE '=== Test 1: Generate 5 numbers ===';
  numbers := generate_multiple_plate_numbers('S235', 5);
  RAISE NOTICE 'Result: %', numbers;
END $$;

-- Test 2: Check duplicates
DO $$
DECLARE
  numbers TEXT[];
  unique_count INTEGER;
  total_count INTEGER;
BEGIN
  RAISE NOTICE '=== Test 2: Check for duplicates ===';
  numbers := generate_multiple_plate_numbers('ALU', 10);

  total_count := array_length(numbers, 1);
  SELECT COUNT(DISTINCT unnest) INTO unique_count FROM unnest(numbers);

  IF total_count != unique_count THEN
    RAISE EXCEPTION 'DUPLICATES GEVONDEN! Total: %, Unique: %', total_count, unique_count;
  END IF;

  RAISE NOTICE 'SUCCESS: Geen duplicates (% nummers)', total_count;
END $$;

-- Test 3: Check sequential
DO $$
DECLARE
  numbers TEXT[];
BEGIN
  RAISE NOTICE '=== Test 3: Check sequential ===';
  numbers := generate_multiple_plate_numbers('RVS', 7);
  RAISE NOTICE 'Numbers: %', numbers;
  RAISE NOTICE 'Should be: RVS-001, RVS-002, RVS-003, RVS-004, RVS-005, RVS-006, RVS-007';
END $$;
