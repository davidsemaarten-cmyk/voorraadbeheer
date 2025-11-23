import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { ProjectSuggestion, FaseSuggestion } from '@/types/database'
import { AutocompleteOption } from '@/components/ui/autocomplete'

export function useProjectSuggestions(searchTerm: string) {
  return useQuery({
    queryKey: ['project-suggestions', searchTerm],
    queryFn: async () => {
      if (!searchTerm || searchTerm.length < 2) {
        return []
      }

      const { data, error } = await supabase
        .rpc('get_project_suggestions', {
          p_search: searchTerm,
          p_limit: 5
        })

      if (error) throw error
      return (data || []) as ProjectSuggestion[]
    },
    enabled: searchTerm.length >= 2,
  })
}

export function useFaseSuggestions(projectNaam: string) {
  return useQuery({
    queryKey: ['fase-suggestions', projectNaam],
    queryFn: async () => {
      if (!projectNaam) {
        return []
      }

      const { data, error } = await supabase
        .rpc('get_fase_suggestions', {
          p_project_naam: projectNaam
        })

      if (error) throw error
      return (data || []) as FaseSuggestion[]
    },
    enabled: !!projectNaam,
  })
}

/**
 * Convert project suggestions to autocomplete options
 */
export function projectSuggestionsToOptions(suggestions: ProjectSuggestion[]): AutocompleteOption[] {
  return suggestions.map(s => ({
    value: s.project_naam,
    label: s.project_naam,
    metadata: `${s.aantal_claims} claim${s.aantal_claims > 1 ? 's' : ''}${s.heeft_actieve ? ' (actief)' : ''}`
  }))
}

/**
 * Convert fase suggestions to autocomplete options
 */
export function faseSuggestionsToOptions(suggestions: FaseSuggestion[]): AutocompleteOption[] {
  return suggestions.map(s => ({
    value: s.project_fase,
    label: s.project_fase,
    metadata: `${s.aantal_claims} claim${s.aantal_claims > 1 ? 's' : ''}${s.heeft_actieve ? ' (actief)' : ' (afgerond)'}`
  }))
}
