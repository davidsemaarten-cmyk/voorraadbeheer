# MC Kersten Voorraadbeheer - Setup Instructies

## Stap 1: Supabase Database Opzetten

### 1.1 Database Schema Aanmaken

1. Ga naar [Supabase Dashboard](https://supabase.com/dashboard)
2. Open je project: **bxkwotsamkbtjbkntojj**
3. Ga naar **SQL Editor** in het linkermenu
4. Klik op **New Query**
5. Kopieer de VOLLEDIGE inhoud van `supabase-setup.sql`
6. Plak het in de SQL editor
7. Klik op **Run** (of druk op Ctrl+Enter)
8. Wacht tot alle queries succesvol uitgevoerd zijn (groen vinkje)

### 1.2 Test Accounts Aanmaken

**BELANGRIJK**: Je moet eerst de test users aanmaken via Supabase Auth, en daarna hun profiles.

#### Optie A: Via Supabase Dashboard (Aanbevolen)

1. Ga naar **Authentication** > **Users** in Supabase Dashboard
2. Klik op **Add user** > **Create new user**
3. Maak deze 3 accounts aan:

**Admin Account:**
- Email: `admin@mckersten.nl`
- Password: `Admin123!`
- Auto Confirm User: ✅ (aanvinken!)

**Werkvoorbereider Account:**
- Email: `maarten@mckersten.nl`
- Password: `Werk123!`
- Auto Confirm User: ✅

**Werkplaats Account:**
- Email: `werkplaats@mckersten.nl`
- Password: `Werk123!`
- Auto Confirm User: ✅

4. Na het aanmaken van elke user, kopieer hun **UUID** (staat in de users tabel)

#### Optie B: Via SQL (Als Dashboard niet werkt)

Ga naar SQL Editor en voer uit:

```sql
-- Verkrijg de user IDs die Supabase heeft aangemaakt
SELECT id, email FROM auth.users;
```

Kopieer de UUIDs en gebruik ze in onderstaande queries.

### 1.3 Profiles Toevoegen

Ga naar SQL Editor en voer uit (vervang de UUIDs met de echte UUIDs van stap 1.2):

```sql
-- Admin profile
INSERT INTO profiles (id, email, full_name, role)
VALUES (
  'VERVANG_MET_ADMIN_UUID',
  'admin@mckersten.nl',
  'Admin Beheerder',
  'admin'
);

-- Werkvoorbereider profile
INSERT INTO profiles (id, email, full_name, role)
VALUES (
  'VERVANG_MET_MAARTEN_UUID',
  'maarten@mckersten.nl',
  'Maarten Werkvoorbereider',
  'werkvoorbereider'
);

-- Werkplaats profile
INSERT INTO profiles (id, email, full_name, role)
VALUES (
  'VERVANG_MET_WERKPLAATS_UUID',
  'werkplaats@mckersten.nl',
  'Werkplaats Medewerker',
  'werkplaats'
);
```

### 1.4 Verificatie

Voer deze query uit om te controleren of alles werkt:

```sql
-- Check of alle profiles correct zijn
SELECT p.email, p.full_name, p.role
FROM profiles p
ORDER BY p.role;

-- Check of materials zijn toegevoegd
SELECT * FROM materials;

-- Test de plate number generator
SELECT generate_plate_number('S235');
SELECT generate_plate_number('ALU');
```

Je zou moeten zien:
- 3 profiles (admin, maarten, werkplaats)
- 3 materials (S235, ALU, RVS)
- Plaatnummers zoals "S235-001", "ALU-001"

## Stap 2: Lokale Development Server Starten

```bash
npm run dev
```

De applicatie draait nu op: `http://localhost:5173`

Voor toegang vanaf tablet/andere apparaten op hetzelfde netwerk:
- Check de console output voor het netwerk adres (bijv. `http://192.168.1.10:5173`)
- Of gebruik: `npm run dev -- --host` (dit doet de package.json al automatisch)

## Stap 3: Test de Login

1. Open `http://localhost:5173`
2. Je zou een login scherm moeten zien
3. Test met de accounts:
   - Admin: `admin@mckersten.nl` / `Admin123!`
   - Werkvoorbereider: `maarten@mckersten.nl` / `Werk123!`
   - Werkplaats: `werkplaats@mckersten.nl` / `Werk123!`

## Stap 4: Troubleshooting

### Database Errors

**Error: "permission denied for table profiles"**
→ RLS policies zijn niet goed. Run het SQL script opnieuw.

**Error: "relation does not exist"**
→ Tabellen zijn niet aangemaakt. Controleer of alle queries succesvol waren.

### Auth Errors

**Error: "Invalid login credentials"**
→ User is niet bevestigd. Ga naar Auth > Users en klik "Confirm Email" per user.

**Error: "User not found in profiles"**
→ Profile is niet toegevoegd. Run de INSERT queries opnieuw met correcte UUIDs.

### Connection Errors

**Error: "Supabase URL not found"**
→ Check of `.env.local` bestaat en correct is.

**CORS errors**
→ Supabase URL in `.env.local` moet exact overeenkomen met je project URL.

## Volgende Stappen

Na succesvolle setup kun je beginnen met:

1. ✅ Inloggen met test accounts
2. ✅ Platen toevoegen (als werkvoorbereider/admin)
3. ✅ Claims maken op platen
4. ✅ Werkplaats interface testen (als werkplaats user)
5. ✅ Admin functionaliteit (als admin)

## Development Workflow

```bash
# Development server met hot reload
npm run dev

# Type checking
npm run build

# Preview production build
npm run preview
```

## Database Migraties

Als je de database schema wilt updaten:

1. Maak wijzigingen in `supabase-setup.sql`
2. Test eerst lokaal met een test project
3. Run de migration in productie Supabase
4. Update TypeScript types in `src/types/database.ts` indien nodig

## Support

Voor vragen over:
- **Supabase**: https://supabase.com/docs
- **React**: https://react.dev
- **Tailwind CSS**: https://tailwindcss.com/docs
- **React Hook Form**: https://react-hook-form.com
