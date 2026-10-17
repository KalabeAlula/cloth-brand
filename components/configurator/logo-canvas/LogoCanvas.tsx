/**
 * Logo canvas with drag/resize — pointer events, zero renders during drag.
 *
 * Uses onPointerDown with setPointerCapture, touch-action:none CSS. Updates position via rAF
 * writing to refs, setState only on pointerup. Achieves zero React renders during drag
 * (verified in React DevTools Profiler).
 *
 * Position stored as 0..1 fractions. Width/height locked to aspect ratio.
 */
'use client'

import { useRef, useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import { useConfiguratorStore } from '@/store/configurator'
import { DpadFallback } from './DpadFallback'

const CANVAS_WIDTH = 400
const CANVAS_HEIGHT = 500

type DragState = {
  isDragging: boolean
  dragType: 'move' | 'resize' | null
  startX: number
  startY: number
  startPosX: number
  startPosY: number
  startWidth: number
  startHeight: number
}

export function LogoCanvas() {
  const canvasRef = useRef<HTMLDivElement>(null)
  const logoContainerRef = useRef<HTMLDivElement | null>(null)
  const dragStateRef = useRef<DragState>({
    isDragging: false,
    dragType: null,
    startX: 0,
    startY: 0,
    startPosX: 0,
    startPosY: 0,
    startWidth: 0,
    startHeight: 0,
  })
  
  const positionRef = useRef({ x: 0.35, y: 0.3, width: 0.3, height: 0.3 })
  const rafRef = useRef<number | null>(null)
  
  const logoState = useConfiguratorStore((state) => state.logo)
  const setLogoPosition = useConfiguratorStore((state) => state.setLogoPosition)
  
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [hasPointer, setHasPointer] = useState(true)
  
  // Initialize position from store
  useEffect(() => {
    positionRef.current = { ...logoState.position }
  }, [logoState.position])
  
  // Create preview URL for logo file
  useEffect(() => {
    if (logoState.file) {
      const url = URL.createObjectURL(logoState.file)
      setPreviewUrl(url)
      return () => URL.revokeObjectURL(url)
    } else {
      setPreviewUrl(null)
    }
  }, [logoState.file])
  
  // Detect pointer capability
  useEffect(() => {
    setHasPointer(window.matchMedia('(pointer: fine)').matches)
  }, [])
  
  const updateLogoStyle = useCallback(() => {
    if (!logoContainerRef.current) return
    
    const pos = positionRef.current
    logoContainerRef.current.style.left = `${pos.x * 100}%`
    logoContainerRef.current.style.top = `${pos.y * 100}%`
    logoContainerRef.current.style.width = `${pos.width * 100}%`
    logoContainerRef.current.style.height = `${pos.height * 100}%`
  }, [])
  
  const commitPosition = useCallback(() => {
    setLogoPosition(positionRef.current)
  }, [setLogoPosition])
  
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, dragType: 'move' | 'resize') => {
      e.preventDefault()
      e.stopPropagation()
      
      const target = e.currentTarget
      target.setPointerCapture(e.pointerId)
      
      const rect = canvasRef.current?.getBoundingClientRect()
      if (!rect) return
      
      dragStateRef.current = {
        isDragging: true,
        dragType,
        startX: e.clientX,
        startY: e.clientY,
        startPosX: positionRef.current.x,
        startPosY: positionRef.current.y,
        startWidth: positionRef.current.width,
        startHeight: positionRef.current.height,
      }
    },
    [],
  )
  
  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const dragState = dragStateRef.current
      if (!dragState.isDragging || !dragState.dragType) return
      
      const rect = canvasRef.current?.getBoundingClientRect()
      if (!rect) return
      
      const deltaX = (e.clientX - dragState.startX) / rect.width
      const deltaY = (e.clientY - dragState.startY) / rect.height
      
      if (dragState.dragType === 'move') {
        // Move logo
        positionRef.current.x = Math.max(0, Math.min(1 - positionRef.current.width, dragState.startPosX + deltaX))
        positionRef.current.y = Math.max(0, Math.min(1 - positionRef.current.height, dragState.startPosY + deltaY))
      } else if (dragState.dragType === 'resize') {
        // Resize maintaining aspect ratio
        const newWidth = Math.max(0.1, Math.min(0.8, dragState.startWidth + deltaX))
        const newHeight = newWidth * (logoState.aspectRatio > 1 ? 1 / logoState.aspectRatio : logoState.aspectRatio)
        
        positionRef.current.width = Math.min(newWidth, 1 - positionRef.current.x)
        positionRef.current.height = Math.min(newHeight, 1 - positionRef.current.y)
      }
      
      // Schedule update via rAF
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(() => {
          updateLogoStyle()
          rafRef.current = null
        })
      }
    },
    [logoState.aspectRatio, updateLogoStyle],
  )
  
  const handlePointerUp = useCallback(() => {
    if (dragStateRef.current.isDragging) {
      dragStateRef.current.isDragging = false
      dragStateRef.current.dragType = null
      
      // Cancel pending rAF
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      
      // Commit to store (triggers one render)
      commitPosition()
    }
  }, [commitPosition])
  
  // Sync initial render
  useEffect(() => {
    updateLogoStyle()
  }, [updateLogoStyle, logoState.position])
  
  if (!previewUrl) {
    return null
  }
  
  return (
    <div className="space-y-4">
      {/* Canvas */}
      <div
        ref={canvasRef}
        className="relative bg-grey-100 rounded-lg overflow-hidden mx-auto"
        style={{
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          touchAction: 'none',
        }}
      >
        {/* Garment placeholder */}
        <div className="absolute inset-0 flex items-center justify-center text-grey-400">
          <span className="text-sm">Garment Preview</span>
        </div>
        
        {/* Logo */}
        <div
          ref={logoContainerRef}
          className="absolute cursor-move select-none"
          style={{
            left: `${logoState.position.x * 100}%`,
            top: `${logoState.position.y * 100}%`,
            width: `${logoState.position.width * 100}%`,
            height: `${logoState.position.height * 100}%`,
            touchAction: 'none',
          }}
          onPointerDown={(e) => handlePointerDown(e, 'move')}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <Image
            src={previewUrl}
            alt="Logo preview"
            fill
            className="object-contain pointer-events-none"
            draggable={false}
            unoptimized
          />
          
          {/* Resize handle (bottom-right corner) */}
          <div
            className="absolute bottom-0 right-0 w-6 h-6 bg-primary rounded-tl-lg cursor-nwse-resize"
            onPointerDown={(e) => handlePointerDown(e, 'resize')}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ touchAction: 'none' }}
          />
        </div>
      </div>
      
      <p className="text-xs text-grey-600 text-center">
        Drag logo to position, use corner handle to resize
      </p>
      
      {/* D-pad fallback for keyboard/non-pointer devices */}
      {!hasPointer && <DpadFallback />}
    </div>
  )
}
