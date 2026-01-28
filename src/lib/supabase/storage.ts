import { createClient } from './client'

export interface UploadResult {
  url: string
  path: string
}

/**
 * Upload a receipt image to Supabase Storage
 * Files are organized by user ID: receipts/{userId}/{timestamp}-{filename}
 */
export async function uploadReceiptImage(
  file: File,
  userId: string
): Promise<UploadResult> {
  const supabase = createClient()

  // Create a unique filename with timestamp
  const timestamp = Date.now()
  const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_')
  const path = `${userId}/${timestamp}-${sanitizedName}`

  // Upload the file
  const { data, error } = await supabase.storage
    .from('receipts')
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
    })

  if (error) {
    console.error('Error uploading receipt image:', error)
    throw new Error(`Failed to upload image: ${error.message}`)
  }

  // Get the public URL (even for private buckets, authenticated users can access)
  const { data: urlData } = supabase.storage
    .from('receipts')
    .getPublicUrl(data.path)

  return {
    url: urlData.publicUrl,
    path: data.path,
  }
}

/**
 * Get a signed URL for a private receipt image
 * Use this for displaying images from private storage
 */
export async function getReceiptImageUrl(
  path: string,
  expiresIn: number = 3600 // 1 hour default
): Promise<string | null> {
  const supabase = createClient()

  const { data, error } = await supabase.storage
    .from('receipts')
    .createSignedUrl(path, expiresIn)

  if (error) {
    console.error('Error getting signed URL:', error)
    return null
  }

  return data.signedUrl
}

/**
 * Delete a receipt image from storage
 */
export async function deleteReceiptImage(path: string): Promise<boolean> {
  const supabase = createClient()

  const { error } = await supabase.storage
    .from('receipts')
    .remove([path])

  if (error) {
    console.error('Error deleting receipt image:', error)
    return false
  }

  return true
}
