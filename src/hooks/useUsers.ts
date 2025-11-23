import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { Profile } from '@/types/database'
import { toast } from 'sonner'

export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      return data as Profile[]
    },
  })
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const { data, error } = await supabase
        .from('profiles')
        .update({ role })
        .eq('id', userId)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success('Gebruikersrol bijgewerkt')
    },
    onError: (error: Error) => {
      toast.error(`Fout bij bijwerken rol: ${error.message}`)
    },
  })
}

export function useUpdateUserProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ userId, full_name, email }: { userId: string; full_name?: string; email?: string }) => {
      const updates: any = {}
      if (full_name) updates.full_name = full_name
      if (email) updates.email = email

      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success('Gebruiker bijgewerkt')
    },
    onError: (error: Error) => {
      toast.error(`Fout bij bijwerken gebruiker: ${error.message}`)
    },
  })
}

export function useResetUserPassword() {
  return useMutation({
    mutationFn: async ({ email }: { email: string }) => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })

      if (error) throw error
    },
    onSuccess: () => {
      toast.success('Wachtwoord reset email verstuurd')
    },
    onError: (error: Error) => {
      toast.error(`Fout bij versturen reset email: ${error.message}`)
    },
  })
}
