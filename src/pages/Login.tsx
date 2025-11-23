import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signIn } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { error } = await signIn(email, password)
      if (error) {
        console.error('Login error:', error)

        // Betere foutmeldingen
        if (error.message?.includes('Invalid login credentials')) {
          setError('Ongeldige inloggegevens. Zorg dat de test accounts zijn aangemaakt in Supabase. Zie QUICK-FIX.md')
        } else if (error.message?.includes('Email not confirmed')) {
          setError('Email is nog niet bevestigd. Schakel "Email confirmation" uit in Supabase.')
        } else {
          setError(`Login fout: ${error.message}`)
        }
      } else {
        navigate('/')
      }
    } catch (err) {
      console.error('Unexpected error:', err)
      setError('Er ging iets mis. Check de browser console voor details.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-gray-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-3">
          <div className="text-center">
            <CardTitle className="text-3xl font-bold text-primary">
              MC Kersten
            </CardTitle>
            <CardDescription className="text-base mt-2">
              Voorraadbeheer Systeem
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="voorbeeld@mckersten.nl"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Wachtwoord</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
            {error && (
              <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md">
                {error}
              </div>
            )}
            <Button
              type="submit"
              className="w-full"
              disabled={loading}
            >
              {loading ? 'Bezig met inloggen...' : 'Inloggen'}
            </Button>
          </form>
          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-sm font-semibold text-blue-900 mb-2">Test Accounts (wachtwoord voor alle: Admin123! of Werk123!)</p>
            <div className="space-y-1 text-xs text-blue-800">
              <p>• Admin: admin@mckersten.nl</p>
              <p>• Werkvoorbereider: maarten@mckersten.nl</p>
              <p>• Werkplaats: werkplaats@mckersten.nl</p>
            </div>
            <div className="mt-3 pt-3 border-t border-blue-200">
              <p className="text-xs text-blue-700 font-medium">⚠️ Accounts werken niet?</p>
              <p className="text-xs text-blue-600 mt-1">
                Zie <span className="font-mono bg-blue-100 px-1 rounded">QUICK-FIX.md</span> voor instructies om ze aan te maken in Supabase.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
