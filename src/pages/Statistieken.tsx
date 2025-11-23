import Layout from '@/components/Layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useStatistics } from '@/hooks/useStatistics'
import { BarChart3, Package, CheckCircle2, ClipboardList, TrendingUp } from 'lucide-react'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

export default function Statistieken() {
  const { data: stats, isLoading } = useStatistics()

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Statistieken laden...</p>
          </div>
        </div>
      </Layout>
    )
  }

  // Prepare data for charts
  const materialData = Object.entries(stats?.materialCounts || {}).map(([name, value]) => ({
    name,
    value,
  }))

  const activityData = Object.entries(stats?.activityByDay || {})
    .map(([date, data]) => ({
      date: new Date(date).toLocaleDateString('nl-NL', { month: 'short', day: 'numeric' }),
      platen: data.plates,
      claims: data.claims,
    }))
    .slice(-14) // Last 14 days

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Statistieken</h2>
          <p className="text-muted-foreground mt-2">
            Overzicht van voorraad en activiteit
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Actieve Platen</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalPlates}</div>
              <p className="text-xs text-muted-foreground">
                In voorraad beschikbaar
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Verbruikte Platen</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.consumedPlates}</div>
              <p className="text-xs text-muted-foreground">
                Totaal verbruikt
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Totaal Claims</CardTitle>
              <ClipboardList className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalClaims}</div>
              <p className="text-xs text-muted-foreground">
                Actieve projectclaims
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Materiaaltypen</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{materialData.length}</div>
              <p className="text-xs text-muted-foreground">
                Verschillende materialen
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* Material Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>Verdeling per Materiaal</CardTitle>
              <CardDescription>
                Aantal platen per materiaaltype
              </CardDescription>
            </CardHeader>
            <CardContent>
              {materialData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={materialData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {materialData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-muted-foreground py-12">Geen data beschikbaar</p>
              )}
            </CardContent>
          </Card>

          {/* Top Users */}
          <Card>
            <CardHeader>
              <CardTitle>Top Gebruikers</CardTitle>
              <CardDescription>
                Meeste claims per gebruiker
              </CardDescription>
            </CardHeader>
            <CardContent>
              {stats?.topUsers && stats.topUsers.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={stats.topUsers}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#3b82f6" name="Claims" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-muted-foreground py-12">Geen data beschikbaar</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Activity Timeline */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Activiteit (Laatste 14 dagen)
            </CardTitle>
            <CardDescription>
              Nieuwe platen en claims per dag
            </CardDescription>
          </CardHeader>
          <CardContent>
            {activityData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={activityData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="platen"
                    stroke="#3b82f6"
                    name="Nieuwe Platen"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="claims"
                    stroke="#10b981"
                    name="Nieuwe Claims"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-12">Geen data beschikbaar</p>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  )
}
