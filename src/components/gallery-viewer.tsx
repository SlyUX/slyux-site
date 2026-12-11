'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { Maximize2, Smartphone } from 'lucide-react'

import { cn } from '@/lib/utils'
import { preloadImage } from '@/components/blind-dialog'
import { PrototypeDialog, type PrototypeLabels } from '@/components/prototype-viewer'
import { returnFocus } from '@/components/return-focus'
import { buttonVariants } from '@/components/ui'
import { useViewer, ViewerDialog, ViewerStage, type GalleryLabels, type Viewer } from '@/components/viewer'
import type { PrototypeView } from '@/lib/prototype'

export type { GalleryLabels }

export interface ViewSlice {
  src: string
  width: number
  height: number
}

export interface GalleryItem {
  key: string
  /** The Sanity image behind it, to match prototype screens. */
  assetRef?: string
  /** The prototype screen this image is, when the case study has a prototype. */
  screen?: number
  alt: string
  caption?: string | null
  /** True when the viewer shows a full-length capture rather than the thumbnail's image. */
  fullPage: boolean
  thumb: { src: string; width: number; height: number }
  /** A small square crop from the top, for the phone tray (see ScreensTray). */
  mini?: string
  /** What the viewer shows: one slice for a plain image, several for a tall page. */
  view: { slices: ViewSlice[]; narrow: boolean; displayWidth: number }
}

/**
 * A gallery's thumbnails plus one viewer for all of them (see ViewerDialog:
 * ← / →, swipe, Escape; only the current item's image loads). With a
 * prototype, its screens open the prototype instead, at that screen, and a
 * "Try the prototype" button starts it from the beginning.
 */
