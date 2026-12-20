import { getSupabaseClient } from '../lib/supabase/client'
import type { Tables } from '../types/database.types'
import type { RealtimeChannel } from '@supabase/supabase-js'

export type RentalRequestRecord = Omit<Tables<'rental_requests'>, 'return_on' | 'total_rent'> & {
  return_on: string
  total_rent: number
}
export type RentalRequestStatus = 'pending' | 'accepted' | 'declined' | 'cancelled'
export type RentalReview = Tables<'rental_reviews'>

export interface ListingAvailabilityRange {
  startOn: string
  returnOn: string
}

export function localDateInputValue(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function calculateRentalTotal(dailyRate: number, durationDays: number): number {
  if (!Number.isInteger(dailyRate) || dailyRate < 1 || dailyRate > 5000) {
    throw new Error('The daily rental price is invalid.')
  }
  if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 365) {
    throw new Error('Choose a rental duration between 1 and 365 days.')
  }
  return dailyRate * durationDays
}

export function rangesOverlap(startA: string, returnA: string, startB: string, returnB: string): boolean {
  return startA < returnB && returnA > startB
}

export function isDateRangeAvailable(
  startOn: string,
  durationDays: number,
  ranges: ListingAvailabilityRange[],
): boolean {
  const start = new Date(`${startOn}T00:00:00`)
  if (!startOn || Number.isNaN(start.getTime()) || !Number.isInteger(durationDays) || durationDays < 1) return false
  start.setDate(start.getDate() + durationDays)
  const returnOn = localDateInputValue(start)
  return !ranges.some((range) => rangesOverlap(startOn, returnOn, range.startOn, range.returnOn))
}

export function getAvailabilityLabel(
  ranges: ListingAvailabilityRange[],
  today = localDateInputValue(),
): string | null {
  const current = ranges.find((range) => range.startOn <= today && range.returnOn > today)
  if (current) return `Unavailable until ${formatRentalDate(current.returnOn)}`
  const next = ranges.find((range) => range.returnOn > today)
  if (next) return `Reserved from ${formatRentalDate(next.startOn)}`
  return null
}

export function formatRentalDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return value
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(year, month - 1, day))
}

async function requireAuthenticatedUser(): Promise<string> {
  const { data, error } = await getSupabaseClient().auth.getUser()
  if (error) throw error
  if (!data.user) throw new Error('Sign in to request this item.')
  return data.user.id
}

function normalizeRentalRequest(row: Tables<'rental_requests'>): RentalRequestRecord {
  if (!row.return_on || row.total_rent === null) {
    throw new Error('The rental quote could not be verified. Refresh and try again.')
  }
  return { ...row, return_on: row.return_on, total_rent: row.total_rent }
}

export async function getListingAvailability(listingIds: string[]): Promise<Map<string, ListingAvailabilityRange[]>> {
  if (!listingIds.length) return new Map()
  await requireAuthenticatedUser()
  const { data, error } = await getSupabaseClient().rpc('get_listing_availability', { p_listing_ids: listingIds })
  if (error) throw error
  const result = new Map<string, ListingAvailabilityRange[]>()
  for (const range of data ?? []) {
    const current = result.get(range.listing_id) ?? []
    current.push({ startOn: range.start_on, returnOn: range.return_on })
    result.set(range.listing_id, current)
  }
  return result
}

export async function getConversationRentalRequests(conversationId: string): Promise<RentalRequestRecord[]> {
  await requireAuthenticatedUser()
  const { data, error } = await getSupabaseClient()
    .from('rental_requests')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data.map(normalizeRentalRequest)
}

export async function createRentalRequest(
  conversationId: string,
  startOn: string,
  durationDays: number,
): Promise<RentalRequestRecord> {
  await requireAuthenticatedUser()
  calculateRentalTotal(1, durationDays)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startOn) || startOn < localDateInputValue()) {
    throw new Error('Choose a valid start date from today onward.')
  }
  const { data, error } = await getSupabaseClient().rpc('create_rental_request', {
    p_conversation_id: conversationId,
    p_start_on: startOn,
    p_duration_days: durationDays,
  })
  if (error) throw error
  return normalizeRentalRequest(data)
}

export async function decideRentalRequest(
  requestId: string,
  decision: Extract<RentalRequestStatus, 'accepted' | 'declined'>,
): Promise<RentalRequestRecord> {
  await requireAuthenticatedUser()
  const { data, error } = await getSupabaseClient().rpc('decide_rental_request', {
    p_request_id: requestId,
    p_decision: decision,
  })
  if (error) throw error
  return normalizeRentalRequest(data)
}

export async function cancelRentalRequest(requestId: string): Promise<void> {
  await requireAuthenticatedUser()
  const { error } = await getSupabaseClient().rpc('cancel_rental_request', { p_request_id: requestId })
  if (error) throw error
}

export async function getReviewsForRentalRequests(requestIds: string[]): Promise<RentalReview[]> {
  if (!requestIds.length) return []
  const { data, error } = await getSupabaseClient()
    .from('rental_reviews')
    .select('*')
    .in('rental_request_id', requestIds)
  if (error) throw error
  return data
}

export async function submitRentalReview(requestId: string, rating: number): Promise<RentalReview> {
  await requireAuthenticatedUser()
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error('Choose a rating from 1 to 5 stars.')
  const { data, error } = await getSupabaseClient().rpc('submit_rental_review', {
    p_request_id: requestId,
    p_rating: rating,
  })
  if (error) throw error
  return data
}

export async function getProfileRatingSummary(profileId: string): Promise<{ average: number; count: number }> {
  const { data, error } = await getSupabaseClient()
    .from('rental_reviews')
    .select('rating')
    .eq('reviewee_id', profileId)
  if (error) throw error
  if (!data.length) return { average: 0, count: 0 }
  const average = data.reduce((sum, review) => sum + review.rating, 0) / data.length
  return { average, count: data.length }
}

export function subscribeToConversationRentalRequests(
  conversationId: string,
  onChange: () => void,
): RealtimeChannel {
  return getSupabaseClient()
    .channel(`rental-requests:${conversationId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'rental_requests',
      filter: `conversation_id=eq.${conversationId}`,
    }, onChange)
    .subscribe()
}
