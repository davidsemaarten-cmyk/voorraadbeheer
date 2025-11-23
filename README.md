# MC Kersten Voorraadbeheer Systeem

Een volledig functioneel voorraadbeheersysteem voor plaatmateriaal (staal, aluminium, RVS) met authenticatie, rolgebaseerde toegang, en realtime databeheer via Supabase.

## 🎉 STATUS: WERKEND ✅

**Development server:** http://localhost:5173
**Database:** Supabase PostgreSQL (verbonden)
**Authenticatie:** 3 test accounts actief
**Versie:** 1.0 - Core Features

---

## 🚀 Quick Start

```bash
npm run dev

# Login met test account:
admin@mckersten.nl / Admin123!
maarten@mckersten.nl / Werk123!
werkplaats@mckersten.nl / Werk123!
```

---

## ✨ Geïmplementeerde Features (v1.0)

### ✅ Werkt Perfect

- **Authenticatie** - Login, logout, session management, 3 rollen
- **Voorraad Beheer** - Platen toevoegen met auto-numbering (S235-001, etc.)
- **Live Zoeken** - Real-time filter op plaatnummer, materiaal, locatie
- **Responsive UI** - Modern design met Tailwind CSS
- **Database** - Supabase met RLS policies
- **Protected Routes** - Rolgebaseerde toegangscontrole

---

## 🎯 Volgende Features (Priority Order)

### 1. Claims Systeem ⏳ VOLGENDE
**Wat:** Meerdere claims per plaat, claims overzicht
**Zie:** [VOLGENDE-STAPPEN.md](VOLGENDE-STAPPEN.md) voor implementatie

### 2. Werkplaats Interface ⏳
**Wat:** Tablet UI, plaat verbruiken, QR code ready

### 3. Admin Features ⏳
**Wat:** Gebruikersbeheer, materiaalbeheer, audit log, statistieken

---

## 📁 Project Structuur

```
src/
├── components/
│   ├── ui/              # Button, Card, Input, Dialog, etc.
│   ├── Layout.tsx       # Main layout + navigation
│   ├── ProtectedRoute.tsx
│   └── AddPlateModal.tsx
├── hooks/
│   ├── useAuth.tsx      # Auth context
│   ├── usePlates.ts     # Voorraad CRUD
│   └── useMaterials.ts
├── pages/
│   ├── Login.tsx
│   ├── Dashboard.tsx
│   └── Voorraad.tsx
├── lib/
│   ├── supabase.ts      # Supabase client
│   └── utils.ts
└── types/
    └── database.ts      # TypeScript types

Config:
├── supabase-setup.sql   # Complete DB schema
├── SETUP.md            # Database setup guide
└── VOLGENDE-STAPPEN.md  # Feature implementation guide
```

---

## 🛠️ Tech Stack

- React 18 + TypeScript
- Vite (dev & build)
- Tailwind CSS
- React Router + React Query
- Supabase (PostgreSQL + Auth)
- Row Level Security (RLS)

---

## 🧪 Test Accounts

| Email | Wachtwoord | Rol | Rechten |
|-------|-----------|-----|---------|
| admin@mckersten.nl | Admin123! | Admin | Alles |
| maarten@mckersten.nl | Werk123! | Werkvoorbereider | Voorraad + Claims |
| werkplaats@mckersten.nl | Werk123! | Werkplaats | Alleen werkplaats |

---

## 💻 Development

```bash
npm run dev      # Start dev server
npm run build    # Build voor productie
npm run preview  # Preview production build
```

---

## 📚 Documentatie

- **[SETUP.md](SETUP.md)** - Database opzetten (eerste keer)
- **[START-HIER.md](START-HIER.md)** - Quick start guide
- **[VOLGENDE-STAPPEN.md](VOLGENDE-STAPPEN.md)** - Feature implementatie guides

---

## 🚀 Production Deployment

```bash
# Netlify
netlify deploy --prod

# Vercel
vercel --prod

# Environment vars:
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

---

## 🐛 Troubleshooting

**Login werkt niet?**
→ Check of profile bestaat in `profiles` tabel

**RLS errors?**
→ Run `supabase-setup.sql` opnieuw

**Build errors?**
→ `npx tsc --noEmit` voor type checking

---

**Gebouwd met React + TypeScript + Supabase**
**Status:** ✅ v1.0 - WERKEND
**Volgende:** Claims Systeem (zie VOLGENDE-STAPPEN.md)
