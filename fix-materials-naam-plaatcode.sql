-- FIX: Materiaal tabel herstructureren met naam en plaatcode
-- Probleem: Dropdown toont technische codes (S235ZW) ipv leesbare namen
-- Oplossing: Voeg 'naam' veld toe voor UI display, gebruik 'plaatcode' voor nummering

-- Stap 1: Backup huidige data
CREATE TEMP TABLE materials_backup AS SELECT * FROM materials;

-- Stap 2: Voeg nieuwe kolommen toe
ALTER TABLE materials
  ADD COLUMN IF NOT EXISTS naam TEXT,
  ADD COLUMN IF NOT EXISTS plaatcode TEXT;

-- Stap 3: Migreer bestaande data
-- Voor materialen met één kwaliteit: naam = kwaliteit, plaatcode = prefix
UPDATE materials
SET
  naam = qualities->>0,  -- Eerste (en enige) kwaliteit uit JSONB array
  plaatcode = prefix
WHERE jsonb_array_length(qualities) = 1;

-- Stap 4: Voeg NOT NULL constraints toe (na data migratie)
ALTER TABLE materials
  ALTER COLUMN naam SET NOT NULL,
  ALTER COLUMN plaatcode SET NOT NULL;

-- Stap 5: Maak plaatcode unique (dit is wat we gebruiken voor plaatnummers)
ALTER TABLE materials
  ADD CONSTRAINT materials_plaatcode_unique UNIQUE (plaatcode);

-- Stap 6: Verwijder oude 'qualities' kolom (niet meer nodig)
-- LET OP: Eerst checken of er geen materialen zijn met meerdere kwaliteiten
DO $$
DECLARE
  multi_quality_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO multi_quality_count
  FROM materials
  WHERE jsonb_array_length(qualities) > 1;

  IF multi_quality_count > 0 THEN
    RAISE EXCEPTION 'Er zijn nog % materialen met meerdere kwaliteiten. Fix deze eerst!', multi_quality_count;
  END IF;

  -- Als alles OK is, verwijder de kolom
  ALTER TABLE materials DROP COLUMN qualities;

  RAISE NOTICE 'Qualities kolom succesvol verwijderd';
END $$;

-- Stap 7: Hernoem 'prefix' naar iets duidelijkers (optioneel, voor backwards compatibility)
-- We houden 'prefix' maar gebruiken 'plaatcode' als primary identifier
-- Later kunnen we 'prefix' deprecaten

-- Stap 8: Update de generate_multiple_plate_numbers functie om plaatcode te gebruiken
-- (Functie gebruikt al material_prefix parameter, dus geen wijziging nodig)

-- Stap 9: Verify migration
SELECT
  plaatcode,
  naam,
  prefix,
  COUNT(*) OVER() as total_materials
FROM materials
ORDER BY plaatcode;

-- Stap 10: Test met een query
SELECT
  plaatcode || '-001' asvoorbeeld_plaatnummer,
  naam as weergave_naam
FROM materials
ORDER BY plaatcode;

-- EXPECTED RESULT:
-- plaatcode  | naam              | prefix
-- -----------|-------------------|---------
-- ALU        | Aluminium         | ALU
-- RVS304     | RVS 304           | RVS304
-- RVS316     | RVS 316           | RVS316
-- S235GB     | S235 gebeitst     | S235GB
-- S235GS     | S235 gestraald    | S235GS
-- S235ZW     | S235 zwart        | S235ZW
