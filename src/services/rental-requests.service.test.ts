import { describe, expect, it } from 'vitest'
import {
  calculateRentalTotal,
  getAvailabilityLabel,
  isDateRangeAvailable,
  rangesOverlap,
} from './rental-requests.service'

describe('rental request quote and availability rules', () => {
  it('calculates rent from the daily listing price and selected duration', () => {
    expect(calculateRentalTotal(80, 3)).toBe(240)
    expect(() => calculateRentalTotal(0, 3)).toThrow(/daily rental price/i)
    expect(() => calculateRentalTotal(80, 366)).toThrow(/between 1 and 365 days/i)
  })

  it('treats the return date as available and blocks overlapping accepted ranges', () => {
    const accepted = [{ startOn: '2026-12-22', returnOn: '2026-12-25' }]
    expect(rangesOverlap('2026-12-24', '2026-12-27', '2026-12-22', '2026-12-25')).toBe(true)
    expect(isDateRangeAvailable('2026-12-24', 1, accepted)).toBe(false)
    expect(isDateRangeAvailable('2026-12-25', 2, accepted)).toBe(true)
  })

  it('labels current and upcoming accepted rental periods', () => {
    const ranges = [
      { startOn: '2026-12-23', returnOn: '2026-12-26' },
      { startOn: '2027-01-02', returnOn: '2027-01-04' },
    ]
    expect(getAvailabilityLabel(ranges, '2026-12-24')).toMatch(/^Unavailable until /)
    expect(getAvailabilityLabel(ranges, '2026-12-27')).toMatch(/^Reserved from /)
    expect(getAvailabilityLabel([], '2026-12-24')).toBeNull()
  })
})
