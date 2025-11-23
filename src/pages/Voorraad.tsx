import { useState, useMemo } from 'react'
import Layout from '@/components/Layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { usePlates } from '@/hooks/usePlates'
import { Plus, Search, Package, Layers } from 'lucide-react'
import { formatNumber } from '@/lib/utils'
import { PlateWithRelations, PlateGroup, Plate } from '@/types/database'
import { groupPlates, isPlateGroup, getDisplayNumber } from '@/lib/plateGrouping'
import AddPlateModal from '@/components/AddPlateModal'
import AddMultiplePlatesModal from '@/components/AddMultiplePlatesModal'
import PlateDetailsModal from '@/components/PlateDetailsModal'
import PlateGroupModal from '@/components/PlateGroupModal'

export default function Voorraad() {
  const { data: plates, isLoading } = usePlates()
  const [searchQuery, setSearchQuery] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [showAddMultipleModal, setShowAddMultipleModal] = useState(false)
  const [selectedPlate, setSelectedPlate] = useState<PlateWithRelations | null>(null)
  const [selectedGroup, setSelectedGroup] = useState<PlateGroup | null>(null)
  const [enableGrouping, setEnableGrouping] = useState(true)

  // Filter plates first
  const filteredPlates = useMemo(() => {
    return plates?.filter(plate => {
      const query = searchQuery.toLowerCase()
      return (
        plate.plate_number.toLowerCase().includes(query) ||
        plate.material_prefix.toLowerCase().includes(query) ||
        plate.quality.toLowerCase().includes(query) ||
        plate.location?.toLowerCase().includes(query)
      )
    })
  }, [plates, searchQuery])

  // Then group if enabled
  const displayItems = useMemo(() => {
    if (!filteredPlates) return []
    if (!enableGrouping) return filteredPlates
    return groupPlates(filteredPlates)
  }, [filteredPlates, enableGrouping])

  const handleItemClick = (item: PlateGroup | Plate) => {
    if (isPlateGroup(item)) {
      setSelectedGroup(item)
    } else {
      setSelectedPlate(item as PlateWithRelations)
    }
  }

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Platen laden...</p>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Voorraad</h2>
            <p className="text-muted-foreground mt-2">
              Beheer plaatvormige materialen
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setShowAddModal(true)} variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              Enkele Plaat
            </Button>
            <Button onClick={() => setShowAddMultipleModal(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Meerdere Platen
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Zoek op plaatnummer, materiaal, locatie..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-2 border px-3 py-2 rounded-md">
            <Checkbox
              id="grouping"
              checked={enableGrouping}
              onCheckedChange={(checked) => setEnableGrouping(checked as boolean)}
            />
            <Label htmlFor="grouping" className="cursor-pointer flex items-center gap-2">
              <Layers className="h-4 w-4" />
              Groepeer identieke platen
            </Label>
          </div>
        </div>

        {displayItems && displayItems.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Geen platen gevonden</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {searchQuery ? 'Probeer een andere zoekopdracht' : 'Voeg de eerste plaat toe om te beginnen'}
              </p>
              {!searchQuery && (
                <Button onClick={() => setShowAddModal(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Plaat Toevoegen
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {displayItems?.map((item, index) => {
              const isGroup = isPlateGroup(item)
              const plate = isGroup ? null : (item as PlateWithRelations)
              const group = isGroup ? (item as PlateGroup) : null

              return (
                <Card
                  key={isGroup ? `group-${index}` : item.id}
                  className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => handleItemClick(item)}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        {isGroup && <Layers className="h-4 w-4 text-primary" />}
                        <div>
                          <CardTitle className="text-lg">
                            {getDisplayNumber(item)}
                          </CardTitle>
                          <CardDescription>
                            {isGroup ? group!.quality : plate!.quality}
                          </CardDescription>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        {isGroup && (
                          <Badge variant="default">
                            {group!.count}× platen
                          </Badge>
                        )}
                        {!isGroup && plate!.claim_count! > 0 && (
                          <Badge variant="secondary">
                            {plate!.claim_count} {plate!.claim_count === 1 ? 'claim' : 'claims'}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Afmetingen:</span>
                        <span className="font-medium">
                          {formatNumber(isGroup ? group!.width : plate!.width, 0)} × {formatNumber(isGroup ? group!.length : plate!.length, 0)} mm
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Dikte:</span>
                        <span className="font-medium">
                          {formatNumber(isGroup ? group!.thickness : plate!.thickness)} mm
                        </span>
                      </div>
                      {!isGroup && plate!.weight && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Gewicht:</span>
                          <span className="font-medium">{formatNumber(plate!.weight)} kg</span>
                        </div>
                      )}
                      {(isGroup ? group!.location : plate!.location) && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Locatie:</span>
                          <span className="font-medium">{isGroup ? group!.location : plate!.location}</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      <AddPlateModal open={showAddModal} onOpenChange={setShowAddModal} />
      <AddMultiplePlatesModal open={showAddMultipleModal} onOpenChange={setShowAddMultipleModal} />
      <PlateDetailsModal
        plate={selectedPlate}
        open={!!selectedPlate}
        onOpenChange={(open) => !open && setSelectedPlate(null)}
      />
      <PlateGroupModal
        group={selectedGroup}
        open={!!selectedGroup}
        onOpenChange={(open) => !open && setSelectedGroup(null)}
        onPlateSelect={(plate) => {
          setSelectedGroup(null)
          setSelectedPlate(plate as PlateWithRelations)
        }}
      />
    </Layout>
  )
}
