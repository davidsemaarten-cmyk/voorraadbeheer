import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Checkbox } from './ui/checkbox'
import { PlateGroup, Plate, PlateWithRelations } from '@/types/database'
import { formatNumber } from '@/lib/utils'
import { Package } from 'lucide-react'
import { useState } from 'react'

interface PlateGroupModalProps {
  group: PlateGroup | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onPlateSelect?: (plate: Plate) => void
}

export default function PlateGroupModal({ group, open, onOpenChange, onPlateSelect }: PlateGroupModalProps) {
  const [selectedPlates, setSelectedPlates] = useState<string[]>([])

  if (!group) return null

  const togglePlate = (plateId: string) => {
    setSelectedPlates(prev =>
      prev.includes(plateId)
        ? prev.filter(id => id !== plateId)
        : [...prev, plateId]
    )
  }

  const selectAll = () => {
    setSelectedPlates(group.plates.map(p => p.id))
  }

  const clearSelection = () => {
    setSelectedPlates([])
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Gegroepeerde Platen ({group.count}×)
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Group summary */}
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Materiaal:</span>
                <span className="font-medium">{group.material_prefix} - {group.quality}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Locatie:</span>
                <span className="font-medium">{group.location || 'Geen locatie'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Dikte:</span>
                <span className="font-medium">{formatNumber(group.thickness)} mm</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Afmetingen:</span>
                <span className="font-medium">{formatNumber(group.width)} × {formatNumber(group.length)} mm</span>
              </div>
            </div>
          </div>

          {/* Selection toolbar */}
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2">
              <Checkbox
                checked={selectedPlates.length === group.plates.length && group.plates.length > 0}
                onCheckedChange={(checked) => checked ? selectAll() : clearSelection()}
              />
              <span className="text-sm font-medium">
                Selecteer alle ({selectedPlates.length} geselecteerd)
              </span>
            </div>
            {selectedPlates.length > 0 && (
              <Button variant="outline" size="sm" onClick={clearSelection}>
                Deselecteren
              </Button>
            )}
          </div>

          {/* Plate list */}
          <div className="space-y-2">
            {group.plates.map((plate) => {
              const plateWithRelations = plate as PlateWithRelations
              const claimCount = plateWithRelations.claim_count || 0

              return (
                <div
                  key={plate.id}
                  className={`flex items-center gap-4 p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer ${
                    selectedPlates.includes(plate.id) ? 'bg-muted border-primary' : ''
                  }`}
                  onClick={() => togglePlate(plate.id)}
                >
                  <Checkbox
                    checked={selectedPlates.includes(plate.id)}
                    onCheckedChange={() => togglePlate(plate.id)}
                    onClick={(e) => e.stopPropagation()}
                  />

                  <div className="flex-1 flex items-center justify-between">
                    <div>
                      <div className="font-medium">{plate.plate_number}</div>
                      {plate.notes && (
                        <div className="text-sm text-muted-foreground">{plate.notes}</div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {claimCount > 0 && (
                        <Badge variant="secondary">
                          {claimCount} claim{claimCount > 1 ? 's' : ''}
                        </Badge>
                      )}
                      {plate.weight && (
                        <span className="text-sm text-muted-foreground">
                          {formatNumber(plate.weight)} kg
                        </span>
                      )}
                      <Badge variant={claimCount > 0 ? 'default' : 'secondary'}>
                        {claimCount > 0 ? 'Geclaimd' : 'Beschikbaar'}
                      </Badge>
                    </div>
                  </div>

                  {onPlateSelect && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation()
                        onPlateSelect(plate)
                      }}
                    >
                      Details
                    </Button>
                  )}
                </div>
              )
            })}
          </div>

          {/* Actions for selected plates */}
          {selectedPlates.length > 0 && (
            <div className="border-t pt-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  {selectedPlates.length} plaat{selectedPlates.length > 1 ? 'en' : ''} geselecteerd
                </span>
                <div className="flex gap-2">
                  {/* Toekomstige acties: bulk claim, bulk delete, etc. */}
                  <Button variant="outline" size="sm" disabled>
                    Bulk Claimen
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
