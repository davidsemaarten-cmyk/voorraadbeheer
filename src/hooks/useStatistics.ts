import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export function useStatistics() {
  return useQuery({
    queryKey: ['statistics'],
    queryFn: async () => {
      // Fetch plates count
      const { count: totalPlates } = await supabase
        .from('plates')
        .select('*', { count: 'exact', head: true })
        .eq('is_consumed', false)

      // Fetch consumed plates count
      const { count: consumedPlates } = await supabase
        .from('plates')
        .select('*', { count: 'exact', head: true })
        .eq('is_consumed', true)

      // Fetch total claims
      const { count: totalClaims } = await supabase
        .from('claims')
        .select('*', { count: 'exact', head: true })

      // Fetch plates by material
      const { data: platesByMaterial } = await supabase
        .from('plates')
        .select('material_prefix')
        .eq('is_consumed', false)

      // Count by material
      const materialCounts: Record<string, number> = {}
      platesByMaterial?.forEach(plate => {
        materialCounts[plate.material_prefix] = (materialCounts[plate.material_prefix] || 0) + 1
      })

      // Fetch recent activity (last 30 days)
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

      const { data: recentPlates } = await supabase
        .from('plates')
        .select('created_at')
        .gte('created_at', thirtyDaysAgo.toISOString())
        .order('created_at', { ascending: true })

      const { data: recentClaims } = await supabase
        .from('claims')
        .select('claimed_at')
        .gte('claimed_at', thirtyDaysAgo.toISOString())
        .order('claimed_at', { ascending: true })

      // Group by day
      const activityByDay: Record<string, { plates: number; claims: number }> = {}

      recentPlates?.forEach(plate => {
        const day = new Date(plate.created_at).toISOString().split('T')[0]
        if (!activityByDay[day]) activityByDay[day] = { plates: 0, claims: 0 }
        activityByDay[day].plates++
      })

      recentClaims?.forEach(claim => {
        const day = new Date(claim.claimed_at).toISOString().split('T')[0]
        if (!activityByDay[day]) activityByDay[day] = { plates: 0, claims: 0 }
        activityByDay[day].claims++
      })

      // Top users by claims
      const { data: topUsers } = await supabase
        .from('claims')
        .select('claimed_by, claimed_by_profile:profiles!claimed_by(full_name)')

      const userClaimCounts: Record<string, { name: string; count: number }> = {}
      topUsers?.forEach(claim => {
        const userId = claim.claimed_by
        const userName = (claim.claimed_by_profile as any)?.full_name || 'Unknown'
        if (!userClaimCounts[userId]) {
          userClaimCounts[userId] = { name: userName, count: 0 }
        }
        userClaimCounts[userId].count++
      })

      return {
        totalPlates: totalPlates || 0,
        consumedPlates: consumedPlates || 0,
        totalClaims: totalClaims || 0,
        materialCounts,
        activityByDay,
        topUsers: Object.values(userClaimCounts)
          .sort((a, b) => b.count - a.count)
          .slice(0, 5),
      }
    },
  })
}
