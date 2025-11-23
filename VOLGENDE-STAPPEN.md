# Volgende Stappen - MC Kersten Voorraadbeheer

## ✅ Wat is AF

Je hebt nu een **werkende basis applicatie** met:

1. ✅ **Complete project setup** - Vite + React + TypeScript + Tailwind
2. ✅ **Supabase database** - Schema klaar in `supabase-setup.sql`
3. ✅ **Authenticatie systeem** - Login, logout, session management
4. ✅ **Rolgebaseerde toegang** - 3 rollen met protected routes
5. ✅ **Voorraad pagina** - Platen tonen en toevoegen
6. ✅ **Auto plate numbering** - S235-001, ALU-042, etc.
7. ✅ **Development server** - Draait op http://localhost:5173

## 🎯 Eerste Actie: Database Setup

**DIT MOET JE NU DOEN:**

1. **Ga naar Supabase Dashboard**
   - URL: https://supabase.com/dashboard
   - Login met je account
   - Open project: bxkwotsamkbtjbkntojj

2. **Voer SQL script uit**
   - Ga naar **SQL Editor**
   - Klik **New Query**
   - Kopieer ALLES uit `supabase-setup.sql`
   - Plak in de editor
   - Klik **Run** (of Ctrl+Enter)
   - Wacht tot alle queries succesvol zijn (groen vinkje)

3. **Maak test users aan**
   - Ga naar **Authentication** > **Users**
   - Klik **Add user** > **Create new user**
   - Maak deze 3 accounts:

**Account 1 - Admin:**
```
Email: admin@mckersten.nl
Password: Admin123!
☑️ Auto Confirm User (aanvinken!)
```

**Account 2 - Werkvoorbereider:**
```
Email: maarten@mckersten.nl
Password: Werk123!
☑️ Auto Confirm User (aanvinken!)
```

**Account 3 - Werkplaats:**
```
Email: werkplaats@mckersten.nl
Password: Werk123!
☑️ Auto Confirm User (aanvinken!)
```

4. **Voeg profiles toe**
   - Ga terug naar **SQL Editor**
   - Klik **New Query**
   - Kopieer deze query:

```sql
-- Eerst de user IDs ophalen
SELECT id, email FROM auth.users;
```

   - Run de query en kopieer de 3 UUIDs
   - Nu deze query uitvoeren (vervang UUIDs!):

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

5. **Verificatie**

Run deze query om te checken of alles werkt:

```sql
-- Check profiles
SELECT p.email, p.full_name, p.role
FROM profiles p
ORDER BY p.role;

-- Check materials
SELECT * FROM materials;

-- Test plate number generator
SELECT generate_plate_number('S235');
SELECT generate_plate_number('ALU');
```

Je zou moeten zien:
- 3 profiles (admin, maarten, werkplaats)
- 3 materials (S235, ALU, RVS)
- Plaatnummers: "S235-001", "ALU-001"

## 🚀 Applicatie Testen

**De development server draait al!**

1. Open browser: **http://localhost:5173**

2. **Login met admin account:**
   - Email: `admin@mckersten.nl`
   - Wachtwoord: `Admin123!`

3. **Test het systeem:**
   - ✅ Je zou het Dashboard moeten zien
   - ✅ Klik op "Voorraad" in het menu
   - ✅ Klik op "Nieuwe Plaat"
   - ✅ Vul het formulier in:
     - Materiaal: S235
     - Kwaliteit: S235 zwart
     - Dikte: 10
     - Breedte: 1000
     - Lengte: 2000
     - Locatie: Rek A1
   - ✅ Klik "Plaat Toevoegen"
   - ✅ Je zou een toast moeten zien: "Plaat S235-001 toegevoegd!"
   - ✅ De plaat verschijnt in de lijst

4. **Test andere accounts:**
   - Logout (rechtsboven)
   - Login met `maarten@mckersten.nl` / `Werk123!`
   - Check dat Voorraad ook werkt
   - Login met `werkplaats@mckersten.nl` / `Werk123!`
   - Check dat "Voorraad" NIET in menu staat (correct!)

## 📋 Volgende Features Bouwen

### Feature 1: Claims Systeem (Hoogste prioriteit)

**Wat moet er gebeuren:**
- Claims toevoegen aan platen
- Meerdere claims per plaat mogelijk
- Claims tonen in plaat details
- Claims verwijderen

