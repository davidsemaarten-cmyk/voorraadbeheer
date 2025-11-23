import { useState } from 'react'
import Layout from '@/components/Layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { usePlates, useConsumePlate } from '@/hooks/usePlates'
import { useClaims } from '@/hooks/useClaims'
import { useAuth } from '@/hooks/useAuth'
import { formatNumber } from '@/lib/utils'
import { Search, Package, CheckCircle2, QrCode } from 'lucide-react'
import { PlateWithRelations } from '@/types/database'

export default function Werkplaats() {
  const { user } = useAuth()
  const { data: plates, isLoading } = usePlates()
  const consumePlateMutation = useConsumePlate()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPlate, setSelectedPlate] = useState<PlateWithRelations | null>(null)

  // Get claims for selected plate
  const { data: plateClaims } = useClaims(selectedPlate?.id)

  const filteredPlates = plates?.filter(plate => {
    const query = searchQuery.toLowerCase()
    return (
      plate.plate_number.toLowerCase().includes(query) ||
      plate.material_prefix.toLowerCase().includes(query) ||
      plate.quality.toLowerCase().includes(query) ||
      plate.location?.toLowerCase().includes(query)
    )
  })

  function handleConsumePlate(plateId: string, plateNumber: string) {
    if (!user) return

    if (confirm(`Weet je zeker dat je plaat ${plateNumber} wilt verbruiken?\n\nDeze actie kan niet ongedaan worden gemaakt.`)) {
      consumePlateMutation.mutate(
        { plateId, userId: user.id },
        {
          onSuccess: () => {
            setSelectedPlate(null)
            setSearchQuery('')
          }
        }
      )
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
      <div className="space-y-6 pb-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Werkplaats</h2>
          <p className="text-muted-foreground mt-2">
            Zoek en verbruik platen
          </p>
        </div>

        {/* Search Section - Large touch-friendly */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              Zoek Plaat
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Scan of typ plaatnummer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 h-14 text-lg"
                autoFocus
              />
            </div>

            <Button
              size="lg"
              variant="outline"
              className="w-full h-14 text-lg"
              onClick={() => alert('QR scanner wordt later geïmplementeerd')}
            >
              <QrCode className="h-6 w-6 mr-2" />
              Scan QR Code
            </Button>
          </CardContent>
        </Card>

        {/* Search Results - Large cards */}
        {searchQuery && (
          <div className="space-y-4">
            <h3 className="text-xl font-semibold">
              {filteredPlates?.length || 0} {filteredPlates?.length === 1 ? 'resultaat' : 'resultaten'}
            </h3>

            {filteredPlates && filteredPlates.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Package className="h-16 w-16 text-muted-foreground mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Geen platen gevonden</h3>
                  <p className="text-muted-foreground">
                    Probeer een andere zoekopdracht
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredPlates?.map((plate) => (
                  <Card
                    key={plate.id}
                    className={`cursor-pointer transition-all ${
                      selectedPlate?.id === plate.id
                        ? 'ring-2 ring-primary shadow-lg'
                        : 'hover:shadow-md'
                    }`}
                    onClick={() => setSelectedPlate(plate)}
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-2xl">{plate.plate_number}</CardTitle>
                          <CardDescription className="text-lg mt-1">
                            {plate.quality}
                          </CardDescription>
                        </div>
                        {plate.claim_count! > 0 && (
                          <Badge variant="secondary" className="text-base px-3 py-1">
                            {plate.claim_count} {plate.claim_count === 1 ? 'claim' : 'claims'}
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-4 text-base">
                        <div>
                          <p className="text-muted-foreground">Afmetingen</p>
                          <p className="font-semibold text-lg">
                            {formatNumber(plate.width, 0)} × {formatNumber(plate.length, 0)} mm
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Dikte</p>
                          <p className="font-semibold text-lg">{formatNumber(plate.thickness)} mm</p>
                        </div>
                        {plate.weight && (
                          <div>
                            <p className="text-muted-foreground">Gewicht</p>
                            <p className="font-semibold text-lg">{formatNumber(plate.weight)} kg</p>
                          </div>
                        )}
                        {plate.location && (
                          <div>
                            <p className="text-muted-foreground">Locatie</p>
                            <p className="font-semibold text-lg">{plate.location}</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Selected Plate Actions */}
        {selectedPlate && (
          <Card className="border-2 border-primary">
            <CardHeader>
              <CardTitle className="text-xl">Geselecteerde Plaat</CardTitle>
              <CardDescription className="text-base">
                {selectedPlate.plate_number} - {selectedPlate.quality}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Claims Info */}
              {plateClaims && plateClaims.length > 0 && (
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <h4 className="font-semibold text-blue-900 mb-2">Claims op deze plaat:</h4>
                  <div className="space-y-2">
                    {plateClaims.map((claim) => {
                      const areaM2 = (claim.area_needed / 1000000).toFixed(2)
                      const plateArea = selectedPlate.width * selectedPlate.length
                      const percentage = ((claim.area_needed / plateArea) * 100).toFixed(1)

                      return (
                        <div key={claim.id} className="flex items-center justify-between text-sm">
                          <span className="font-medium text-blue-800">
                            {claim.project_number}
                          </span>
                          <div className="flex gap-2">
                            <Badge variant="secondary">{areaM2} m²</Badge>
                            <Badge variant="outline">{percentage}%</Badge>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Consume Button */}
              <Button
                size="lg"
                className="w-full h-16 text-xl"
                onClick={() => handleConsumePlate(selectedPlate.id, selectedPlate.plate_number)}
                disabled={consumePlateMutation.isPending}
              >
                <CheckCircle2 className="h-6 w-6 mr-2" />
                {consumePlateMutation.isPending ? 'Bezig...' : 'Plaat Verbruiken'}
              </Button>

              <Button
                size="lg"
                variant="outline"
                className="w-full h-14 text-lg"
                onClick={() => setSelectedPlate(null)}
              >
                Annuleren
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  )
}
