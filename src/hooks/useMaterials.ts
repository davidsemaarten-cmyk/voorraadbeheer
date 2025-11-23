import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { Material } from '@/types/database'
import { toast } from 'sonner'

export function useMaterials() {
  return useQuery({
    queryKey: ['materials'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('materials')
        .select('*')
        .order('prefix')

      if (error) throw error
      return data as Material[]
    },
  })
}

export function useAddMaterial() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (material: { prefix: string; qualities: string[] }) => {
      const { data, error } = await supabase
        .from('materials')
        .insert({
          prefix: material.prefix,
          qualities: material.qualities,
        })
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['materials'] })
      toast.success(`Materiaaltype ${data.prefix} toegevoegd`)
    },
    onError: (error: Error) => {
      toast.error(`Fout bij toevoegen materiaal: ${error.message}`)
    },
  })
}

export function useUpdateMaterial() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (material: { id: string; prefix: string; qualities: string[] }) => {
      const { data, error } = await supabase
        .from('materials')
        .update({
          prefix: material.prefix,
          qualities: material.qualities,
        })
        .eq('id', material.id)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['materials'] })
      toast.success(`Materiaaltype ${data.prefix} bijgewerkt`)
    },
    onError: (error: Error) => {
      toast.error(`Fout bij bijwerken materiaal: ${error.message}`)
    },
  })
}

export function useDeleteMaterial() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (materialId: string) => {
      const { error } = await supabase
        .from('materials')
        .delete()
        .eq('id', materialId)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['materials'] })
      toast.success('Materiaaltype verwijderd')
    },
    onError: (error: Error) => {
      toast.error(`Fout bij verwijderen materiaal: ${error.message}`)
    },
  })
}
