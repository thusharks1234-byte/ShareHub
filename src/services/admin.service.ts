import { getSupabaseClient } from '../lib/supabase/client'
import type { Tables } from '../types/database.types'
import { getListingImageUrls } from './storage.service'

export type AdminListing = Tables<'listings'> & {
  category: Pick<Tables<'categories'>, 'id' | 'name'> | null
  imageUrl: string | null
}

export async function isShareHubAdmin(): Promise<boolean> {
  const { data, error } = await getSupabaseClient().rpc('is_sharehub_admin')
  if (error) throw error
  return data
}

export async function getAdminListings(): Promise<AdminListing[]> {
  const client = getSupabaseClient()
  const [{ data: listings, error }, { data: categories, error: categoryError }] = await Promise.all([
    client.from('listings').select('*').order('updated_at', { ascending: false }),
    client.from('categories').select('id, name'),
  ])
  if (error) throw error
  if (categoryError) throw categoryError
  if (!listings.length) return []

  const { data: images, error: imageError } = await client
    .from('listing_images')
    .select('listing_id, storage_path, display_order')
    .in('listing_id', listings.map(({ id }) => id))
    .order('display_order', { ascending: true })
  if (imageError) throw imageError
  const firstImageByListing = new Map<string, string>()
  for (const image of images) {
    if (!firstImageByListing.has(image.listing_id)) firstImageByListing.set(image.listing_id, image.storage_path)
  }
  const urls = await getListingImageUrls([...firstImageByListing.values()])
  const categoryById = new Map(categories.map((category) => [category.id, category]))

  return listings.map((listing) => {
    const path = firstImageByListing.get(listing.id)
    return {
      ...listing,
      category: categoryById.get(listing.category_id) ?? null,
      imageUrl: path ? urls.get(path) ?? null : null,
    }
  })
}

export async function setAdminListingStatus(listingId: string, status: 'active' | 'paused'): Promise<void> {
  const client = getSupabaseClient()
  if (status === 'active') {
    const { count, error: imageError } = await client
      .from('listing_images')
      .select('id', { count: 'exact', head: true })
      .eq('listing_id', listingId)
    if (imageError) throw imageError
    if (!count) {
      throw new Error('No image records are visible for this listing. Apply the latest admin image access migration; if it still has no photos afterward, ask the owner to add one before reactivation.')
    }
  }
  const { error } = await client.from('listings').update({ status }).eq('id', listingId)
  if (error) throw error
}

export async function deleteAdminListing(listingId: string): Promise<void> {
  const client = getSupabaseClient()
  const { data: images, error: imagesError } = await client
    .from('listing_images')
    .select('storage_path')
    .eq('listing_id', listingId)
  if (imagesError) throw imagesError

  const paths = images.map((image) => image.storage_path)
  if (paths.length) {
    const { error: storageError } = await client.storage.from('listing-images').remove(paths)
    if (storageError) throw storageError
  }

  const { error } = await client.from('listings').delete().eq('id', listingId)
  if (error) throw error
}

export async function getAdminCategories(): Promise<Tables<'categories'>[]> {
  const { data, error } = await getSupabaseClient().from('categories').select('*').order('name')
  if (error) throw error
  return data
}

export async function saveAdminCategory(values: Pick<Tables<'categories'>, 'name' | 'slug' | 'description' | 'icon'>, id?: string): Promise<void> {
  const client = getSupabaseClient()
  const { error } = id
    ? await client.from('categories').update(values).eq('id', id)
    : await client.from('categories').insert(values)
  if (error) throw error
}

export async function deleteAdminCategory(id: string): Promise<void> {
  const { error } = await getSupabaseClient().from('categories').delete().eq('id', id)
  if (error) throw error
}
