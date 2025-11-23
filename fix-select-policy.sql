-- FIX: Het probleem is de SELECT policy!
-- Na een UPDATE probeert Supabase automatisch de rij te SELECT-en
-- Maar onze SELECT policy staat alleen (is_consumed = FALSE)
-- Dus na het updaten naar is_consumed = TRUE kan de rij niet meer worden gelezen!

-- OPLOSSING: SELECT policy moet ALLE platen toestaan, of platen die je hebt consumed

-- Verwijder oude SELECT policy
DROP POLICY IF EXISTS "Everyone can read active plates" ON plates;

-- Nieuwe SELECT policy: lees niet-consumed platen OF platen die je zelf hebt consumed
CREATE POLICY "Users can read plates"
  ON plates FOR SELECT
  TO authenticated
  USING (
    is_consumed = FALSE
    OR
    consumed_by = auth.uid()
  );

-- Test: dit zou nu moeten werken
SELECT * FROM plates WHERE plate_number = 'S235-001';
