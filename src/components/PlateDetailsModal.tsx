import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from './ui/dialog'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Textarea } from './ui/textarea'
import { Badge } from './ui/badge'
import { PlateWithRelations } from '@/types/database'
import { useClaims, useAddClaim, useDeleteClaim } from '@/hooks/useClaims'
import { useAuth } from '@/hooks/useAuth'
import { formatNumber, formatDate, formatArea } from '@/lib/utils'
import { Trash2, Plus } from 'lucide-react'

interface PlateDetailsModalProps {
  plate: PlateWithRelations | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function PlateDetailsModal({ plate, open, onOpenChange }: PlateDetailsModalProps) {
  const { user, profile } = useAuth()
  const { data: claims, isLoading: claimsLoading } = useClaims(plate?.id)
  const addClaimMutation = useAddClaim()
  const deleteClaimMutation = useDeleteClaim()

  const [showAddClaim, setShowAddClaim] = useState(false)
  const [projectNumber, setProjectNumber] = useState('')
  const [areaNeeded, setAreaNeeded] = useState('')
  const [claimNotes, setClaimNotes] = useState('')

  if (!plate) return null

  const totalArea = plate.width * plate.length
  const totalClaimedArea = claims?.reduce((sum, claim) => sum + claim.area_needed, 0) || 0

  function handleAddClaim(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return

    // Convert m² to mm²
    const areaInMm2 = parseFloat(areaNeeded) * 1000000

    addClaimMutation.mutate(
      {
        plate_id: plate.id,
        project_number: projectNumber,
        area_needed: areaInMm2,
        notes: claimNotes || undefined,
        claimed_by: user.id,
      },
      {
        onSuccess: () => {
          setProjectNumber('')
          setAreaNeeded('')
          setClaimNotes('')
          setShowAddClaim(false)
        },
      }
    )
  }

  function handleDeleteClaim(claimId: string) {
    if (confirm('Weet je zeker dat je deze claim wilt verwijderen?')) {
      deleteClaimMutation.mutate(claimId)
    }
  }

  const canDeleteClaim = (claimUserId: string) => {
    return profile?.role === 'admin' || claimUserId === user?.id
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogClose onClick={() => onOpenChange(false)} />
        <DialogHeader>
          <DialogTitle className="text-2xl">{plate.plate_number}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Plaat Informatie */}
          <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="text-sm text-gray-600">Materiaal</p>
              <p className="font-medium">{plate.quality}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Afmetingen</p>
              <p className="font-medium">
                {formatNumber(plate.width, 0)} × {formatNumber(plate.length, 0)} × {formatNumber(plate.thickness)} mm
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Totaal Oppervlakte</p>
              <p className="font-medium">{formatArea(totalArea)}</p>
            </div>
            {plate.weight && (
              <div>
                <p className="text-sm text-gray-600">Gewicht</p>
                <p className="font-medium">{formatNumber(plate.weight)} kg</p>
              </div>
            )}
            {plate.location && (
              <div>
                <p className="text-sm text-gray-600">Locatie</p>
                <p className="font-medium">{plate.location}</p>
              </div>
            )}
            <div>
              <p className="text-sm text-gray-600">Toegevoegd op</p>
              <p className="font-medium">{formatDate(plate.created_at)}</p>
            </div>
          </div>

          {plate.notes && (
            <div>
              <p className="text-sm text-gray-600 mb-1">Notities</p>
              <p className="text-sm bg-gray-50 p-3 rounded">{plate.notes}</p>
            </div>
          )}

          {/* Claims Sectie */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">
                Claims ({claims?.length || 0})
              </h3>
              <Button
                size="sm"
                onClick={() => setShowAddClaim(!showAddClaim)}
                variant={showAddClaim ? 'outline' : 'default'}
              >
                <Plus className="h-4 w-4 mr-2" />
                {showAddClaim ? 'Annuleren' : 'Claim Toevoegen'}
              </Button>
            </div>

            {/* Totaal Geclaimd */}
            {claims && claims.length > 0 && (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-blue-900">Totaal Geclaimd:</span>
                  <span className="font-semibold text-blue-900">{formatArea(totalClaimedArea)}</span>
                </div>
                <div className="flex justify-between items-center mt-1">
                  <span className="text-sm text-blue-700">Percentage:</span>
                  <span className="text-sm text-blue-700">
                    {((totalClaimedArea / totalArea) * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            )}

            {/* Add Claim Form */}
            {showAddClaim && (
              <form onSubmit={handleAddClaim} className="mb-4 p-4 border rounded-lg space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="projectNumber">Projectnummer *</Label>
                    <Input
                      id="projectNumber"
                      value={projectNumber}
                      onChange={(e) => setProjectNumber(e.target.value)}
                      placeholder="2025-042"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="areaNeeded">Oppervlakte (m²) *</Label>
                    <Input
                      id="areaNeeded"
                      type="number"
                      step="0.01"
                      min="0"
                      value={areaNeeded}
                      onChange={(e) => setAreaNeeded(e.target.value)}
                      placeholder="0.50"
                      required
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="claimNotes">Notities</Label>
                  <Textarea
                    id="claimNotes"
                    value={claimNotes}
                    onChange={(e) => setClaimNotes(e.target.value)}
                    placeholder="Extra informatie over deze claim"
                    rows={2}
                  />
                </div>
                <Button type="submit" disabled={addClaimMutation.isPending}>
                  {addClaimMutation.isPending ? 'Toevoegen...' : 'Claim Toevoegen'}
                </Button>
              </form>
            )}

            {/* Claims Lijst */}
            {claimsLoading ? (
              <p className="text-center text-gray-500 py-4">Claims laden...</p>
            ) : claims && claims.length > 0 ? (
              <div className="space-y-3">
                {claims.map((claim) => {
                  const claimPercentage = ((claim.area_needed / totalArea) * 100).toFixed(1)
                  const claimAreaM2 = (claim.area_needed / 1000000).toFixed(2)

                  return (
                    <div
                      key={claim.id}
                      className="p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold text-blue-600">
                              {claim.project_number}
                            </span>
                            <Badge variant="secondary">{claimAreaM2} m²</Badge>
                            <Badge variant="outline">{claimPercentage}%</Badge>
                          </div>
                          <p className="text-sm text-gray-600">
                            Geclaimd door {claim.claimed_by_profile?.full_name} op{' '}
                            {formatDate(claim.claimed_at)}
                          </p>
                          {claim.notes && (
                            <p className="text-sm text-gray-500 mt-2">{claim.notes}</p>
                          )}
                        </div>
                        {canDeleteClaim(claim.claimed_by) && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteClaim(claim.id)}
                            disabled={deleteClaimMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-center text-gray-500 py-8">
                Nog geen claims op deze plaat
              </p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
