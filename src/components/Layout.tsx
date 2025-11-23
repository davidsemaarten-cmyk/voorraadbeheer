import { ReactNode } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Button } from './ui/button'
import { LogOut, Package, Home, Users, BarChart3, Wrench, ClipboardList } from 'lucide-react'

interface LayoutProps {
  children: ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  const isActive = (path: string) => location.pathname === path

  const navItems = [
    { path: '/', label: 'Dashboard', icon: Home, roles: ['admin', 'werkvoorbereider', 'werkplaats'] },
    { path: '/voorraad', label: 'Voorraad', icon: Package, roles: ['admin', 'werkvoorbereider'] },
    { path: '/claims', label: 'Claims', icon: ClipboardList, roles: ['admin', 'werkvoorbereider'] },
    { path: '/werkplaats', label: 'Werkplaats', icon: Wrench, roles: ['admin', 'werkplaats'] },
    { path: '/admin', label: 'Admin', icon: Users, roles: ['admin'] },
    { path: '/statistieken', label: 'Statistieken', icon: BarChart3, roles: ['admin'] },
  ]

  const allowedNavItems = navItems.filter(item =>
    item.roles.includes(profile?.role || '')
  )

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <Package className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-xl font-bold text-gray-900">MC Kersten</h1>
                <p className="text-xs text-gray-500">Voorraadbeheer</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{profile?.full_name}</p>
                <p className="text-xs text-gray-500 capitalize">{profile?.role}</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleSignOut}>
                <LogOut className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Uitloggen</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">
          {/* Sidebar */}
          <aside className="w-64 hidden md:block">
            <nav className="bg-white rounded-lg border border-gray-200 p-4 sticky top-24">
              <ul className="space-y-2">
                {allowedNavItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <li key={item.path}>
                      <Link
                        to={item.path}
                        className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                          isActive(item.path)
                            ? 'bg-primary text-white'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                        {item.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}
