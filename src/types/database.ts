export type UserRole = 'admin' | 'werkvoorbereider' | 'werkplaats'

export interface Profile {
  id: string
  email: string
  full_name: string
  role: UserRole
  created_at: string
  updated_at: string
}

export interface Material {
  id: string
  prefix: string // Deprecated - gebruik plaatcode
  plaatcode: string // Gebruikt voor plaatnummering (bijv. "S235ZW")
  naam: string // Weergavenaam voor UI (bijv. "S235 zwart")
  created_at: string
  updated_at: string
}

export interface Plate {
  id: string
  plate_number: string
  material_prefix: string
  quality: string
  thickness: number
  width: number
  length: number
  weight?: number
  location?: string
  notes?: string
  barcode?: string
  is_consumed: boolean
  consumed_at?: string
  consumed_by?: string
  created_at: string
  created_by: string
  updated_at: string
}

export interface Claim {
  id: string
  plate_id: string
  project_number: string // Deprecated - use project_naam and project_fase
  project_naam: string
  project_fase: string
  actief: boolean
  area_needed: number
  m2_geclaimd?: number // Specifieke m² die geclaimd is (voor partiele claims)
  claimed_by: string
  claimed_at: string
  notes?: string
}

export interface AuditLog {
  id: string
  user_id: string
  action: string
  entity_type: string
  entity_id?: string
  details?: Record<string, any>
  created_at: string
}

// With relations
export interface PlateWithRelations extends Plate {
  created_by_profile?: Profile
  consumed_by_profile?: Profile
  claims?: ClaimWithProfile[]
  claim_count?: number
}

export interface ClaimWithProfile extends Claim {
  claimed_by_profile?: Profile
}

export interface ClaimWithPlate extends Claim {
  plate?: Plate
  claimed_by_profile?: Profile
}

export interface AuditLogWithUser extends AuditLog {
  user?: Profile
}

// v1.1 Types
export interface PlateGroup {
  // Common properties
  material_prefix: string
  quality: string
  thickness: number
  width: number
  length: number
  location?: string
  // Group info
  plates: Plate[]
  count: number
  firstNumber: string
  lastNumber: string
}

export interface LocationDistribution {
  location: string
  count: number
}

export interface ProjectSuggestion {
  project_naam: string
  aantal_claims: number
  heeft_actieve: boolean
}

export interface FaseSuggestion {
  project_fase: string
  aantal_claims: number
  heeft_actieve: boolean
}

export interface BulkReleaseResult {
  claims_released: number
  plates_freed: number
}
