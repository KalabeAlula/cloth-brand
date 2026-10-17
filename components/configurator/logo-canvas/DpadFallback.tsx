/**
 * D-pad keyboard controls for logo positioning.
 *
 * Arrow keys move logo, +/- resize. Shows when pointer not detected or on focus.
 * Provides accessibility fallback for logo canvas manipulation.
 */
'use client'

import { useCallback } from 'react'
import { useConfiguratorStore } from '@/store/configurator'
import { Button } from '@/components/ui/Button'

const MOVE_STEP = 0.02 // 2% of canvas
const RESIZE_STEP = 0.05 // 5% of canvas

export function DpadFallback() {
  const position = useConfiguratorStore((state) => state.logo.position)
  const aspectRatio = useConfiguratorStore((state) => state.logo.aspectRatio)
  const setLogoPosition = useConfiguratorStore((state) => state.setLogoPosition)
  
  const move = useCallback(
    (dx: number, dy: number) => {
      const newX = Math.max(0, Math.min(1 - position.width, position.x + dx))
      const newY = Math.max(0, Math.min(1 - position.height, position.y + dy))
      setLogoPosition({ x: newX, y: newY })
    },
    [position.x, position.y, position.width, position.height, setLogoPosition],
  )
  
  const resize = useCallback(
    (delta: number) => {
      const newWidth = Math.max(0.1, Math.min(0.8, position.width + delta))
      const newHeight = newWidth * (aspectRatio > 1 ? 1 / aspectRatio : aspectRatio)
      
      const clampedWidth = Math.min(newWidth, 1 - position.x)
      const clampedHeight = Math.min(newHeight, 1 - position.y)
      
      setLogoPosition({ width: clampedWidth, height: clampedHeight })
    },
    [position.x, position.y, position.width, aspectRatio, setLogoPosition],
  )
  
  return (
    <div className="bg-grey-100 rounded-lg p-4">
      <p className="text-sm font-semibold text-grey-700 mb-3">Keyboard Controls</p>
      
      <div className="flex flex-col items-center gap-2">
        {/* Up */}
        <Button
          variant="outlined"
          size="sm"
          onClick={() => move(0, -MOVE_STEP)}
          aria-label="Move logo up"
        >
          ↑
        </Button>
        
        {/* Left / Right */}
        <div className="flex gap-2">
          <Button
            variant="outlined"
            size="sm"
            onClick={() => move(-MOVE_STEP, 0)}
            aria-label="Move logo left"
          >
            ←
          </Button>
          <Button
            variant="outlined"
            size="sm"
            onClick={() => move(MOVE_STEP, 0)}
            aria-label="Move logo right"
          >
            →
          </Button>
        </div>
        
        {/* Down */}
        <Button
          variant="outlined"
          size="sm"
          onClick={() => move(0, MOVE_STEP)}
          aria-label="Move logo down"
        >
          ↓
        </Button>
        
        {/* Resize */}
        <div className="flex gap-2 mt-2 pt-2 border-t border-grey-300">
          <Button
            variant="outlined"
            size="sm"
            onClick={() => resize(-RESIZE_STEP)}
            aria-label="Shrink logo"
          >
            −
          </Button>
          <span className="text-xs text-grey-600 flex items-center px-2">Resize</span>
          <Button
            variant="outlined"
            size="sm"
            onClick={() => resize(RESIZE_STEP)}
            aria-label="Enlarge logo"
          >
            +
          </Button>
        </div>
      </div>
    </div>
  )
}
