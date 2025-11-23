-- COMPLETE RESET van alle plates policies
-- Run dit VOLLEDIG in Supabase SQL Editor

-- Stap 1: Verwijder ALLE bestaande policies op plates tabel
DROP POLICY IF EXISTS "Everyone can read active plates" ON plates;
DROP POLICY IF EXISTS "Werkvoorbereider and Admin can insert plates" ON plates;
DROP POLICY IF EXISTS "Werkvoorbereider and Admin can update plates" ON plates;
DROP POLICY IF EXISTS "Werkplaats can consume plates" ON plates;
DROP POLICY IF EXISTS "Users can update plates based on role" ON plates;
DROP POLICY IF EXISTS "Admins can delete plates" ON plates;

-- Stap 2: Maak alle policies opnieuw aan met correcte logica

-- SELECT policy - iedereen kan actieve platen lezen
CREATE POLICY "Everyone can read active plates"
  ON plates FOR SELECT
  TO authenticated
  USING (is_consumed = FALSE);

-- INSERT policy - alleen admin en werkvoorbereider
CREATE POLICY "Werkvoorbereider and Admin can insert plates"
  ON plates FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'werkvoorbereider')
    )
  );

-- UPDATE policy - gecombineerd voor alle rollen
CREATE POLICY "All roles can update plates"
  ON plates FOR UPDATE
  TO authenticated
  USING (
    -- Check of gebruiker één van de rollen heeft
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'werkvoorbereider', 'werkplaats')
    )
    -- Werkplaats mag alleen niet-consumed platen updaten
    AND (
      EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid() AND role IN ('admin', 'werkvoorbereider')
      )
      OR
      (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE id = auth.uid() AND role = 'werkplaats'
        )
        AND is_consumed = FALSE
      )
    )
  )
  WITH CHECK (
    -- Check na update
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'werkvoorbereider', 'werkplaats')
    )
    AND (
      -- Admin en werkvoorbereider mogen alles
      EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid() AND role IN ('admin', 'werkvoorbereider')
      )
      OR
      -- Werkplaats mag alleen consumed = true met hun eigen ID
      (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE id = auth.uid() AND role = 'werkplaats'
        )
        AND is_consumed = TRUE
        AND consumed_by = auth.uid()
      )
    )
  );

-- DELETE policy - alleen admins
CREATE POLICY "Admins can delete plates"
  ON plates FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Stap 3: Verificatie - toon alle policies
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual as using_expression,
  with_check as with_check_expression
FROM pg_policies
WHERE tablename = 'plates'
ORDER BY cmd, policyname;

-- Stap 4: Test of huidige gebruiker een role heeft
SELECT
  auth.uid() as current_user_id,
  p.role,
  p.full_name
FROM profiles p
WHERE p.id = auth.uid();
