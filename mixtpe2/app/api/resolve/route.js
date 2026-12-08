import { NextResponse } from 'next/server';
import { searchSongs, radio } from '../../../lib/ytm.js';
import { getHQArtwork } from '../../../lib/artwork.js';

export const runtime = 'nodejs';
export const maxDuration = 12;

function extractYtId(url) {
  const m = String(url || '').match(/(?:[?&]v=|youtu\.be\/|embed\/|shorts\/|\/v\/)([\w-]{11})/);
  return m ? m[1] : '';
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const url = (searchParams.get('url') || '').trim();
  if (!url) return NextResponse.json({ error: 'Missing url' }, { status: 400 });

  try {
    // 1. Spotify single track URL -> resolve via Spotify embed JSON + YTM search
    const spTrack = url.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?track\/([A-Za-z0-9]+)/i);
    if (spTrack) {
      const r = await fetch(`https://open.spotify.com/embed/track/${spTrack[1]}`, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(8000),
      });
      const html = await r.text();
      const dm = html.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s);
      if (dm) {
        const ent = JSON.parse(dm[1])?.props?.pageProps?.state?.data?.entity;
        const title = ent?.name || ent?.title || '';
        const artist = (ent?.artists || []).map((a) => a.name).join(', ') || ent?.subtitle || '';
        if (title) {
          const hits = await searchSongs(`${title} ${artist}`.trim(), { limit: 3 });
          if (hits[0]) {
            return NextResponse.json({ track: hits[0] });
          }
        }
      }
      return NextResponse.json({ error: 'Could not resolve that Spotify track link.' }, { status: 404 });
    }

    // 2. YouTube / YouTube Music track URL
    const vid = extractYtId(url);
    if (!vid) {
      return NextResponse.json({ error: 'Paste a valid YouTube, YouTube Music, or Spotify track link.' }, { status: 400 });
    }

    // Try radio(vid)[0] first (gives clean YTM metadata + square cover)
    const rad = await radio(vid, { limit: 2 }).catch(() => []);
    if (rad[0] && rad[0].id === vid) {
      return NextResponse.json({ track: rad[0] });
    }

    // Fallback: YouTube oEmbed + HQ artwork
    const oeRes = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${vid}`)}&format=json`, {
      signal: AbortSignal.timeout(6000),
    }).catch(() => null);
    if (oeRes && oeRes.ok) {
      const oe = await oeRes.json();
      const title = oe.title || 'YouTube Track';
      const uploader = String(oe.author_name || '').replace(/ - Topic$/i, '').trim();
      const thumbnail = await getHQArtwork(title, uploader, oe.thumbnail_url || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`);
      return NextResponse.json({
        track: {
          id: vid,
          title,
          uploader,
          duration: 0,
          thumbnail,
          url: `https://www.youtube.com/watch?v=${vid}`,
        },
      });
    }

    return NextResponse.json({
      track: {
        id: vid,
        title: `Track (${vid})`,
        uploader: '',
        duration: 0,
        thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
        url: `https://www.youtube.com/watch?v=${vid}`,
      },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to resolve track link.' }, { status: 500 });
  }
}
