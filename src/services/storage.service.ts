import { getSupabaseClient } from '../lib/supabase/client'

const listingImageBucket = 'listing-images'
const signedUrlLifetimeSeconds = 60 * 60

export async function getListingImageUrls(paths: string[]): Promise<Map<string, string>> {
  const uniquePaths = [...new Set(paths)]
  if (uniquePaths.length === 0) return new Map()

  const storage = getSupabaseClient().storage.from(listingImageBucket)
  const entries = await Promise.all(uniquePaths.map(async (path) => {
    const { data, error } = await storage.createSignedUrl(path, signedUrlLifetimeSeconds)
    if (error) throw error
    return [path, data.signedUrl] as const
  }))

  return new Map(entries)
}
