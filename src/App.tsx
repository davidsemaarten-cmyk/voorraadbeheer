import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { AuthProvider } from '@/hooks/useAuth'
import ProtectedRoute from '@/components/ProtectedRoute'
import Login from '@/pages/Login'
import Dashboard from '@/pages/Dashboard'
import Voorraad from '@/pages/Voorraad'
import Claims from '@/pages/Claims'
import Werkplaats from '@/pages/Werkplaats'
import Admin from '@/pages/Admin'
import Statistieken from '@/pages/Statistieken'

const queryClient = new QueryClient()

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/voorraad"
              element={
                <ProtectedRoute allowedRoles={['admin', 'werkvoorbereider']}>
                  <Voorraad />
                </ProtectedRoute>
              }
            />
            <Route
              path="/claims"
              element={
                <ProtectedRoute allowedRoles={['admin', 'werkvoorbereider']}>
                  <Claims />
                </ProtectedRoute>
              }
            />
            <Route
              path="/werkplaats"
              element={
                <ProtectedRoute allowedRoles={['admin', 'werkplaats']}>
                  <Werkplaats />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <Admin />
                </ProtectedRoute>
              }
            />
            <Route
              path="/statistieken"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <Statistieken />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <Toaster position="top-right" />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
