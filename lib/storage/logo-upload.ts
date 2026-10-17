/**
 * Logo upload with downscale to 512×512 PNG.
 *
 * Client-side: downscales image to 512×512 maintaining aspect, converts to PNG blob.
 * Server-side (actions): uploads to Supabase Storage custom_logos bucket and writes row to
 * custom_logos table with position as 0..1 fractions.
 */
import type { LogoPosition } from '@/store/configurator'

const MAX_DIMENSION = 512

export type UploadResult = {
  success: boolean
  publicUrl?: string
  logoId?: string
  fileName?: string
  error?: string
}

/**
 * Downscale image to 512×512 maintaining aspect ratio, convert to PNG.
 * Runs client-side in the browser.
 */
export function downscaleImageToPNG(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    
    if (!ctx) {
      reject(new Error('Canvas context not available'))
      return
    }
    
    img.onload = () => {
      const { width, height } = img
      
      // Calculate scaled dimensions maintaining aspect ratio
      let targetWidth = width
      let targetHeight = height
      
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height)
        targetWidth = Math.round(width * ratio)
        targetHeight = Math.round(height * ratio)
      }
      
      canvas.width = targetWidth
      canvas.height = targetHeight
      
      // Draw scaled image
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight)
      
      // Convert to PNG blob
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob)
          } else {
            reject(new Error('Failed to convert canvas to blob'))
          }
        },
        'image/png',
        1.0,
      )
    }
    
    img.onerror = () => {
      reject(new Error('Failed to load image'))
    }
    
    img.src = URL.createObjectURL(file)
  })
}

/**
 * Client-side wrapper for logo upload flow.
 * Downscales, then calls server action to upload.
 */
export async function uploadLogoClientSide(
  file: File,
  position: LogoPosition,
  uploadAction: (blob: Blob, fileName: string, position: LogoPosition) => Promise<UploadResult>,
): Promise<UploadResult> {
  try {
    // Downscale to PNG
    const blob = await downscaleImageToPNG(file)
    
    // Extract extension from original file name
    const originalName = file.name
    const baseName = originalName.replace(/\.[^/.]+$/, '')
    const pngFileName = `${baseName}.png`
    
    // Upload via server action
    return await uploadAction(blob, pngFileName, position)
  } catch (error) {
    console.error('[uploadLogoClientSide] Error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to process logo',
    }
  }
}