**Benodigde bestanden:**

1. **src/hooks/useClaims.ts** - Data fetching
```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export function useClaims(plateId?: string) {
  return useQuery({
    queryKey: ['claims', plateId],
    queryFn: async () => {
      let query = supabase
        .from('claims')
        .select(`
          *,
          plate:plates(*),
          claimed_by_profile:profiles!claimed_by(full_name, email)
        `)
        .order('claimed_at', { ascending: false })

      if (plateId) {
        query = query.eq('plate_id', plateId)
      }

      const { data, error } = await query
      if (error) throw error
      return data
    },
  })
}

export function useAddClaim() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (claim: {
      plate_id: string
      project_number: string
      area_needed: number
      notes?: string
      claimed_by: string
    }) => {
      const { data, error } = await supabase
        .from('claims')
        .insert(claim)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['claims'] })
      queryClient.invalidateQueries({ queryKey: ['plates'] })
      // Toast success
    },
  })
}

export function useDeleteClaim() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (claimId: string) => {
      const { error } = await supabase
        .from('claims')
        .delete()
        .eq('id', claimId)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['claims'] })
      queryClient.invalidateQueries({ queryKey: ['plates'] })
      // Toast success
    },
  })
}
```

2. **src/components/PlateDetailsModal.tsx** - Plaat details met claims

Componenten nodig:
- Modal die opent bij klik op plaat card
- Toon alle plaat informatie
- Lijst van claims
- Knop om nieuwe claim toe te voegen
- Verwijder knop per claim (alleen eigen claims of admin)

3. **src/pages/Claims.tsx** - Claims overzicht pagina

- Tabs voor "Mijn Claims" en "Alle Claims"
- Tabel met: Plaatnummer, Project, Oppervlakte, Datum
- Filter opties
- Delete functionaliteit

**Routering toevoegen in App.tsx:**
```typescript
<Route
  path="/claims"
  element={
    <ProtectedRoute>
      <Claims />
    </ProtectedRoute>
  }
/>
```

### Feature 2: Werkplaats Interface

**Wat moet er gebeuren:**
- Tablet-geoptimaliseerde interface
- Grote knoppen (h-14)
- Platen zoeken en tonen in cards
- Plaat verbruiken met bevestiging
- QR code scanner voorbereid

**Belangrijke design:**
```typescript
// Grote knoppen voor tablet
<Button size="tablet" className="w-full">
  <Package className="h-6 w-6 mr-3" />
  Plaat Zoeken
</Button>

// Cards in plaats van tabel
<Card className="touch-manipulation">
  <CardHeader>
    <CardTitle className="text-2xl">{plate.plate_number}</CardTitle>
  </CardHeader>
  <CardContent>
    <Button
      size="tablet"
      variant="destructive"
      onClick={() => handleConsume(plate.id)}
      className="w-full mt-4"
    >
      Verbruiken
    </Button>
  </CardContent>
</Card>
```

**Consume functie gebruiken:**
```typescript
const consumeMutation = useConsumePlate()

function handleConsume(plateId: string) {
  if (!user) return

  if (confirm('Weet je zeker dat deze plaat verbruikt is?')) {
    consumeMutation.mutate({ plateId, userId: user.id })
  }
}
```

### Feature 3: Admin - Gebruikersbeheer

**Wat moet er gebeuren:**
- Lijst van alle gebruikers tonen
- Nieuwe gebruikers toevoegen
- Gebruikers bewerken (naam, rol)
- Gebruikers verwijderen

**Belangrijk:** Voor het aanmaken van nieuwe users heb je de Supabase Service Role Key nodig.

**Voeg toe aan .env.local:**
```
VITE_SUPABASE_SERVICE_ROLE_KEY=jouw_service_role_key
```

> **Let op:** Service role key is gevaarlijk! Gebruik alleen server-side of met extreme voorzichtigheid.

**Betere aanpak:** Maak een Supabase Edge Function:

```sql
-- In Supabase SQL Editor
CREATE OR REPLACE FUNCTION create_user_profile(
  user_email TEXT,
  user_name TEXT,
  user_role TEXT,
  user_password TEXT
)
RETURNS JSON
SECURITY DEFINER
AS $$
-- Implementatie hier
$$ LANGUAGE plpgsql;
```

### Feature 4: Statistieken Dashboard

