import sumieBambooUrl from '../assets/sumie-bamboo-waterfall.webp';
import sumieMoonUrl from '../assets/sumie-moon-meadow.webp';
import sumiePineUrl from '../assets/sumie-panorama.webp';
import sumiePlumUrl from '../assets/sumie-plum-bridge.webp';
import sumieSeaCliffUrl from '../assets/sumie-sea-cliff.webp';

/**
 * 5 locally bundled pure-grayscale panoramic Sumi-e paintings (16:9).
 * Only the single randomly rolled WebP is fetched from the static bundle on Result reveal.
 */
export const BACKDROP_GALLERY: readonly string[] = [
  sumiePineUrl,
  sumieBambooUrl,
  sumiePlumUrl,
  sumieSeaCliffUrl,
  sumieMoonUrl,
] as const;

export function pickRandomBackdrop(excludeUrl?: string): string {
  const pool =
    excludeUrl && BACKDROP_GALLERY.length > 1
      ? BACKDROP_GALLERY.filter((url) => url !== excludeUrl)
      : BACKDROP_GALLERY;
  return pool[Math.floor(Math.random() * pool.length)];
}
