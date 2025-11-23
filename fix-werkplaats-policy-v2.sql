-- Complete fix voor werkplaats consume functionaliteit
-- Run dit VOLLEDIG in Supabase SQL Editor

-- Verwijder ALLE oude UPDATE policies op plates
DROP POLICY IF EXISTS "Werkvoorbereider and Admin can update plates" ON plates;
DROP POLICY IF EXISTS "Werkplaats can consume plates" ON plates;

-- Maak één gecombineerde UPDATE policy
CREATE POLICY "Users can update plates based on role"
  ON plates FOR UPDATE
  TO authenticated
  USING (
    -- Admin en werkvoorbereider kunnen alle platen updaten
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'werkvoorbereider')
    )
    OR
    -- Werkplaats kan alleen niet-verbruikte platen updaten om ze te verbruiken
    (
      EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid() AND role = 'werkplaats'
      )
      AND is_consumed = FALSE
    )
  )
  WITH CHECK (
    -- Admin en werkvoorbereider kunnen alles doen
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'werkvoorbereider')
    )
    OR
    -- Werkplaats mag alleen markeren als consumed door zichzelf
    (
      EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid() AND role = 'werkplaats'
      )
      AND is_consumed = TRUE
      AND consumed_by = auth.uid()
    )
  );

-- Test de policy
SELECT
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'plates'
ORDER BY policyname;
