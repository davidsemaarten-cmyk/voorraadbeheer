-- Check welke plaatnummers al in de database zitten

SELECT
  plate_number,
  material_prefix,
  is_consumed,
  location,
  created_at
FROM plates
ORDER BY material_prefix, plate_number;

-- Count per materiaal
SELECT
  material_prefix,
  COUNT(*) as total,
  COUNT(*) FILTER (WHERE is_consumed = FALSE) as active,
  COUNT(*) FILTER (WHERE is_consumed = TRUE) as consumed
FROM plates
GROUP BY material_prefix
ORDER BY material_prefix;

-- Test: Wat zou de functie genereren?
SELECT generate_multiple_plate_numbers('S235', 5) as generated_numbers;

-- Check: Bestaan die nummers al?
DO $$
DECLARE
  test_numbers TEXT[];
  num TEXT;
BEGIN
  test_numbers := generate_multiple_plate_numbers('S235', 5);

  RAISE NOTICE 'Generated numbers: %', test_numbers;

  FOREACH num IN ARRAY test_numbers LOOP
    IF EXISTS (SELECT 1 FROM plates WHERE plate_number = num) THEN
      RAISE WARNING 'Number % ALREADY EXISTS in database!', num;
    ELSE
      RAISE NOTICE 'Number % is available', num;
    END IF;
  END LOOP;
END $$;

-- DELETE alle test platen als je opnieuw wilt beginnen:
-- DELETE FROM plates WHERE material_prefix IN ('S235', 'ALU', 'RVS', 'TEST');