export function GalleryViewer({
  items,
  layout,
  rail = false,
  inSection = false,
  labels,
  prototype,
  prototypeLabels,
}: {
  items: GalleryItem[]
  layout: 'phone' | 'wide'
  /** Compact thumbnails for the side rail. */
  rail?: boolean
  /** In a story section's column, which is narrower than a full row. */
  inSection?: boolean
  labels: GalleryLabels
  prototype?: PrototypeView
  prototypeLabels?: PrototypeLabels
}) {
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([])
  const viewer = useViewer(items.length)
  const proto = useViewer(prototype?.screens.length ?? 0)
  /** What opened the prototype (a thumbnail or the button), to hand focus back on close. */
  const protoOpener = useRef<HTMLElement | null>(null)
  const playable = prototype && prototypeLabels ? { prototype, labels: prototypeLabels } : undefined
  /** The prototype screen a thumbnail opens, if it opens the prototype. */
  const screenSrc = (it: GalleryItem) => (playable && it.screen !== undefined ? playable.prototype.screens[it.screen]?.image.src : undefined)
  const { openAt } = viewer
  const phone = layout === 'phone'
  // On phones, a desktop gallery of two or more becomes one swipe row, the next
  // capture peeking in, instead of a tall stack. Wider screens keep the grid.
  const swipe = !rail && !phone && items.length > 1

  return (
    <>
      {playable && (
        <button
          type="button"
          onClick={(e) => {
            protoOpener.current = e.currentTarget
            proto.openAt(0)
          }}
          onPointerEnter={() => preloadImage(playable.prototype.screens[0]?.image.src)}
          className={cn(buttonVariants({ variant: 'secondary' }), 'mb-8')}
        >
          <Smartphone aria-hidden className="size-4" />
          {playable.labels.open}
        </button>
      )}
      <div
        className={cn(
          rail
            ? phone
              ? 'grid grid-cols-2 gap-3'
              : 'space-y-4'
            : phone
              ? inSection
                ? 'grid grid-cols-2 gap-5 sm:grid-cols-3'
                : 'grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5'
              : swipe
                ? // Phones: a snap-scrolling row bleeding to the screen edges. md+: the two-column grid.
                  '-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 md:items-start md:gap-x-6 md:gap-y-8 md:overflow-visible md:px-0 md:pb-0'
                : // Row-by-row (not masonry) so items read left→right in list order.
                  'grid items-start gap-x-6 gap-y-8 md:grid-cols-2',
        )}
      >
        {items.map((it, i) => (
          // One card, one click target: image, caption label, and the full-page cue.
          <div key={it.key} className={swipe ? 'w-[85%] shrink-0 snap-start md:w-auto' : undefined}>
            <button
              ref={(el) => {
                thumbRefs.current[i] = el
              }}
              type="button"
              onClick={(e) => {
                if (playable && it.screen !== undefined) {
                  protoOpener.current = e.currentTarget
                  proto.openAt(it.screen)
                } else openAt(i)
              }}
              // Loads what the viewer will show first on hover or focus, ahead of its slide.
              onPointerEnter={() => preloadImage(screenSrc(it) ?? it.view.slices[0]?.src)}
              onFocus={() => preloadImage(screenSrc(it) ?? it.view.slices[0]?.src)}
              aria-label={`${playable && it.screen !== undefined ? playable.labels.open : it.fullPage ? labels.fullPage : labels.enlarge}: ${it.caption ? `${it.caption} — ` : ''}${it.alt}`}
              className="group block w-full text-left"
            >
              <Image
                src={it.thumb.src}
                alt=""
                width={it.thumb.width}
                height={it.thumb.height}
                sizes={
                  rail
                    ? phone
                      ? '(max-width: 1024px) 50vw, 140px'
                      : '(max-width: 1024px) 100vw, 300px'
                    : phone
                      ? inSection
                        ? '(max-width: 640px) 50vw, 33vw'
                        : '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw'
                      : inSection
                        ? '(max-width: 768px) 85vw, 33vw'
                        : '(max-width: 768px) 100vw, 50vw'
                }
                className={cn(
                  'bg-paper border-border group-hover:border-primary h-auto w-full border transition-colors',
                  phone ? (rail ? 'rounded-xl shadow-sm' : 'rounded-[1.25rem] shadow-sm') : 'rounded-ui',
                )}
              />
              {it.caption && (
                <span aria-hidden className={cn('text-foreground mt-2 block font-semibold', rail ? 'text-xs' : 'text-sm')}>
                  {it.caption}
                </span>
              )}
              {playable && it.screen !== undefined ? (
                <span
                  aria-hidden
                  className={cn(
                    'text-primary group-hover:text-foreground inline-flex items-center gap-1.5 font-semibold',
                    it.caption ? 'mt-1' : 'mt-2',
                    rail ? 'text-xs' : 'text-sm',
                  )}
                >
                  <Smartphone className="size-3.5" />
                  {playable.labels.open}
                </span>
              ) : it.fullPage && (
                <span
                  aria-hidden
                  className={cn(
                    'text-primary group-hover:text-foreground inline-flex items-center gap-1.5 font-semibold',
                    it.caption ? 'mt-1' : 'mt-2',
                    rail ? 'text-xs' : 'text-sm',
                  )}
                >
                  <Maximize2 className="size-3.5" />
                  {labels.fullPage}
                </span>
              )}
            </button>
          </div>
        ))}
      </div>

      {playable && (
        <PrototypeDialog
          prototype={playable.prototype}
          viewer={proto}
          labels={labels}
          hint={playable.labels.hint}
          onClosed={() => returnFocus(protoOpener.current)}
        />
      )}

      <GalleryDialog items={items} viewer={viewer} labels={labels} onClosed={(i) => returnFocus(thumbRefs.current[i])} />
    </>
  )
}

/** The viewer for a set of gallery items: one at a time, full size, with ← / → and swipe. */
function GalleryDialog({
  items,
  viewer,
  labels,
  onClosed,
}: {
  items: GalleryItem[]
  viewer: Viewer
  labels: GalleryLabels
  onClosed: (index: number) => void
}) {
  const { index } = viewer
  const item = items[index]
  return (
    <ViewerDialog
      viewer={viewer}
      label={item?.alt ?? ''}
      counter={
        <>
          {index + 1} / {items.length}
          {item?.caption && <span aria-hidden> · {item.caption}</span>}
        </>
      }
      srText={`${item?.caption ? `${item.caption} — ` : ''}${item?.alt ?? ''}`}
      labels={labels}
      onClosed={onClosed}
    >
      <ViewerStage
        index={index}
        render={(i, leaving) => {
          const it = items[i]
          return (
            <div
              // The gutter around the image is backdrop: a click there closes (see ViewerDialog).
              data-viewer-backdrop
              // Never wider than the image's real resolution allows, nor the content width.
              style={{ width: it.view.displayWidth }}
              className="mx-auto mb-10 box-content max-w-[calc(100%-2rem)] px-4 sm:max-w-[calc(100%-3rem)] sm:px-6 lg:max-w-6xl"
            >
              <div className="bg-paper rounded-ui overflow-hidden shadow-2xl">
                {it.view.slices.map((slice, si) => (
                  // Plain <img>: slices are pre-sized by Sanity and must stack with no gaps.
                  // A tall page is one image split for delivery, so only the first carries alt text.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={slice.src}
                    src={slice.src}
                    alt={si === 0 && !leaving ? it.alt : ''}
                    width={slice.width}
                    height={slice.height}
                    decoding="async"
                    className="block h-auto w-full"
                  />
                ))}
              </div>
            </div>
          )
        }}
      />
    </ViewerDialog>
  )
}

