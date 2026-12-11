import { GalleryViewer, type GalleryItem, type GalleryLabels, type ViewSlice } from '@/components/gallery-viewer'
import type { PrototypeLabels } from '@/components/prototype-viewer'
import { PHONE, type PrototypeView } from '@/lib/prototype'
import { urlFor } from '@/sanity/image'
import type { CaseStudyDetail } from '@/lib/types'

export type GalleryData = NonNullable<CaseStudyDetail['galleries']>[number]
type GalleryImage = NonNullable<GalleryData['images']>[number]
type Size = { width: number; height: number }
type Source = Parameters<typeof urlFor>[0]

/** Tallest slice we request, in output pixels — comfortably under Sanity's 8192px cap. */
const MAX_SLICE = 4000

/**
 * Tall page captures get the same treatment as a "Screen (with full page)":
 * the thumbnail is the first screen, and the viewer shows the whole page.
 * First screens match the capture script's windows (1440 × 900 desktop,
 * 390 × 844 phone); anything no taller than TALL shows whole.
 */
const FIRST_SCREEN = { wide: 900 / 1440, phone: 844 / 390 }
const TALL = { wide: 1, phone: 2.4 }

const hasSize = (s: { width?: number | null; height?: number | null } | null | undefined): s is Size =>
  !!s?.width && !!s?.height

/**
 * Stacked WebP slices of an image for the viewer, plus the width it displays
 * at. Sanity crops each region (`rect`) at full resolution, then resizes it,
 * so a 27,000px page capture stays sharp.
 *
 *  - Phone galleries: every screen opens at an iPhone's width (393pt),
 *    whatever its resolution, so 1×, 2×, and 3× captures match. Served at 2×.
 *  - Other phone-width sources (≤1000px): served up to 780px. Retina captures
 *    (≥700px) display at half size, and 1× screens at their native size.
 *  - Wider sources: served up to 2304px (retina at the 1152px content width)
 *    and displayed no wider than 1152px or their own width.
 */
function slices(source: Source, size: Size, phone: boolean): GalleryItem['view'] {
  const narrow = phone || size.width <= 1000
  const outWidth = Math.min(phone ? PHONE.width * 2 : narrow ? 780 : 2304, size.width)
  const displayWidth = phone
    ? PHONE.width
    : narrow
      ? size.width >= 700 ? Math.round(outWidth / 2) : outWidth
      : Math.min(1152, size.width >= 2000 ? Math.round(size.width / 2) : size.width)
  const scale = outWidth / size.width
  const step = Math.floor(MAX_SLICE / scale)
  const out: ViewSlice[] = []
  for (let y = 0; y < size.height; y += step) {
    const h = Math.min(step, size.height - y)
    out.push({
      src: urlFor(source).rect(0, y, size.width, h).width(outWidth).format('webp').quality(75).url(),
      width: outWidth,
      height: Math.round(h * scale),
    })
  }
  return { slices: out, narrow, displayWidth }
}

function toItem(img: GalleryImage, phone: boolean, rail: boolean, fallbackAlt: string): GalleryItem | undefined {
  if (!img.asset || !hasSize(img.size)) return undefined
  // Never ask for more pixels than the source has.
  const thumbWidth = Math.min(rail ? 600 : phone ? 600 : 1400, img.size.width)
  const full = 'fullPage' in img && img.fullPage?.asset && hasSize(img.fullPageSize) ? img.fullPage : undefined
  const shape = phone ? 'phone' : 'wide'
  const foldHeight =
    !full && img.size.height / img.size.width > TALL[shape]
      ? Math.round(img.size.width * FIRST_SCREEN[shape])
      : undefined
  const thumbSource = foldHeight ? urlFor(img).rect(0, 0, img.size.width, foldHeight) : urlFor(img)
  return {
    key: img._key,
    assetRef: img.asset._ref,
    alt: img.alt || fallbackAlt,
    caption: img.caption,
    fullPage: !!full || !!foldHeight,
    mini: thumbSource.width(192).height(192).fit('crop').crop('top').url(),
    thumb: {
      src: thumbSource.width(thumbWidth).url(),
      width: thumbWidth,
      height: Math.round((thumbWidth * (foldHeight ?? img.size.height)) / img.size.width),
    },
    view: full ? slices(full, img.fullPageSize as Size, phone) : slices(img, img.size, phone),
  }
}

