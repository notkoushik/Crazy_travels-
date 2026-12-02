const LEGACY_DEFAULT_DESTINATION_IMAGES = new Set([
  '/catalog-photos/destinations/manali.jpg',
  '/catalog-photos/destinations/kasol.jpg',
  '/catalog-photos/destinations/himalays.jpg',
  '/catalog-photos/destinations/manali-capsule.jpg',
  '/catalog-photos/destinations/kasol-capsule.jpg',
  '/catalog-photos/destinations/shimla-capsule.jpg',
  '/catalog-photos/dal-lake.jpg',
  '/catalog-photos/kerala-houseboat.jpg',
  '/catalog-photos/wayfare-social-himachal.webp',
])

export const CAPSULE_FALLBACK_IMAGES: Record<string, string> = {
  manali: '/catalog-photos/High_quality/Manali/1.avif',
  kasol: '/catalog-photos/High_quality/Manali/9.avif',
  shimla: '/catalog-photos/High_quality/shimla/1.avif',
  kashmir: '/catalog-photos/High_quality/kashmir/1.avif',
  kerala: '/catalog-photos/High_quality/Kerala/1.avif',
}

/**
 * Resolves the homepage Trending Destinations arch image.
 * Admin-uploaded or updated `destination.image` values always take precedence;
 * legacy generic defaults fall back to the curated High_quality AVIF photography.
 */
export function resolveDestinationCardImage(slug: string, image?: string): string {
  const normalizedSlug = slug.toLowerCase().trim()
  const trimmedImage = image?.trim() ?? ''
  if (trimmedImage && !LEGACY_DEFAULT_DESTINATION_IMAGES.has(trimmedImage)) {
    return trimmedImage
  }
  return CAPSULE_FALLBACK_IMAGES[normalizedSlug] || trimmedImage
}
