'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import Image from 'next/image'
import { Icon } from '@/components/ui'

/**
 * 3D Circular Rotating Wheel Carousel.
 *
 * Ported from Flutter's `horizontal_wheel_scroll.dart` which wraps `ListWheelScrollView`
 * inside `RotatedBox(quarterTurns: 1)` to render cards along a 3D cylindrical circular
 * surface.
 *
 * Features:
 * - 3D circular cylinder perspective (`rotateY`, `translateZ`, `translateX`) matching Flutter.
 * - Smooth continuous circular rotation animation that gently rotates the wheel.
 * - Hover to pause so users can view or interact with cards.
 * - Drag/swipe interaction to spin the wheel manually.
 * - Next / Previous arrow buttons to step through cards.
 * - Direct click on any card brings it into center focus.
 * - Starts centered on the middle card, matching Flutter's `jumpToItem((items.length - 1) ~/ 2)`.
 */

export interface ExampleCardItem {
  readonly title: string
  readonly description: string
  readonly src: string | null
}

export const EXAMPLE_CARDS: readonly ExampleCardItem[] = [
  {
    title: 'Custom T-Shirt',
    description: 'Design your own T-shirt with unique patterns and text.',
    src: '/landing/image1.webp',
  },
  {
    title: 'Hoodie Creator',
    description: 'Create personalized hoodies with various colors and designs.',
    src: '/landing/image2.webp',
  },
  {
    title: 'Mug Designer',
    description: 'Print your favorite photos or quotes on custom mugs.',
    src: '/landing/mug.webp',
  },
  {
    title: 'Phone Case Designer',
    description: 'Create unique phone cases that reflect your style.',
    src: '/landing/phone.webp',
  },
  {
    title: 'Pillow Designer',
    description: 'Design custom pillows for your home.',
    src: '/landing/pillow.webp',
  },
  {
    title: 'Sweater Designer',
    description: 'Design custom sweaters for your home.',
    src: '/landing/sweater.webp',
  },
  {
    title: 'Custom Cap',
    description: 'Top off your look with a personalized cap.',
    src: null,
  },
  {
    title: 'Tote Bag',
    description: 'Carry your essentials in a custom-designed tote bag.',
    src: null,
  },
  {
    title: 'Custom Apron',
    description: 'Cook in style with a personalized apron.',
    src: null,
  },
  {
    title: 'Funky Socks',
    description: 'Step up your sock game with custom designs.',
    src: null,
  },
]

