import { useState } from 'react'
import Layout from '@/components/Layout'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useClaims, useDeleteClaim } from '@/hooks/useClaims'
import { useAuth } from '@/hooks/useAuth'
import { formatDate } from '@/lib/utils'
import { Search, Trash2, ClipboardList } from 'lucide-react'

export default function Claims() {
  const { user, profile } = useAuth()
  const { data: allClaims, isLoading } = useClaims()
  const deleteClaimMutation = useDeleteClaim()
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState<'mine' | 'all'>('mine')

  const myClaims = allClaims?.filter(claim => claim.claimed_by === user?.id)
  const displayClaims = activeTab === 'mine' ? myClaims : allClaims

  const filteredClaims = displayClaims?.filter(claim => {
    const query = searchQuery.toLowerCase()
    return (
      claim.project_number.toLowerCase().includes(query) ||
      claim.plate?.plate_number.toLowerCase().includes(query) ||
      claim.claimed_by_profile?.full_name.toLowerCase().includes(query)
    )
  })

  function handleDeleteClaim(claimId: string) {
    if (confirm('Weet je zeker dat je deze claim wilt verwijderen?')) {
      deleteClaimMutation.mutate(claimId)
    }
  }

  const canDeleteClaim = (claimUserId: string) => {
    return profile?.role === 'admin' || claimUserId === user?.id
  }

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Claims laden...</p>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Claims</h2>
          <p className="text-muted-foreground mt-2">
            Overzicht van alle geclaimde platen
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b">
          <button
            onClick={() => setActiveTab('mine')}
            className={`px-4 py-2 font-medium border-b-2 transition-colors ${
              activeTab === 'mine'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Mijn Claims ({myClaims?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 font-medium border-b-2 transition-colors ${
              activeTab === 'all'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Alle Claims ({allClaims?.length || 0})
          </button>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Zoek op project, plaat of gebruiker..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Claims List */}
        {filteredClaims && filteredClaims.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <ClipboardList className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Geen claims gevonden</h3>
              <p className="text-sm text-muted-foreground">
                {searchQuery ? 'Probeer een andere zoekopdracht' : 'Er zijn nog geen claims'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredClaims?.map((claim) => {
              const areaM2 = (claim.area_needed / 1000000).toFixed(2)
              const plateArea = claim.plate ? claim.plate.width * claim.plate.length : 0
              const percentage = plateArea ? ((claim.area_needed / plateArea) * 100).toFixed(1) : '0'

              return (
                <Card key={claim.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold text-blue-600">
                            {claim.project_number}
                          </h3>
                          <Badge variant="secondary">{areaM2} m²</Badge>
                          <Badge variant="outline">{percentage}%</Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-gray-600">Plaat</p>
                            <p className="font-medium">{claim.plate?.plate_number}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Materiaal</p>
                            <p className="font-medium">{claim.plate?.quality}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Geclaimd door</p>
                            <p className="font-medium">{claim.claimed_by_profile?.full_name}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Datum</p>
                            <p className="font-medium">{formatDate(claim.claimed_at)}</p>
                          </div>
                        </div>

                        {claim.notes && (
                          <p className="text-sm text-gray-500 mt-3 bg-gray-50 p-2 rounded">
                            {claim.notes}
                          </p>
                        )}
                      </div>

                      {canDeleteClaim(claim.claimed_by) && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteClaim(claim.id)}
                          disabled={deleteClaimMutation.isPending}
                          className="ml-4"
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </Layout>
  )
}
