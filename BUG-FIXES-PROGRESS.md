# PlateStock v1.1 - Bug Fixes Progress

## Task 1: Fix Material Dropdown Display ✅ COMPLETED

### Problem
Material dropdowns showed technical codes (S235ZW) instead of full names (S235 zwart).

### Solution Implemented

#### Database Changes
- Created [complete-database-migration.sql](complete-database-migration.sql)
- Added `naam` column (full UI display name)
- Added `plaatcode` column (used for plate numbering)
- Migrated existing data from `qualities` JSONB array
- Removed `qualities` column after migration
- Added unique constraint on `plaatcode`

#### TypeScript Updates
- Updated `Material` interface in [src/types/database.ts](src/types/database.ts:12-19)
  ```typescript
  export interface Material {
    id: string
    prefix: string // Deprecated - gebruik plaatcode
    plaatcode: string // Gebruikt voor plaatnummering (bijv. "S235ZW")
    naam: string // Weergavenaam voor UI (bijv. "S235 zwart")
    created_at: string
    updated_at: string
  }
  ```

#### Component Updates
1. **AddPlateModal.tsx** - Updated to:
   - Show material names in dropdown (not codes)
   - Display plaatcode below as hint
   - Use single material select (removed quality dropdown)
   - Pass `plaatcode` to backend for plate numbering
   - Pass `naam` to quality field

2. **AddMultiplePlatesModal.tsx** - Updated to:
   - Show material names in dropdown
   - Display plaatcode hint
   - Updated confirmation step to show both naam and plaatcode
   - Removed quality selection step

3. **Admin.tsx** - Updated to:
   - Display material `naam` as title
   - Show `plaatcode` as metadata
   - Updated edit form labels: "Plaatcode" and "Naam"
   - Updated submit handler to save both fields
   - Material creation now uses new schema

### Migration Required
Run [complete-database-migration.sql](complete-database-migration.sql) in Supabase SQL Editor

---

## Task 2: Bulk Claim Functionality + M² Input ⚠️ IN PROGRESS

### Problem
- Bulk claim button always disabled
- No checkbox selection in Claims page
- Missing M² input for partial claims

### Solution Plan

#### Database Changes (DONE)
- ✅ Added `m2_geclaimd` column to claims table in migration script
- ✅ Created `bulk_release_claims()` database function
- ✅ Backend hook `useBulkReleaseClaims()` already exists

#### Frontend Implementation (IN PROGRESS)
1. **Claims.tsx** needs:
   - [ ] Add checkbox column for plate selection
   - [ ] Track selected plates in state
   - [ ] Add "Bulk Vrijgeven" button (enabled when plates selected)
   - [ ] Implement bulk release logic using existing hook

2. **Create ClaimPlateModal.tsx**:
   - [ ] Modal for claiming plates
   - [ ] Show plate details (material, dimensions)
   - [ ] Input for project naam
   - [ ] Input for project fase
   - [ ] Input for M² (optional, for partial claims)
   - [ ] Calculate total M² from plate dimensions
   - [ ] Validation: m2_geclaimd <= total plate M²
   - [ ] Submit claim with all fields

3. **Update useClaims.tsx**:
   - [ ] Update claim creation to include `m2_geclaimd`
   - [ ] Update claim creation to use `project_naam` + `project_fase` instead of `project_number`

---

## Task 3: Workshop Inventory Improvements ⏳ TODO

### Problem
- Inventory empty until search performed
- No filter dropdowns for Material/Thickness/Format

### Solution Plan
1. **Werkplaats.tsx** update:
   - [ ] Show all plates immediately on load
   - [ ] Add filter row above table
   - [ ] Material dropdown filter
   - [ ] Thickness dropdown filter
   - [ ] Format dropdown filter
   - [ ] Sort by material frequency first, then claimed status
   - [ ] Optimize layout for tablet

---

## Task 4: Workshop Detail Modal + "To Laser" Function ⏳ TODO

### Problem
- Actions expand below card (messy on small screens)
- No "To Laser" function for workflow

### Solution Plan

#### Database Changes Needed
1. Add `status` column to plates table:
   ```sql
   ALTER TABLE plates ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'beschikbaar';
   -- Values: 'beschikbaar', 'geclaimd', 'bij_laser', 'verbruikt'
   ```

2. Add `laser_sinds` timestamp:
   ```sql
   ALTER TABLE plates ADD COLUMN IF NOT EXISTS laser_sinds TIMESTAMPTZ;
   ```

