import type { MetadataRoute } from 'next'
import { APP_NAME } from '@/config/app'
import { vi } from '@/i18n/vi'

/** Lets phones put the app on the home screen. Browsers ask for HTTPS (or localhost) before offering it. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_NAME,
    lang: 'vi',
    start_url: '/',
    display: 'standalone',
    description: vi.shell.tagline,
    background_color: '#f5f7fb',
    theme_color: '#ff7a1a',
    icons: [
      { src: '/icons/192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