/**
 * On phones, a case study's galleries sit far down a long story, so a tray
 * across the bottom of the screen shows the first few images and the count,
 * and opens every gallery image in one viewer. When the case study has a
 * clickable prototype, the tray offers that instead: it's the stronger
 * evidence, and its screens are most of the gallery anyway. The tray rises
 * once the reader is past the opening image (`after`) and drops away whenever
 * a gallery or the footer is on screen, where it would only cover what it
 * points to.
 */
export function ScreensTray({
  items,
  label,
  labels,
  after,
  prototype,
}: {
  items: GalleryItem[]
  /** Its text, with {count} filled in. */
  label: string
  labels: GalleryLabels
  /** The id of the element the reader scrolls past before it shows. */
  after: string
  /** The case study's prototype: the tray opens it, with thumbnails of its first screens. */
  prototype?: { view: PrototypeView; labels: PrototypeLabels; minis: string[] }
}) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const viewer = useViewer(items.length)
  const proto = useViewer(prototype?.view.screens.length ?? 0)
  const [past, setPast] = useState(false)
  const [covering, setCovering] = useState(0)

  useEffect(() => {
    // Past the start once it has scrolled above the top of the screen. Read from
    // the scroll position, not an IntersectionObserver: a jump (a link, a restored
    // scroll) can carry the start from below the screen to above it without ever
    // crossing it, and an observer only reports crossings.
    const start = document.getElementById(after)
    let frame = 0
    const update = () => {
      frame = 0
      setPast(!!start && start.getBoundingClientRect().top < 0)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    // Galleries and the footer are tall, so landing on one is always a crossing an observer sees.
    const seen = new Set<Element>()
    const coverObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        // A folded gallery (the "How it started" rail on phones) has no area; it isn't covering anything.
        if (entry.isIntersecting && entry.intersectionRect.height > 0) seen.add(entry.target)
        else seen.delete(entry.target)
      }
      setCovering(seen.size)
    })
    document.querySelectorAll('[data-gallery], footer').forEach((el) => coverObserver.observe(el))
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
      coverObserver.disconnect()
    }
  }, [after])

  if (!items.length && !prototype) return null
  const shown = past && covering === 0
  const minis = (prototype?.minis ?? items.flatMap((it) => (it.mini ? [it.mini] : []))).slice(0, 4)

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (prototype ? proto.openAt(0) : viewer.openAt(0))}
        onPointerEnter={() => preloadImage(prototype ? prototype.view.screens[0]?.image.src : items[0]?.view.slices[0]?.src)}
        // Out of sight, it's out of the tab order and the accessibility tree too.
        inert={!shown}
        aria-hidden={!shown}
        className={cn(
          'bg-background/95 border-border text-foreground fixed inset-x-0 bottom-0 z-40 border-t px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-left backdrop-blur md:hidden',
          'transition-transform duration-200 motion-reduce:transition-none',
          shown ? 'translate-y-0' : 'pointer-events-none translate-y-full',
        )}
      >
        <span className="flex items-center gap-3">
          {minis.length > 0 && (
            <span aria-hidden className="flex -space-x-2">
              {minis.map((src) => (
                <Image key={src} src={src} alt="" width={96} height={96} sizes="48px" className="bg-paper border-background rounded-ui-inner size-12 border-2 object-cover" />
              ))}
            </span>
          )}
          <span className="font-semibold">{prototype ? prototype.labels.open : label.replace('{count}', String(items.length))}</span>
          {prototype ? (
            <Smartphone aria-hidden className="text-primary ml-auto size-5 shrink-0" />
          ) : (
            <Maximize2 aria-hidden className="text-primary ml-auto size-5 shrink-0" />
          )}
        </span>
      </button>
      {prototype ? (
        <PrototypeDialog
          prototype={prototype.view}
          viewer={proto}
          labels={labels}
          hint={prototype.labels.hint}
          onClosed={() => returnFocus(buttonRef.current)}
        />
      ) : (
        <GalleryDialog items={items} viewer={viewer} labels={labels} onClosed={() => returnFocus(buttonRef.current)} />
      )}
    </>
  )
}
