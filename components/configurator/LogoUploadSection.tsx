/**
 * Logo upload section with canvas and controls.
 *
 * Handles file selection, preview, and upload flow.
 */
'use client'

import { useState, useCallback } from 'react'
import { useConfiguratorStore } from '@/store/configurator'
import { LogoCanvas } from './logo-canvas/LogoCanvas'
import { Button } from '@/components/ui/Button'
import { uploadLogoAction } from './actions'
import { uploadLogoClientSide } from '@/lib/storage/logo-upload'

export function LogoUploadSection() {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const logoState = useConfiguratorStore((state) => state.logo)
  const setLogoFile = useConfiguratorStore((state) => state.setLogoFile)
  const setLogoUpload = useConfiguratorStore((state) => state.setLogoUpload)
  
  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        setError('Please select a valid image file')
        return
      }
      
      // Get aspect ratio
      const img = new Image()
      img.onload = () => {
        const aspectRatio = img.width / img.height
        setLogoFile(file, aspectRatio)
        setError(null)
        URL.revokeObjectURL(img.src)
      }
      img.src = URL.createObjectURL(file)
    },
    [setLogoFile],
  )
  
  const handleUpload = useCallback(async () => {
    if (!logoState.file) return
    
    setUploading(true)
    setError(null)
    
    try {
      const result = await uploadLogoClientSide(
        logoState.file,
        logoState.position,
        uploadLogoAction,
      )
      
      if (result.success && result.publicUrl && result.logoId) {
        setLogoUpload(result.publicUrl, result.logoId)
      } else {
        setError(result.error ?? 'Upload failed')
      }
    } catch (err) {
      setError('Unexpected error during upload')
      console.error('[LogoUploadSection] Upload error:', err)
    } finally {
      setUploading(false)
    }
  }, [logoState.file, logoState.position, setLogoUpload])
  
  return (
    <div className="bg-surface rounded-lg shadow-[var(--shadow-e2)] p-6">
      <h2 className="font-display text-2xl font-bold text-on-surface mb-4">
        Custom Logo (Optional)
      </h2>
      
      {!logoState.file ? (
        <div>
          <label className="block">
            <input
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            <div className="border-2 border-dashed border-grey-300 rounded-lg p-8 text-center cursor-pointer hover:border-primary transition-colors">
              <p className="text-grey-600 mb-2">Click to select logo image</p>
              <p className="text-xs text-grey-500">
                Image will be resized to 512×512 PNG
              </p>
            </div>
          </label>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Canvas with logo preview */}
          <LogoCanvas />
          
          {/* Upload button */}
          <div className="flex items-center gap-4">
            <Button
              variant="accent"
              size="md"
              onClick={handleUpload}
              disabled={uploading || logoState.uploadUrl !== null}
            >
              {uploading ? 'Uploading...' : logoState.uploadUrl ? 'Uploaded ✓' : 'Upload Logo'}
            </Button>
            
            <label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
              <span className="text-sm text-primary cursor-pointer hover:underline">
                Change Image
              </span>
            </label>
          </div>
          
          {error && (
            <p className="text-sm text-danger">{error}</p>
          )}
          
          {logoState.uploadUrl && (
            <p className="text-sm text-success">
              Logo uploaded successfully. It will be applied to your order.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
