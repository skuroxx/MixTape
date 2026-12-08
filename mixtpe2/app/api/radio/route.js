import { NextResponse } from 'next/server';
import { radio } from '../../../lib/ytm.js';
import { scoreAndRankTracks, cleanIdList, cleanStrList } from '../../../lib/recommend.js';

export const runtime = 'nodejs';
export const maxDuration = 15;

async function scrapeWatchFallback(v) {
  try {
    const url = `https://www.youtube.com/watch?v=${encodeURIComponent(v)}`;
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      signal: AbortSignal.timeout(10000),
    });
    const html = await r.text();
    const match = html.match(/var ytInitialData = ({.*?});<\/script>/s);
    if (!match) return [];
    const data = JSON.parse(match[1]);
    const results = data?.contents?.twoColumnWatchNextResults?.secondaryResults?.secondaryResults?.results || [];
    const tracks = [];
    for (const item of results) {
      const cr = item.compactVideoRenderer;
      if (!cr || !cr.videoId || cr.videoId === v) continue;
      let duration = 0;
      const durText = cr.lengthText?.simpleText || '';
      if (durText) {
        const parts = durText.split(':').map(Number);
        if (parts.length === 3) duration = parts[0] * 3600 + parts[1] * 60 + parts[2];
        else if (parts.length === 2) duration = parts[0] * 60 + parts[1];
      }
      tracks.push({
        id: cr.videoId,
        title: cr.title?.simpleText || '',
        uploader: (cr.longBylineText?.runs?.[0]?.text || '').replace(/ - Topic$/, ''),
        duration,
        thumbnail: (cr.thumbnail?.thumbnails || []).pop()?.url?.replace(/\?.*/, '') || '',
        url: `https://www.youtube.com/watch?v=${cr.videoId}`,
      });
      if (tracks.length >= 25) break;
    }
    return tracks;
  } catch {
    return [];
  }
}

async function buildRadio(params) {
  const v = String(params.v || '').trim();
  if (!v) return [];

  const seeds = cleanIdList(params.seeds, 3).filter((id) => id !== v);
  const favArtists = cleanStrList(params.artists, 5);
  const likedIds = new Set(cleanIdList(params.likedIds, 50));
  const recentIds = new Set(cleanIdList(params.recentIds, 40));
  const skippedIds = new Set(cleanIdList(params.skippedIds, 40));
  const queueIds = new Set(cleanIdList(params.queueIds, 60));
  queueIds.add(v);

  const [primary, ...extraRadios] = await Promise.all([
    radio(v, { limit: 28 }).catch(() => []),
    ...seeds.slice(0, 2).map((s) => radio(s, { limit: 14 }).catch(() => [])),
  ]);

  let primaryTracks = primary.filter((t) => t.id !== v);
  if (primaryTracks.length < 5) {
    const fallback = await scrapeWatchFallback(v);
    if (fallback.length) primaryTracks = fallback;
  }

  const seedRadioHits = new Map();
  primaryTracks.forEach((t, idx) => {
    if (t?.id) seedRadioHits.set(t.id, (seedRadioHits.get(t.id) || 0) + Math.max(0.8, 1.8 - idx * 0.04));
  });
  extraRadios.forEach((list) => {
    (list || []).slice(1).forEach((t, idx) => {
      if (t?.id) seedRadioHits.set(t.id, (seedRadioHits.get(t.id) || 0) + Math.max(0.4, 1.1 - idx * 0.05));
    });
  });

  const candidates = [
    ...primaryTracks.map((t) => ({ ...t, _baseScore: 2.2 })),
    ...extraRadios.flatMap((list) => (list || []).slice(1, 10).map((t) => ({ ...t, _baseScore: 1.0 }))),
  ];

  const ranked = scoreAndRankTracks(candidates, {
    seedRadioHits,
    favArtists,
    likedIds,
    recentIds,
    skippedIds,
    excludeIds: queueIds,
    maxPerArtist: 2,
    limit: 24,
  });

  return ranked.length ? ranked : primaryTracks.slice(0, 24);
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const v = (searchParams.get('v') || '').trim();
  if (!v) return NextResponse.json({ tracks: [] });
  try {
    const tracks = await buildRadio({
      v,
      seeds: searchParams.get('seeds'),
      artists: searchParams.get('artists'),
      skippedIds: searchParams.get('skipped'),
    });
    return NextResponse.json(
      { tracks },
      { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900' } }
    );
  } catch {
    return NextResponse.json({ error: 'Failed to load radio tracks.', tracks: [] }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    if (!body?.v) return NextResponse.json({ tracks: [] });
    const tracks = await buildRadio(body);
    return NextResponse.json({ tracks });
  } catch {
    return NextResponse.json({ error: 'Failed to load radio tracks.', tracks: [] }, { status: 500 });
  }
}
