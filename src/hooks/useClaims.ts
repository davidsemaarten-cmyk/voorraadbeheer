import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { ClaimWithPlate, ClaimWithProfile, BulkReleaseResult } from '@/types/database'
import { toast } from 'sonner'

export function useClaims(plateId?: string) {
  return useQuery({
    queryKey: ['claims', plateId],
    queryFn: async () => {
      let query = supabase
        .from('claims')
        .select(`
          *,
          plate:plates(*),
          claimed_by_profile:profiles!claimed_by(id, full_name, email)
        `)
        .order('claimed_at', { ascending: false })

      if (plateId) {
        query = query.eq('plate_id', plateId)
      }

      const { data, error } = await query

      if (error) throw error
      return data as ClaimWithPlate[]
    },
  })
}

export function useAddClaim() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (claim: {
      plate_id: string
      project_number: string
      area_needed: number
      notes?: string
      claimed_by: string
    }) => {
      const { data, error } = await supabase
        .from('claims')
        .insert(claim)
        .select(`
          *,
          plate:plates(*),
          claimed_by_profile:profiles!claimed_by(id, full_name, email)
        `)
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['claims'] })
      queryClient.invalidateQueries({ queryKey: ['plates'] })
      toast.success('Claim toegevoegd!')
    },
    onError: (error: Error) => {
      toast.error(`Fout bij toevoegen claim: ${error.message}`)
    },
  })
}

export function useDeleteClaim() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (claimId: string) => {
      const { error } = await supabase
        .from('claims')
        .delete()
        .eq('id', claimId)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['claims'] })
      queryClient.invalidateQueries({ queryKey: ['plates'] })
      toast.success('Claim verwijderd')
    },
    onError: (error: Error) => {
      toast.error(`Fout bij verwijderen claim: ${error.message}`)
    },
  })
}

export function useBulkReleaseClaims() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ projectNaam, projectFase }: { projectNaam: string; projectFase: string }) => {
      const { data, error } = await supabase
        .rpc('bulk_release_claims', {
          p_project_naam: projectNaam,
          p_project_fase: projectFase
        })

      if (error) throw error
      return data as unknown as BulkReleaseResult
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['claims'] })
      queryClient.invalidateQueries({ queryKey: ['plates'] })
      toast.success(`${result.claims_released} claims vrijgegeven`)
    },
    onError: (error: Error) => {
      toast.error(`Fout bij vrijgeven claims: ${error.message}`)
    },
  })
}
