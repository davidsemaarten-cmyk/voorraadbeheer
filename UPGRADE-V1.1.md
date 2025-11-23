# PlateStock v1.1 Upgrade Instructies

## Stap 1: Database Upgrade

Voer het volgende SQL script uit in de Supabase SQL Editor:

1. Open Supabase Dashboard
2. Ga naar "SQL Editor"
3. Open het bestand `database-v1.1-upgrade.sql`
4. Kopieer en plak de inhoud
5. Klik op "Run"

Dit voegt toe:
- `project_naam`, `project_fase`, `actief` kolommen aan de claims tabel
- Indexes voor betere performance
- Helper functies voor batch operaties
- Autocomplete functies

## Stap 2: Test de Nieuwe Features

### Feature 1: Meerdere Platen Toevoegen ✅

1. Ga naar Voorraad
2. Klik op "Meerdere Platen"
3. Vul basisgegevens in
4. Kies aantal (bijv. 5)
5. Kies locatie modus:
   - **Enkele locatie**: Alle platen op 1 plek
   - **Meerdere locaties**: Verdeel over verschillende locaties
6. Bij meerdere locaties: selecteer 2+ locaties
7. Verdeel aantal platen over locaties
8. Bevestig - je krijgt een overzicht met alle nummers

**Test scenario's:**
- 1 plaat → werkt als oude modal (geen locatie keuze)
- 5 platen, 1 locatie → alle in Lade 2
- 10 platen, 2 locaties → 5 in Lade 2, 5 in Lade 3
- 7 platen, 3 locaties → 3, 2, 2 verdeling

### Feature 2: Visuele Groepering (In Progress)

Nog niet geïmplementeerd.

### Feature 3: Bulk Claims Vrijgeven (Pending)

Nog niet geïmplementeerd.

### Feature 4: Autocomplete (Pending)

Nog niet geïmplementeerd.

## Bekende Issues

- Database script moet nog worden uitgevoerd
- Claims moeten worden gemigreerd van `project_number` naar `project_naam` + `project_fase`

## Rollback Procedure

Als er problemen zijn, voer dan uit:

```sql
ALTER TABLE claims DROP COLUMN IF EXISTS project_naam;
ALTER TABLE claims DROP COLUMN IF EXISTS project_fase;
ALTER TABLE claims DROP COLUMN IF EXISTS actief;

DROP FUNCTION IF EXISTS generate_multiple_plate_numbers;
DROP FUNCTION IF EXISTS get_project_suggestions;
DROP FUNCTION IF EXISTS get_fase_suggestions;
DROP FUNCTION IF EXISTS bulk_release_claims;
```
