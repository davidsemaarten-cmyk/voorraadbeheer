-- FIX: generate_multiple_plate_numbers() genereert duplicates
-- Probleem: De loop incrementeert i verkeerd, waardoor nummers overlappen

DROP FUNCTION IF EXISTS generate_multiple_plate_numbers(TEXT, INTEGER);

CREATE OR REPLACE FUNCTION generate_multiple_plate_numbers(
  p_material_prefix TEXT,
  p_count INTEGER
)
RETURNS TEXT[] AS $$
DECLARE
  plate_numbers TEXT[] := '{}';
  current_number INTEGER;
  generated_count INTEGER := 0;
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
  ) INTO current_number;

  -- Generate sequential available numbers
  WHILE generated_count < p_count LOOP
    -- Check if current number is available
    IF NOT EXISTS (
      SELECT 1 FROM plates
      WHERE plate_number = p_material_prefix || '-' || LPAD(current_number::TEXT, 3, '0')
      AND is_consumed = FALSE
    ) THEN
      -- Number is available, add it
      plate_numbers := array_append(
        plate_numbers,
        p_material_prefix || '-' || LPAD(current_number::TEXT, 3, '0')
      );
      generated_count := generated_count + 1;
    END IF;

    -- Move to next number
    current_number := current_number + 1;

    -- Safety check: don't go above 999
    IF current_number > 999 THEN
      RAISE EXCEPTION 'No more plate numbers available for prefix %', p_material_prefix;
    END IF;
  END LOOP;

  RETURN plate_numbers;
END;
$$ LANGUAGE plpgsql;

-- Test de functie
SELECT generate_multiple_plate_numbers('S235', 5);
SELECT generate_multiple_plate_numbers('ALU', 3);

-- Verify geen duplicates
DO $$
DECLARE
  test_numbers TEXT[];
  i INTEGER;
  j INTEGER;
BEGIN
  test_numbers := generate_multiple_plate_numbers('TEST', 10);

  -- Check for duplicates
  FOR i IN 1..array_length(test_numbers, 1) LOOP
    FOR j IN (i+1)..array_length(test_numbers, 1) LOOP
      IF test_numbers[i] = test_numbers[j] THEN
        RAISE EXCEPTION 'Duplicate found: % at positions % and %', test_numbers[i], i, j;
      END IF;
    END LOOP;
  END LOOP;

  RAISE NOTICE 'Test passed: No duplicates found in %', test_numbers;
END $$;
