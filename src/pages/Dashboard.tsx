import Layout from '@/components/Layout'
import { useAuth } from '@/hooks/useAuth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Package, AlertCircle, CheckCircle } from 'lucide-react'

export default function Dashboard() {
  const { profile } = useAuth()

  const getWelcomeMessage = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Goedemorgen'
    if (hour < 18) return 'Goedemiddag'
    return 'Goedenavond'
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">
            {getWelcomeMessage()}, {profile?.full_name}
          </h2>
          <p className="text-muted-foreground mt-2">
            Welkom bij het MC Kersten voorraadbeheer systeem
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Actieve Platen
              </CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">-</div>
              <p className="text-xs text-muted-foreground">
                Beschikbaar in voorraad
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Actieve Claims
              </CardTitle>
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">-</div>
              <p className="text-xs text-muted-foreground">
                Op platen geclaimd
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Status
              </CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">Operationeel</div>
              <p className="text-xs text-muted-foreground">
                Systeem werkt normaal
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Snelle Acties</CardTitle>
            <CardDescription>
              Veelgebruikte functies voor jouw rol
            </CardDescription>
          </CardHeader>
          <CardContent>
            {profile?.role === 'admin' || profile?.role === 'werkvoorbereider' ? (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  • Ga naar <span className="font-medium">Voorraad</span> om platen te beheren
                </p>
                <p className="text-sm text-muted-foreground">
                  • Voeg nieuwe platen toe aan het systeem
                </p>
                <p className="text-sm text-muted-foreground">
                  • Bekijk en beheer claims op platen
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  • Ga naar <span className="font-medium">Werkplaats</span> om platen te zoeken
                </p>
                <p className="text-sm text-muted-foreground">
                  • Scan QR codes om platen te vinden
                </p>
                <p className="text-sm text-muted-foreground">
                  • Markeer platen als verbruikt
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-blue-900">Systeem Informatie</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1 text-sm">
              <p className="text-blue-800">
                <span className="font-medium">Versie:</span> 1.0.0
              </p>
              <p className="text-blue-800">
                <span className="font-medium">Database:</span> Supabase (verbonden)
              </p>
              <p className="text-blue-800">
                <span className="font-medium">Rol:</span> <span className="capitalize">{profile?.role}</span>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  )
}
