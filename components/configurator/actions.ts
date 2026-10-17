/**
 * Server actions for configurator.
 *
 * Logo upload and cart actions.
 */
'use server'

import { createSupabaseServerClient } from '@/lib/supabase/server'
import { addToCart } from '@/lib/data/cart'
import type { LogoPosition } from '@/store/configurator'
import type { UploadResult } from '@/lib/storage/logo-upload'

/**
 * Server action for logo upload.
 * Uploads to Supabase Storage and creates custom_logos row.
 */
export async function uploadLogoAction(
  blob: Blob,
  fileName: string,
  position: LogoPosition,
): Promise<UploadResult> {
  try {
    const supabase = await createSupabaseServerClient()
    
    const {
      data: { user },
    } = await supabase.auth.getUser()
    
    if (!user) {
      return { success: false, error: 'You must be signed in to upload a logo' }
    }
    
    // Generate unique file name
    const timestamp = Date.now()
    const safeName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_')
    const storagePath = `${user.id}/${timestamp}-${safeName}`
    
    // Upload to Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('custom_logos')
      .upload(storagePath, blob, {
        contentType: 'image/png',
        upsert: false,
      })
    
    if (uploadError) {
      console.error('[uploadLogoAction] Storage upload error:', uploadError)
      return { success: false, error: 'Failed to upload logo' }
    }
    
    // Get public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from('custom_logos').getPublicUrl(uploadData.path)
    
    // Create custom_logos row
    const { data: logoData, error: dbError } = await supabase
      .from('custom_logos')
      .insert({
        user_id: user.id,
        public_url: publicUrl,
        file_name: safeName,
        position_x: position.x,
        position_y: position.y,
        width: position.width,
        height: position.height,
        is_paid: false,
      })
      .select('id')
      .single()
    
    if (dbError) {
      console.error('[uploadLogoAction] Database insert error:', dbError)
      // Clean up storage if DB insert fails
      await supabase.storage.from('custom_logos').remove([uploadData.path])
      return { success: false, error: 'Failed to save logo metadata' }
    }
    
    return {
      success: true,
      publicUrl,
      logoId: logoData.id,
      fileName: safeName,
    }
  } catch (error) {
    console.error('[uploadLogoAction] Unexpected error:', error)
    return { success: false, error: 'Unexpected error during upload' }
  }
}

/**
 * Server action to add configured variants to cart.
 * Note: logoId parameter reserved for future order integration.
 */
export async function addConfiguredToCart(
  variants: Array<{
    productId: number
    variantId: number
    quantity: number
  }>,
  logoId?: string | null,
): Promise<{ success: boolean; error?: string; addedCount?: number }> {
  // logoId parameter reserved for future order integration
  void logoId
  
  if (variants.length === 0) {
    return { success: false, error: 'No variants selected' }
  }
  
  let addedCount = 0
  const errors: string[] = []
  
  for (const variant of variants) {
    const result = await addToCart(variant.productId, variant.variantId, variant.quantity)
    
    if (result.success) {
      addedCount++
    } else {
      errors.push(result.error ?? 'Unknown error')
    }
  }
  
  if (errors.length > 0) {
    return {
      success: false,
      error: `Failed to add ${errors.length} variant(s): ${errors[0]}`,
      addedCount,
    }
  }
  
  return { success: true, addedCount }
}
