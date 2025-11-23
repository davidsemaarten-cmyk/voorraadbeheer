-- DIAGNOSE: Welke plaatnummers bestaan er al?

-- Stap 1: Toon alle bestaande platen
SELECT
  plate_number,
  material_prefix,
  is_consumed,
  created_at
FROM plates
ORDER BY material_prefix, plate_number;

-- Stap 2: Test de functie met debug output
DO $$
DECLARE
  test_numbers TEXT[];
  num TEXT;
BEGIN
  RAISE NOTICE '=== Testing generate_multiple_plate_numbers ===';

  test_numbers := generate_multiple_plate_numbers('S235', 5);

  RAISE NOTICE 'Generated % numbers:', array_length(test_numbers, 1);

  FOREACH num IN ARRAY test_numbers
  LOOP
    RAISE NOTICE '  - %', num;

    -- Check if this number already exists
    IF EXISTS (SELECT 1 FROM plates WHERE plate_number = num) THEN
      RAISE WARNING '    ^^^ NUMBER ALREADY EXISTS IN DATABASE!';
    END IF;
  END LOOP;

  -- Check for duplicates in array itself
  IF (SELECT COUNT(*) FROM unnest(test_numbers) AS t) !=
     (SELECT COUNT(DISTINCT t) FROM unnest(test_numbers) AS t) THEN
    RAISE WARNING 'DUPLICATES FOUND IN GENERATED ARRAY!';
  ELSE
    RAISE NOTICE 'No duplicates in generated array';
  END IF;
END $$;

-- Stap 3: Toon de huidige query die de functie gebruikt
EXPLAIN ANALYZE
SELECT
  num,
  EXISTS (
    SELECT 1 FROM plates
    WHERE plate_number = 'S235-' || LPAD(num::TEXT, 3, '0')
  ) as exists
FROM generate_series(1, 10) AS num;
