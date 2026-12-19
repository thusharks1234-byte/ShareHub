import { getSupabaseClient } from '../lib/supabase/client'
import type { Tables, TablesUpdate } from '../types/database.types'

const profileImageBucket = 'profile-images'
const profileImageMaxBytes = 5 * 1024 * 1024
const profileImageMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

export type ProfileRecord = Tables<'profiles'>
export type ProfileUpdate = Pick<
  TablesUpdate<'profiles'>,
  'display_name' | 'avatar_path' | 'bio' | 'city' | 'locality'
>

export async function getCurrentProfile(): Promise<ProfileRecord | null> {
  const client = getSupabaseClient()
  const { data: auth, error: authError } = await client.auth.getUser()
  if (authError) throw authError
  if (!auth.user) return null

  const { data, error } = await client
    .from('profiles')
    .select('id, display_name, avatar_path, bio, city, locality, created_at, updated_at')
    .eq('id', auth.user.id)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function getCurrentPhoneNumber(): Promise<string> {
  const { data: auth, error: authError } = await getSupabaseClient().auth.getUser()
  if (authError) throw authError
  if (!auth.user) throw new Error('Sign in to view your phone number.')
  const { data, error } = await getSupabaseClient().rpc('get_my_phone_number')
  if (error) throw error
  return data ?? ''
}

export async function updateCurrentPhoneNumber(phoneNumber: string): Promise<void> {
  const { data: auth, error: authError } = await getSupabaseClient().auth.getUser()
  if (authError) throw authError
  if (!auth.user) throw new Error('Sign in to update your phone number.')
  const { error } = await getSupabaseClient().rpc('set_my_phone_number', { p_phone_number: phoneNumber })
  if (error) throw error
}

export async function updateCurrentProfile(changes: ProfileUpdate): Promise<ProfileRecord> {
  const client = getSupabaseClient()
  const { data: auth, error: authError } = await client.auth.getUser()
  if (authError) throw authError
  if (!auth.user) throw new Error('Sign in to update your profile.')

  const { data, error } = await client
    .from('profiles')
    .update(changes)
    .eq('id', auth.user.id)
    .select('id, display_name, avatar_path, bio, city, locality, created_at, updated_at')
    .single()
  if (error) throw error
  return data
}

export async function uploadCurrentProfileImage(file: File): Promise<ProfileRecord> {
  if (!profileImageMimeTypes.has(file.type)) throw new Error('Choose a JPG, PNG, or WebP image.')
  if (file.size > profileImageMaxBytes) throw new Error('Profile images must be 5 MB or smaller.')

  const client = getSupabaseClient()
  const { data: auth, error: authError } = await client.auth.getUser()
  if (authError) throw authError
  if (!auth.user) throw new Error('Sign in to update your profile photo.')

  const extension = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1]
  const path = `${auth.user.id}/${crypto.randomUUID()}.${extension}`
  const storage = client.storage.from(profileImageBucket)
  const previous = await getCurrentProfile()
  const { error: uploadError } = await storage.upload(path, file, { contentType: file.type, upsert: false })
  if (uploadError) throw uploadError

  const { data: publicUrl } = storage.getPublicUrl(path)
  try {
    const profile = await updateCurrentProfile({ avatar_path: publicUrl.publicUrl })
    const previousPath = previous?.avatar_path?.split(`/storage/v1/object/public/${profileImageBucket}/`)[1]
    if (previousPath?.startsWith(`${auth.user.id}/`)) await storage.remove([decodeURIComponent(previousPath)])
    return profile
  } catch (error) {
    await storage.remove([path])
    throw error
  }
}
