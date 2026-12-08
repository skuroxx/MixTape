import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getSeasonalKey() {
  const now = new Date();
  return now.getMonth() === 11 && now.getDate() === 25 ? 'christmas' : 'winter';
}

export async function GET(request) {
  const sp = new URL(request.url).searchParams;
  const cookieStore = await cookies();
  const raw = sp.get('icon') || cookieStore.get('mixtape-icon')?.value || 'season';
  const mode = ['christmas', 'winter', 'classic'].includes(raw) ? raw : getSeasonalKey();

  const colors = {
    christmas: '#07120d',
    winter: '#060c18',
    classic: '#05070a',
  };
  const bg = colors[mode] || colors.winter;

  const manifest = {
    id: '/',
    name: 'MixTape',
    short_name: 'MixTape',
    description: 'Zero-storage music streaming player with Material 3 Haze Glass & synced lyrics',
    start_url: '/?source=pwa',
    scope: '/',
    display: 'standalone',
    display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
    orientation: 'any',
    background_color: bg,
    theme_color: bg,
    categories: ['music', 'entertainment'],
    icons: [
      {
        src: `/icons/${mode}/icon-192.png?v=210`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `/icons/${mode}/icon-512.png?v=210`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `/icons/${mode}/icon-maskable-512.png?v=210`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };

  return NextResponse.json(manifest, {
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'private, no-cache, no-store, max-age=0, must-revalidate',
      'Vary': 'Cookie',
    },
  });
}