export function CardWheel3D() {
  const total = EXAMPLE_CARDS.length
  // Start on the middle card index (4 - Pillow Designer), matching Flutter's jumpToItem((items.length - 1) ~/ 2)
  const initialIndex = Math.floor((total - 1) / 2)
  const [rotation, setRotation] = useState(initialIndex)
  const [targetRotation, setTargetRotation] = useState(initialIndex)
  const [isPaused, setIsPaused] = useState(false)
  const [isDragging, setIsDragging] = useState(false)

  const dragStartX = useRef(0)
  const dragStartRot = useRef(0)
  const animFrameRef = useRef<number | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  // Smooth interpolation toward target rotation
  useEffect(() => {
    let active = true

    const update = () => {
      if (!active) return

      if (!isDragging) {
        setRotation((prev) => {
          const diff = targetRotation - prev
          if (Math.abs(diff) < 0.001) return targetRotation
          return prev + diff * 0.08
        })
      }

      animFrameRef.current = requestAnimationFrame(update)
    }

    animFrameRef.current = requestAnimationFrame(update)
    return () => {
      active = false
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [targetRotation, isDragging])

  // Gentle auto-rotation loop: rotates smoothly in a circle like a carousel
  useEffect(() => {
    if (isPaused || isDragging) return

    const timer = setInterval(() => {
      setTargetRotation((r) => r + 1)
    }, 4000)

    return () => clearInterval(timer)
  }, [isPaused, isDragging])

  const handlePrev = useCallback(() => {
    setTargetRotation((r) => Math.round(r) - 1)
  }, [])

  const handleNext = useCallback(() => {
    setTargetRotation((r) => Math.round(r) + 1)
  }, [])

  // Drag handling
  const handlePointerDown = (e: React.PointerEvent) => {
    setIsDragging(true)
    dragStartX.current = e.clientX
    dragStartRot.current = rotation
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return
    const dx = e.clientX - dragStartX.current
    const newRot = dragStartRot.current - dx / 340
    setRotation(newRot)
    setTargetRotation(newRot)
  }

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDragging) return
    setIsDragging(false)
    setTargetRotation(Math.round(rotation))
    ;(e.target as HTMLElement).releasePointerCapture?.(e.pointerId)
  }

  return (
    <section
      className="relative w-full overflow-hidden py-8 select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      ref={containerRef}
    >
      {/* 3D Wheel Stage */}
      <div
        className="relative mx-auto h-[430px] w-full max-w-[1400px] cursor-grab active:cursor-grabbing touch-pan-y"
        style={{ perspective: '1400px' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div
          className="relative h-full w-full"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {EXAMPLE_CARDS.map((card, idx) => {
            // Compute circular difference in range [-total/2, total/2]
            let diff = ((idx - (rotation % total)) % total)
            if (diff < -total / 2) diff += total
            if (diff > total / 2) diff -= total

            // Only render cards currently visible in the front arc
            const isVisible = Math.abs(diff) <= 2.8
            if (!isVisible) return null

            // Clean 3D cylindrical wheel positioning
            const cardSpacing = 350
            const x = diff * cardSpacing
            const z = -Math.abs(diff) * 45
            const rotateY = -diff * 14 // Degrees curving towards center along the cylinder
            const scale = Math.max(0.85, 1 - Math.abs(diff) * 0.05)
            const opacity = Math.max(0.2, 1 - Math.abs(diff) * 0.28)
            const zIndex = Math.round(100 - Math.abs(diff) * 10)

            return (
              <figure
                key={card.title}
                onClick={() => {
                  if (Math.abs(diff) > 0.3) {
                    setTargetRotation((r) => r + diff)
                  }
                }}
                className="absolute top-1/2 left-1/2 w-[310px] sm:w-[330px] shrink-0 rounded-[24px] border border-primary bg-[rgba(244,67,54,0.05)] p-4 shadow-[0_8px_24px_rgba(239,154,154,0.35)] transition-shadow hover:shadow-[0_12px_28px_rgba(239,154,154,0.5)]"
                style={{
                  transform: `translate(-50%, -50%) translate3d(${x}px, 0px, ${z}px) rotateY(${rotateY}deg) scale(${scale})`,
                  opacity,
                  zIndex,
                  transformOrigin: 'center center',
                  backfaceVisibility: 'hidden',
                  cursor: Math.abs(diff) < 0.5 ? 'grab' : 'pointer',
                }}
              >
                <figcaption className="font-poppins text-xl font-bold text-on-surface">
                  {card.title}
                </figcaption>
                <p className="mt-2 font-inter text-[15px] leading-[1.4] text-on-surface line-clamp-2">
                  {card.description}
                </p>
                {card.src ? (
                  <div className="relative mt-3 h-[200px] w-full overflow-hidden rounded-[16px]">
                    <Image
                      src={card.src}
                      alt={card.title}
                      fill
                      className="object-cover"
                      sizes="330px"
                      draggable={false}
                    />
                  </div>
                ) : (
                  <div className="mt-3 flex h-[200px] w-full items-center justify-center rounded-[16px] bg-grey-500">
                    <span className="text-sm font-medium text-white">Image not found</span>
                  </div>
                )}
              </figure>
            )
          })}
        </div>
      </div>

      {/* Navigation Arrow Controls & Indicators */}
      <div className="mt-2 flex items-center justify-center gap-6">
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous collection item"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-primary bg-surface text-primary shadow-[var(--shadow-e2)] transition-all hover:bg-primary-050 hover:scale-105 active:scale-95"
        >
          <Icon name="arrow_back" className="h-6 w-6" />
        </button>

        {/* Carousel indicators */}
        <div className="flex items-center gap-2">
          {EXAMPLE_CARDS.map((_, i) => {
            const currentCardIndex = ((Math.round(rotation) % total) + total) % total
            const isActive = currentCardIndex === i
            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  let targetDiff = i - currentCardIndex
                  if (targetDiff < -total / 2) targetDiff += total
                  if (targetDiff > total / 2) targetDiff -= total
                  setTargetRotation((r) => r + targetDiff)
                }}
                aria-label={`Go to item ${i + 1}`}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  isActive ? 'w-8 bg-primary' : 'w-2.5 bg-grey-300 hover:bg-grey-500'
                }`}
              />
            )
          })}
        </div>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Next collection item"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-primary bg-surface text-primary shadow-[var(--shadow-e2)] transition-all hover:bg-primary-050 hover:scale-105 active:scale-95"
        >
          <Icon name="arrow_forward" className="h-6 w-6" />
        </button>
      </div>
    </section>
  )
}
