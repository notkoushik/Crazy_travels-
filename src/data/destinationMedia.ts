const LEGACY_DEFAULT_DESTINATION_IMAGES = new Set([
  '/catalog-photos/destinations/manali.jpg',
  '/catalog-photos/destinations/kasol.jpg',
  '/catalog-photos/destinations/himalays.jpg',
  '/catalog-photos/wayfare-social-himachal.webp',
])

export const CAPSULE_FALLBACK_IMAGES: Record<string, string> = {
  manali: '/catalog-photos/destinations/manali-capsule.jpg',
  kasol: '/catalog-photos/destinations/kasol-capsule.jpg',
  shimla: '/catalog-photos/destinations/shimla-capsule.jpg',
  kashmir: '/catalog-photos/dal-lake.jpg',
  kerala: '/catalog-photos/kerala-houseboat.jpg',
}

/**
 * Resolves the homepage Trending Destinations arch image.
 * Admin-uploaded or updated `destination.image` values always take precedence;
 * legacy generic defaults fall back to the curated vertical capsule artwork.
 */
export function resolveDestinationCardImage(slug: string, image?: string): string {
  const normalizedSlug = slug.toLowerCase().trim()
  const trimmedImage = image?.trim() ?? ''
  if (trimmedImage && !LEGACY_DEFAULT_DESTINATION_IMAGES.has(trimmedImage)) {
    return trimmedImage
  }
  return CAPSULE_FALLBACK_IMAGES[normalizedSlug] || trimmedImage
}
