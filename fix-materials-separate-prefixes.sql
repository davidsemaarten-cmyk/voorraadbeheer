-- FIX: Aparte prefixes voor elke materiaal-kwaliteit combinatie
-- Dit voorkomt duplicate plaatnummers tussen verschillende kwaliteiten

-- Stap 1: Verwijder oude materialen
DELETE FROM materials WHERE prefix IN ('S235', 'ALU', 'RVS');

-- Stap 2: Voeg nieuwe materialen toe met aparte prefixes
INSERT INTO materials (prefix, qualities) VALUES
  -- S235 varianten
  ('S235ZW', '["S235 zwart"]'::jsonb),
  ('S235GB', '["S235 gebeitst"]'::jsonb),
  ('S235GS', '["S235 gestraald"]'::jsonb),

  -- Aluminium (heeft maar 1 kwaliteit, dus kan gewoon ALU blijven)
  ('ALU', '["Aluminium"]'::jsonb),

  -- RVS varianten
  ('RVS304', '["RVS 304"]'::jsonb),
  ('RVS316', '["RVS 316"]'::jsonb)
ON CONFLICT (prefix) DO NOTHING;

-- Stap 3: Update bestaande platen (als die er zijn)
-- S235 zwart
UPDATE plates
SET material_prefix = 'S235ZW'
WHERE material_prefix = 'S235' AND quality = 'S235 zwart';

-- S235 gebeitst
UPDATE plates
SET material_prefix = 'S235GB'
WHERE material_prefix = 'S235' AND quality = 'S235 gebeitst';

-- S235 gestraald
UPDATE plates
SET material_prefix = 'S235GS'
WHERE material_prefix = 'S235' AND quality = 'S235 gestraald';

-- RVS 304
UPDATE plates
SET material_prefix = 'RVS304'
WHERE material_prefix = 'RVS' AND quality = 'RVS 304';

-- RVS 316
UPDATE plates
SET material_prefix = 'RVS316'
WHERE material_prefix = 'RVS' AND quality = 'RVS 316';

-- Stap 4: Verify
SELECT
  material_prefix,
  COUNT(*) as aantal_platen
FROM plates
GROUP BY material_prefix
ORDER BY material_prefix;

-- Stap 5: Test nummering
SELECT
  'S235ZW' as materiaal,
  generate_multiple_plate_numbers('S235ZW', 3) as nummers
UNION ALL
SELECT
  'S235GB' as materiaal,
  generate_multiple_plate_numbers('S235GB', 3) as nummers
UNION ALL
SELECT
  'ALU' as materiaal,
  generate_multiple_plate_numbers('ALU', 3) as nummers;

-- Dit zou moeten resulteren in:
-- S235ZW: [S235ZW-001, S235ZW-002, S235ZW-003]
-- S235GB: [S235GB-001, S235GB-002, S235GB-003]
-- ALU: [ALU-001, ALU-002, ALU-003]