**Wat moet er gebeuren:**
- Totaal aantal platen (actief)
- Totaal gewicht
- Aantal claims
- Grafieken met Recharts:
  - Platen per materiaaltype (bar chart)
  - Verbruik per maand (line chart)
  - Platen per locatie (pie chart)

**Database queries:**
```typescript
// Totaal aantal actieve platen
const { count } = await supabase
  .from('plates')
  .select('*', { count: 'exact', head: true })
  .eq('is_consumed', false)

// Platen per materiaal
const { data } = await supabase
  .from('plates')
  .select('material_prefix')
  .eq('is_consumed', false)

// Group in client-side code
const grouped = data.reduce((acc, plate) => {
  acc[plate.material_prefix] = (acc[plate.material_prefix] || 0) + 1
  return acc
}, {})
```

## 🎨 UI Component Library Uitbreiden

Je hebt al:
- ✅ Button
- ✅ Input
- ✅ Card
- ✅ Label
- ✅ Dialog
- ✅ Select
- ✅ Textarea
- ✅ Badge

**Nog toe te voegen:**

1. **Table component** - Voor claims/users overzicht
2. **Tabs component** - Voor "Mijn Claims" vs "Alle Claims"
3. **Alert component** - Voor waarschuwingen
4. **Dropdown Menu** - Voor acties per rij

**Voorbeelden vind je op:** https://ui.shadcn.com

## 📱 Tablet Testing

Voor de werkplaats interface:

1. Open de network URL op je tablet: `http://192.168.1.108:5173`
2. Test touch interactions
3. Check knop groottes (minstens 44x44px)
4. Test in landscape en portrait mode

## 🔧 Development Tips

### Hot Reload

Als je code wijzigt, refresh de browser automatisch dankzij Vite HMR.

### TypeScript Errors

Check errors met:
```bash
npx tsc --noEmit
```

### Database Changes

Als je database schema wijzigt:
1. Update `supabase-setup.sql`
2. Run de gewijzigde queries in Supabase
3. Update TypeScript types in `src/types/database.ts`

### Component Reusability

Houd componenten klein en focused:
- ✅ Goede: `<AddPlateModal />`
- ❌ Slecht: Een mega component die alles doet

## 📚 Referenties During Development

- **Supabase Client API**: https://supabase.com/docs/reference/javascript/
- **React Query**: https://tanstack.com/query/latest/docs/react
- **React Hook Form**: https://react-hook-form.com/get-started
- **Zod Validation**: https://zod.dev

## 🎯 Success Criteria per Feature

### Claims Systeem
- [ ] Kan claim toevoegen met project nummer en oppervlakte
- [ ] Meerdere claims op 1 plaat mogelijk
- [ ] Claims zichtbaar in plaat details
- [ ] Kan eigen claims verwijderen
- [ ] Admin kan alle claims verwijderen
- [ ] Toast notificaties bij acties

### Werkplaats Interface
- [ ] Interface werkt goed op tablet
- [ ] Grote knoppen makkelijk te tikken
- [ ] Kan platen zoeken
- [ ] Kan plaat verbruiken met bevestiging
- [ ] Verbruikte plaat verdwijnt uit lijst

### Admin Features
- [ ] Kan gebruikers bekijken
- [ ] Kan nieuwe gebruikers toevoegen
- [ ] Kan gebruikers bewerken
- [ ] Kan gebruikers verwijderen (niet jezelf!)
- [ ] Kan materialen/kwaliteiten bewerken

## 🚀 Production Deployment Checklist

Voordat je naar productie gaat:

- [ ] Alle features getest met alle rollen
- [ ] Geen console errors
- [ ] TypeScript errors opgelost (`npm run build`)
- [ ] Environment variables goed gezet in hosting
- [ ] HTTPS enabled
- [ ] Database RLS policies gecontroleerd
- [ ] Test accounts werken
- [ ] Mobile/tablet responsive getest
- [ ] Documentatie up-to-date

---

## ❓ Hulp Nodig?

1. **Check de code** - Veel comments en voorbeelden
2. **Check de docs** - README.md en SETUP.md
3. **Check Supabase dashboard** - SQL Editor kan queries testen
4. **Browser DevTools** - Network tab en Console voor errors

**Je hebt een solide basis!** Bouw feature-voor-feature en test goed. Veel succes! 🎉
