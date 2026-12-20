import { getSupabaseClient } from '../lib/supabase/client'
import type { Tables } from '../types/database.types'
import type { CategoryRecord } from './categories.service'
import type { ListingImageView, ListingView } from './listings.service'
import { getListingImageUrls } from './storage.service'
import { getListingAvailability } from './rental-requests.service'

export type PublicProfile = Pick<Tables<'profiles'>, 'id' | 'display_name' | 'avatar_path' | 'bio' | 'city' | 'locality'>

export interface PublicOwnerProfile {
  profile: PublicProfile
  activeListings: ListingView[]
  ratingAverage: number
  ratingCount: number
}

export async function getPublicOwnerProfile(profileId: string): Promise<PublicOwnerProfile | null> {
  const client = getSupabaseClient()
  const { data: profile, error: profileError } = await client
    .from('profiles')
    .select('id, display_name, avatar_path, bio, city, locality')
    .eq('id', profileId)
    .maybeSingle()
  if (profileError) throw profileError
  if (!profile) return null

  const { data: listings, error: listingsError } = await client
    .from('listings')
    .select('*')
    .eq('owner_id', profile.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
  if (listingsError) throw listingsError
  const { data: ratings, error: ratingsError } = await client
    .from('rental_reviews')
    .select('rating')
    .eq('reviewee_id', profile.id)
  if (ratingsError) throw ratingsError
  const ratingAverage = ratings.length ? ratings.reduce((total, review) => total + review.rating, 0) / ratings.length : 0
  if (!listings.length) return { profile, activeListings: [], ratingAverage, ratingCount: ratings.length }

  const listingIds = listings.map((listing) => listing.id)
  const [imagesResult, categoriesResult, availability] = await Promise.all([
    client.from('listing_images').select('*').in('listing_id', listingIds).order('display_order', { ascending: true }),
    client.from('categories').select('*'),
    getListingAvailability(listingIds),
  ])
  if (imagesResult.error) throw imagesResult.error
  if (categoriesResult.error) throw categoriesResult.error

  const imageUrls = await getListingImageUrls(imagesResult.data.map((image) => image.storage_path))
  const imagesByListing = new Map<string, ListingImageView[]>()
  for (const image of imagesResult.data) {
    const current = imagesByListing.get(image.listing_id) ?? []
    const signedUrl = imageUrls.get(image.storage_path)
    if (!signedUrl) throw new Error('A listing photo could not be secured for display.')
    current.push({
      ...image,
      signedUrl,
    })
    imagesByListing.set(image.listing_id, current)
  }
  const categoriesById = new Map<string, CategoryRecord>(categoriesResult.data.map((category) => [category.id, category]))
  return {
    profile,
    ratingAverage,
    ratingCount: ratings.length,
    activeListings: listings.map((listing) => ({
      ...listing,
      category: categoriesById.get(listing.category_id) ?? null,
      images: imagesByListing.get(listing.id) ?? [],
      availability: availability.get(listing.id) ?? [],
    })),
  }
}