/** A gallery's images as viewer items; with a prototype, its screens are marked so they open it. */
export function galleryItems(gallery: GalleryData, { rail = false, prototype }: { rail?: boolean; prototype?: PrototypeView } = {}): GalleryItem[] {
  const phone = gallery.layout === 'phone'
  return (gallery.images ?? []).flatMap((img) => {
    const item = toItem(img, phone, rail, gallery.heading)
    if (!item) return []
    const screen = prototype?.screens.findIndex((s) => s.assetRef === item.assetRef) ?? -1
    return [screen >= 0 ? { ...item, screen } : item]
  })
}

/**
 * A titled group of images in a case study. The page decides placement:
 *
 *  - Full rows (the new design): `phone` is an even grid of app screens;
 *    `wide` is a two-column grid (row order) for desktop captures, wireframes, personas.
 *  - `rail` (the current state, beside the story): compact — desktop captures
 *    stack in one column, phone screens sit two across.
 *  - `inSection` (under a story section's text): the full-row layouts at the
 *    column's width, with a subheading under the section's.
 *
 * Every thumbnail opens the shared viewer, where ← / → or a swipe steps through
 * the group.
 *
 * Galleries render inside a GalleryStack, which spaces them and, on phones,
 * moves mobile galleries ahead of desktop ones.
 */
/**
 * A column of galleries. On phones, mobile galleries come first (each Gallery
 * carries its own order); wider screens keep the order they were written in.
 * The reorder is visual only: screen readers and Tab follow the written order,
 * which is fine because each gallery stands on its own.
 */
export function GalleryStack({ rail = false, children }: { rail?: boolean; children: React.ReactNode }) {
  return <div className={rail ? 'flex flex-col gap-8' : 'flex flex-col gap-16'}>{children}</div>
}

export function Gallery({
  gallery,
  id,
  labels,
  rail = false,
  inSection = false,
  headingAs = 'h2',
  prototype,
  prototypeLabels,
}: {
  gallery: GalleryData
  id: string
  labels: GalleryLabels
  rail?: boolean
  /** Under a story section's text; its heading is an h3 under the section's h2. */
  inSection?: boolean
  /** Inside the "How it started…" rail: a subheading, or none when it's the rail's only gallery. */
  headingAs?: 'h2' | 'h3' | 'none'
  /** The case study's prototype: images that are one of its screens open it there. */
  prototype?: PrototypeView
  prototypeLabels?: PrototypeLabels
}) {
  const phone = gallery.layout === 'phone'
  const items = galleryItems(gallery, { rail, prototype })
  if (!items.length) return null
  // Only a gallery showing the prototype's screens gets its button and viewer.
  const playable = items.some((it) => it.screen !== undefined) ? prototype : undefined

  return (
    <section
      aria-labelledby={headingAs === 'none' ? undefined : id}
      aria-label={headingAs === 'none' ? gallery.heading : undefined}
      // Phones show mobile galleries first (see the page's gallery stack); wider screens keep the authored order.
      className={phone ? 'max-md:-order-1' : undefined}
      // Where the screens tray drops away (see ScreensTray).
      data-gallery
    >
      {inSection ? (
        <h3 id={id} className="text-xl font-semibold">
          {gallery.heading}
        </h3>
      ) : headingAs === 'h3' ? (
        <h3 id={id} className="text-foreground text-sm font-semibold">
          {gallery.heading}
        </h3>
      ) : headingAs === 'h2' ? (
        <h2 id={id} className={rail ? 'text-heading text-lg font-semibold' : 'font-display text-3xl font-semibold'}>
          {gallery.heading}
        </h2>
      ) : null}
      {gallery.intro && <p className={rail ? 'text-muted-foreground mt-1 text-sm' : 'text-muted-foreground mt-2'}>{gallery.intro}</p>}
      <div className={rail ? 'mt-4' : inSection ? 'mt-6' : 'mt-10'}>
        <GalleryViewer
          items={items}
          layout={phone ? 'phone' : 'wide'}
          rail={rail}
          inSection={inSection}
          labels={labels}
          prototype={playable}
          prototypeLabels={prototypeLabels}
        />
      </div>
    </section>
  )
}
