import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Trippo — Plan every stop. Split every rupee.',
    short_name: 'Trippo',
    description:
      'Collaborative multi-stop travel itineraries, deterministic minor-unit expense splitting, and UPI settlements.',
    start_url: '/',
    display: 'standalone',
    background_color: '#090a0d',
    theme_color: '#061824',
    icons: [
      {
        src: '/images/trippo-logo.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