#### Frontend Implementation
1. **Create WorkshopDetailModal.tsx**:
   - [ ] Modal overlay (not expanding card)
   - [ ] Show all plate details
   - [ ] Large buttons (min 80×80px) for tablet
   - [ ] "NAAR LASER" button (beschikbaar/geclaimd → bij_laser)
   - [ ] "RESTANT" button (bij_laser → beschikbaar)
   - [ ] "VERBRUIKT" button (bij_laser → verbruikt/consumed)
   - [ ] Warning badge if plate >24h at laser

2. **Update Werkplaats.tsx**:
   - [ ] Replace expanding actions with modal trigger
   - [ ] Pass plate data to modal

---

## Task 5: Storage Locations Reset + Management ⏳ TODO

### Problem
- No centralized location management
- Inconsistent location inputs (free text vs dropdown)
- Need to reset to exactly 16 standard locations

### Solution Plan

#### Database Changes
1. Create `locaties` table:
   ```sql
   CREATE TABLE IF NOT EXISTS locaties (
     id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
     naam TEXT NOT NULL UNIQUE,
     actief BOOLEAN DEFAULT TRUE,
     volgorde INTEGER,
     created_at TIMESTAMPTZ DEFAULT NOW()
   );
   ```

2. Insert default locations:
   ```sql
   INSERT INTO locaties (naam, volgorde) VALUES
     ('Lade 1', 1), ('Lade 2', 2), ('Lade 3', 3), ('Lade 4', 4),
     ('Lade 5', 5), ('Lade 6', 6), ('Lade 7', 7), ('Lade 8', 8),
     ('Rek A1', 9), ('Rek A2', 10), ('Rek A3', 11),
     ('Rek B1', 12), ('Rek B2', 13), ('Rek B3', 14),
     ('Losse voorraad', 15), ('Extern magazijn', 16),
     ('Bij Laser', 17);
   ```

3. Migrate existing plates:
   ```sql
   -- Map old locations to new standardized ones
   -- This needs manual review of existing data
   ```

#### Frontend Implementation
1. **Create useLocaties.ts hook**:
   - [ ] Fetch all active locations
   - [ ] CRUD operations (admin only)

2. **Update all location inputs**:
   - [ ] AddPlateModal.tsx: Replace Input with Select dropdown
   - [ ] AddMultiplePlatesModal.tsx: Use locations from database
   - [ ] Any other components with location input

3. **Create Admin Locations Management**:
   - [ ] Add "/admin/locaties" route
   - [ ] List all locations with order
   - [ ] Add/Edit/Delete locations
   - [ ] Reorder locations (drag & drop optional)
   - [ ] Deactivate instead of delete (if plates exist)

---

## Migration Checklist

### Before Running Migration
- [ ] Backup current database
- [ ] Review all existing materials - confirm each has only 1 quality
- [ ] Note any materials with multiple qualities for manual migration

### Running Migration
- [ ] Run [complete-database-migration.sql](complete-database-migration.sql) in Supabase
- [ ] Check migration output for warnings
- [ ] Verify materials table structure
- [ ] Verify claims table structure
- [ ] Test database functions work

### After Migration
- [ ] Test material dropdown shows full names
- [ ] Test adding single plate
- [ ] Test adding multiple plates
- [ ] Test admin material management
- [ ] Test plate numbering still works correctly

---

## Files Modified

### Database
- [complete-database-migration.sql](complete-database-migration.sql) - ✅ Created
- [fix-materials-separate-prefixes.sql](fix-materials-separate-prefixes.sql) - Superseded by complete migration
- [fix-materials-naam-plaatcode.sql](fix-materials-naam-plaatcode.sql) - Superseded by complete migration

### Types
- [src/types/database.ts](src/types/database.ts) - ✅ Updated Material and Claim interfaces

### Components
- [src/components/AddPlateModal.tsx](src/components/AddPlateModal.tsx) - ✅ Updated for new schema
- [src/components/AddMultiplePlatesModal.tsx](src/components/AddMultiplePlatesModal.tsx) - ✅ Updated for new schema
- [src/pages/Admin.tsx](src/pages/Admin.tsx) - ✅ Updated material management
- [src/pages/Claims.tsx](src/pages/Claims.tsx) - ⚠️ Needs checkbox implementation

### To Be Created
- [ ] src/components/ClaimPlateModal.tsx
- [ ] src/components/WorkshopDetailModal.tsx
- [ ] src/hooks/useLocaties.ts
- [ ] src/pages/admin/Locaties.tsx

---

## Next Steps

1. **IMMEDIATE**: Run database migration
2. **Test**: Verify Task 1 works correctly
3. **Continue**: Implement Task 2 (Claims checkbox + modal)
4. **Then**: Tasks 3, 4, 5 in order
