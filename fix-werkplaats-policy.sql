-- Fix RLS policy voor werkplaats om platen te kunnen verbruiken
-- Run dit in Supabase SQL Editor

-- Verwijder oude policy
DROP POLICY IF EXISTS "Werkplaats can consume plates" ON plates;

-- Maak nieuwe policy die werkplaats toestaat om platen te updaten naar consumed
CREATE POLICY "Werkplaats can consume plates"
  ON plates FOR UPDATE
  TO authenticated
  USING (
    -- Werkplaats gebruikers kunnen platen updaten
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('werkplaats', 'admin')
    )
    -- En alleen als de plaat nog niet verbruikt is
    AND is_consumed = FALSE
  )
  WITH CHECK (
    -- Na de update moet de plaat consumed zijn en door deze gebruiker
    is_consumed = TRUE AND consumed_by = auth.uid()
  );

-- Test de policy
SELECT current_setting('request.jwt.claims', true)::json->>'sub' as current_user_id;
