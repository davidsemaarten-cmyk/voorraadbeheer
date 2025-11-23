# ⚡ START HIER - Accounts Aanmaken (5 minuten)

## Het Probleem

Je ziet "Ongeldige inloggegevens" omdat de test accounts **nog niet bestaan** in Supabase.

## De Oplossing (Volg deze stappen exact)

### STAP 1: Open Supabase Dashboard

1. Ga naar: **https://supabase.com/dashboard/project/bxkwotsamkbtjbkntojj**
2. Login met je Supabase account
3. Je zou je project moeten zien

### STAP 2: Database Schema Instellen

1. Klik in het **linkermenu** op **SQL Editor**
2. Klik op **New Query** (groene knop rechtsboven)
3. Open het bestand `supabase-setup.sql` in deze map
4. **Kopieer ALLES** uit dat bestand (Ctrl+A, Ctrl+C)
5. **Plak** het in de Supabase SQL editor
6. Klik op **Run** (of druk Ctrl+Enter)
7. Wacht tot je een **groen vinkje** ziet (kan 5-10 seconden duren)

✅ **Database schema is nu klaar!**

### STAP 3: Email Confirmatie Uitschakelen

1. Klik in het linkermenu op **Authentication**
2. Klik op **Policies** (of **Settings**)
3. Scroll naar beneden naar **"Auth Providers"** sectie
4. Klik op **Email** provider
5. **Schakel UIT**: "Confirm email"
6. Klik **Save**

✅ **Email confirmatie is nu uit**

### STAP 4: Account 1 Aanmaken (Admin)

1. Klik op **Users** (onder Authentication in linkermenu)
2. Klik **Add User** (groene knop rechtsboven)
3. Selecteer **Create new user**
4. Vul in:
   ```
   Email: admin@mckersten.nl
   Password: Admin123!
   ☑️ Auto Confirm User (aanvinken!)
   ```
5. Klik **Create User**
6. Je ziet nu een lijst met users
7. **KOPIEER** het **UUID** van de admin user (eerste kolom)
   - Het ziet eruit zoals: `123e4567-e89b-12d3-a456-426614174000`
   - Plak het in een notitiebestand

### STAP 5: Account 2 Aanmaken (Werkvoorbereider)

1. Klik weer **Add User**
2. Vul in:
   ```
   Email: maarten@mckersten.nl
   Password: Werk123!
   ☑️ Auto Confirm User
   ```
3. Klik **Create User**
4. **KOPIEER** het UUID van maarten
5. Plak in je notitiebestand

### STAP 6: Account 3 Aanmaken (Werkplaats)

1. Klik weer **Add User**
2. Vul in:
   ```
   Email: werkplaats@mckersten.nl
   Password: Werk123!
   ☑️ Auto Confirm User
   ```
3. Klik **Create User**
4. **KOPIEER** het UUID van werkplaats
5. Plak in je notitiebestand

✅ **Je hebt nu 3 users!**

### STAP 7: Profiles Aanmaken

1. Ga terug naar **SQL Editor** (linkermenu)
2. Klik **New Query**
3. Kopieer deze query en **VERVANG DE UUIDs** met jouw UUIDs:

```sql
-- Admin profile (VERVANG '...' met jouw admin UUID)
INSERT INTO profiles (id, email, full_name, role)
VALUES (
  'PLAK-HIER-ADMIN-UUID',
  'admin@mckersten.nl',
  'Admin Beheerder',
  'admin'
);

-- Werkvoorbereider profile (VERVANG '...' met jouw maarten UUID)
INSERT INTO profiles (id, email, full_name, role)
VALUES (
  'PLAK-HIER-MAARTEN-UUID',
  'maarten@mckersten.nl',
  'Maarten Werkvoorbereider',
  'werkvoorbereider'
);

-- Werkplaats profile (VERVANG '...' met jouw werkplaats UUID)
INSERT INTO profiles (id, email, full_name, role)
VALUES (
  'PLAK-HIER-WERKPLAATS-UUID',
  'werkplaats@mckersten.nl',
  'Werkplaats Medewerker',
  'werkplaats'
);
```

4. **Vervang** de drie `PLAK-HIER-...-UUID` met de echte UUIDs
5. Klik **Run** (Ctrl+Enter)
6. Je zou moeten zien: `Success. No rows returned`

✅ **Profiles zijn aangemaakt!**

### STAP 8: Verificatie

Blijf in SQL Editor en run deze query:

```sql
SELECT p.email, p.full_name, p.role
FROM profiles p
ORDER BY p.role;
```

Je zou moeten zien:

```
email                    | full_name                 | role
------------------------|---------------------------|------------------
admin@mckersten.nl      | Admin Beheerder           | admin
werkplaats@mckersten.nl | Werkplaats Medewerker     | werkplaats
maarten@mckersten.nl    | Maarten Werkvoorbereider  | werkvoorbereider
```

✅ **Alles klaar!**

### STAP 9: Test de Login

1. Ga naar **http://localhost:5173**
2. Login met:
   ```
   Email: admin@mckersten.nl
   Wachtwoord: Admin123!
   ```
3. Je zou nu het **Dashboard** moeten zien! 🎉

## Troubleshooting

### "Invalid login credentials" nog steeds?

Check de browser console (F12 > Console tab) voor details.

Mogelijke oorzaken:
- UUID niet correct gekopieerd (check op spaties)
- Profile niet aangemaakt (run STAP 7 opnieuw)
- Email nog niet confirmed (check STAP 3)

### "User not found in profiles table"

Run deze query om te checken:

```sql
-- Check welke users bestaan
SELECT id, email FROM auth.users;

-- Check welke profiles bestaan
SELECT id, email FROM profiles;
```

Als een user WEL in auth.users staat maar NIET in profiles:
→ Run STAP 7 opnieuw met het juiste UUID

### Wachtwoord vergeten?

Reset via:
1. Authentication > Users
2. Klik op de 3 dots naast de user
3. "Reset password"

### Helemaal opnieuw beginnen?

```sql
-- Verwijder alle profiles
DELETE FROM profiles;

-- Verwijder alle users via Authentication > Users dashboard
-- (klik op elke user > Delete)

-- Begin opnieuw bij STAP 4
```

## Na Succesvolle Login

Test deze dingen:

### Als Admin
1. ✅ Dashboard zien
2. ✅ "Voorraad" in menu
3. ✅ Klik "Voorraad"
4. ✅ Klik "Nieuwe Plaat"
5. ✅ Vul in:
   - Materiaal: S235
   - Kwaliteit: S235 zwart
   - Dikte: 10
   - Breedte: 1000
   - Lengte: 2000
6. ✅ Klik "Plaat Toevoegen"
7. ✅ Zie toast: "Plaat S235-001 toegevoegd!"
8. ✅ Plaat staat in de lijst

### Als Werkplaats
1. Logout (rechtsboven)
2. Login met `werkplaats@mckersten.nl` / `Werk123!`
3. ✅ Dashboard zien
4. ✅ "Voorraad" NIET in menu (correct!)

## Hulp Nodig?

1. Check `QUICK-FIX.md` voor uitgebreidere instructies
2. Check `test-database.sql` voor test queries
3. Check browser console (F12) voor errors
4. Check Supabase logs in dashboard

## Volgende Stappen

Zodra login werkt:

1. Test het systeem (platen toevoegen, etc.)
2. Lees `VOLGENDE-STAPPEN.md` voor volgende features
3. Bouw verder volgens de specificatie

---

**Geschatte tijd: 5-10 minuten**

Veel succes! 🚀
