import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { PlateWithRelations } from '@/types/database'
import { toast } from 'sonner'

export function usePlates() {
  return useQuery({
    queryKey: ['plates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('plates')
        .select(`
          *,
          created_by_profile:profiles!created_by(id, full_name, email),
          claims(id, project_number, area_needed, claimed_by)
        `)
        .eq('is_consumed', false)
        .order('created_at', { ascending: false })

      if (error) throw error

      // Transform data to include claim count
      const platesWithCount: PlateWithRelations[] = (data || []).map(plate => ({
        ...plate,
        claim_count: plate.claims?.length || 0,
      }))

      return platesWithCount
    },
  })
}

export function useAddPlate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (plate: {
      material_prefix: string
      quality: string
      thickness: number
      width: number
      length: number
      weight?: number
      location?: string
      notes?: string
      barcode?: string
      created_by: string
    }) => {
      // First generate plate number
      const { data: plateNumber, error: numberError } = await supabase
        .rpc('generate_plate_number', { p_material_prefix: plate.material_prefix })

      if (numberError) throw numberError

      // Then insert the plate
      const { data, error } = await supabase
        .from('plates')
        .insert({
          ...plate,
          plate_number: plateNumber,
        })
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['plates'] })
      toast.success(`Plaat ${data.plate_number} toegevoegd!`)
    },
    onError: (error: Error) => {
      toast.error(`Fout bij toevoegen plaat: ${error.message}`)
    },
  })
}

export function useAddMultiplePlates() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (params: {
      material_prefix: string
      quality: string
      thickness: number
      width: number
      length: number
      weight?: number
      notes?: string
      barcode?: string
      created_by: string
      distributions: { location: string; count: number }[]
      totalCount: number
    }) => {
      // Generate all plate numbers at once
      const { data: plateNumbers, error: numberError } = await supabase
        .rpc('generate_multiple_plate_numbers', {
          p_material_prefix: params.material_prefix,
          p_count: params.totalCount
        })

      console.log('🔢 Generated plate numbers:', plateNumbers)

      if (numberError) throw numberError
      if (!plateNumbers || plateNumbers.length !== params.totalCount) {
        throw new Error('Failed to generate plate numbers')
      }

      // Check for duplicates in generated array
      const uniqueNumbers = new Set(plateNumbers)
      if (uniqueNumbers.size !== plateNumbers.length) {
        console.error('❌ DUPLICATES FOUND IN GENERATED ARRAY:', plateNumbers)
        throw new Error(`Duplicate plate numbers generated: ${plateNumbers.length} total, ${uniqueNumbers.size} unique`)
      }
      console.log('✅ No duplicates in generated array, proceeding with insert')

      // Prepare plates to insert
      const platesToInsert = []
      let numberIndex = 0

      for (const dist of params.distributions) {
        for (let i = 0; i < dist.count; i++) {
          platesToInsert.push({
            plate_number: plateNumbers[numberIndex],
            material_prefix: params.material_prefix,
            quality: params.quality,
            thickness: params.thickness,
            width: params.width,
            length: params.length,
            weight: params.weight,
            location: dist.location,
            notes: params.notes,
            barcode: params.barcode,
            created_by: params.created_by,
            is_consumed: false,
          })
          numberIndex++
        }
      }

      console.log('📦 Plates to insert:', platesToInsert.length, 'plates')
      console.log('📋 Plate numbers in platesToInsert:', platesToInsert.map(p => p.plate_number))

      // Insert all plates
      const { data, error } = await supabase
        .from('plates')
        .insert(platesToInsert)
        .select()

      if (error) throw error
      return { plates: data, plateNumbers }
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['plates'] })
      const first = result.plateNumbers[0]
      const last = result.plateNumbers[result.plateNumbers.length - 1]
      toast.success(`${result.plates.length} platen toegevoegd (${first} t/m ${last})`)
    },
    onError: (error: Error) => {
      toast.error(`Fout bij toevoegen platen: ${error.message}`)
    },
  })
}

export function useConsumePlate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ plateId, userId }: { plateId: string; userId: string }) => {
      const { data, error } = await supabase
        .from('plates')
        .update({
          is_consumed: true,
          consumed_at: new Date().toISOString(),
          consumed_by: userId,
        })
        .eq('id', plateId)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['plates'] })
      toast.success(`Plaat ${data.plate_number} gemarkeerd als verbruikt`)
    },
    onError: (error: Error) => {
      toast.error(`Fout bij verbruiken plaat: ${error.message}`)
    },
  })
}
