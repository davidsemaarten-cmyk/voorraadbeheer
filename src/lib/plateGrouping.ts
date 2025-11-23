import { Plate, PlateGroup } from '@/types/database'

/**
 * Groups plates by identical properties (material, quality, dimensions, location)
 * Only groups plates with exact same status and claim situation
 */
export function groupPlates(plates: Plate[]): (PlateGroup | Plate)[] {
  // Create grouping key for each plate
  const groupMap = new Map<string, Plate[]>()

  plates.forEach(plate => {
    // Only group non-consumed plates
    if (plate.is_consumed) {
      return
    }

    // Create unique key for grouping
    const key = [
      plate.material_prefix,
      plate.quality,
      plate.thickness,
      plate.width,
      plate.length,
      plate.location || 'no-location',
    ].join('|')

    if (!groupMap.has(key)) {
      groupMap.set(key, [])
    }
    groupMap.get(key)!.push(plate)
  })

  // Convert groups to result array
  const result: (PlateGroup | Plate)[] = []

  groupMap.forEach(groupedPlates => {
    if (groupedPlates.length === 1) {
      // Single plate, don't group
      result.push(groupedPlates[0])
    } else {
      // Multiple plates, create group
      const firstPlate = groupedPlates[0]
      const sortedPlates = groupedPlates.sort((a, b) =>
        a.plate_number.localeCompare(b.plate_number)
      )

      const group: PlateGroup = {
        material_prefix: firstPlate.material_prefix,
        quality: firstPlate.quality,
        thickness: firstPlate.thickness,
        width: firstPlate.width,
        length: firstPlate.length,
        location: firstPlate.location,
        plates: sortedPlates,
        count: sortedPlates.length,
        firstNumber: sortedPlates[0].plate_number,
        lastNumber: sortedPlates[sortedPlates.length - 1].plate_number,
      }

      result.push(group)
    }
  })

  // Sort by material prefix and first plate number
  return result.sort((a, b) => {
    const aPrefix = 'plates' in a ? a.material_prefix : a.material_prefix
    const bPrefix = 'plates' in b ? b.material_prefix : b.material_prefix
    const aNumber = 'plates' in a ? a.firstNumber : a.plate_number
    const bNumber = 'plates' in b ? b.firstNumber : b.plate_number

    if (aPrefix !== bPrefix) {
      return aPrefix.localeCompare(bPrefix)
    }
    return aNumber.localeCompare(bNumber)
  })
}

/**
 * Check if an item is a PlateGroup
 */
export function isPlateGroup(item: PlateGroup | Plate): item is PlateGroup {
  return 'plates' in item && Array.isArray(item.plates)
}

/**
 * Extract display number for a plate or group
 */
export function getDisplayNumber(item: PlateGroup | Plate): string {
  if (isPlateGroup(item)) {
    // Extract prefix and range
    const prefix = item.material_prefix
    const firstNum = item.firstNumber.split('-')[1]
    const lastNum = item.lastNumber.split('-')[1]

    if (firstNum && lastNum) {
      return `${prefix} (${firstNum}-${lastNum})`
    }
    return item.firstNumber
  }
  return item.plate_number
}
