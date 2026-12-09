import { NextResponse } from 'next/server';
import { searchSongs, searchArtists, radio } from '../../../lib/ytm.js';
import {
  primaryArtist,
  normalizeKey,
  isTrackDurationOk,
  scoreAndRankTracks,
  discoverRelatedArtists,
  cleanIdList,
  cleanStrList,
} from '../../../lib/recommend.js';

export const runtime = 'nodejs';
export const maxDuration = 20;

const HOME_CACHE = new Map();
const HOME_INFLIGHT = new Map();
const HOME_TTL_MS = 10 * 60_000;

function moment(h) {
  if (h >= 5 && h < 11) return { sub: 'Start your day', title: 'Morning boost', mixName: 'Get Up! Mix', q: 'morning feel good songs' };
  if (h >= 11 && h < 17) return { sub: 'Keep the momentum', title: 'Daytime energy', mixName: 'Energy Mix', q: 'upbeat focus songs' };
  if (h >= 17 && h < 22) return { sub: 'Wind down', title: 'Evening chill', mixName: 'Chill Mix', q: 'evening chill songs' };
  return { sub: 'Late night', title: 'After hours', mixName: 'Late Night Mix', q: 'late night lofi songs' };
}

async function buildHomeFeed(params) {
  const gl = /^[a-z]{2}$/i.test(params.gl || '') ? params.gl.toUpperCase() : 'US';
  const hour = Math.min(23, Math.max(0, parseInt(params.h ?? '12', 10) || 12));
  const seeds = cleanIdList(params.seeds, 4);
  const favArtists = cleanStrList(params.artists, 5);
  const genres = cleanStrList(params.genres, 3);
  const recentIds = new Set(cleanIdList(params.recentIds, 40));
  const likedIds = new Set(cleanIdList(params.likedIds, 50));
  const skippedIds = new Set(cleanIdList(params.skippedIds, 40));

  const region = (() => {
    try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(gl); } catch { return ''; }
  })();
  const mo = moment(hour);
  const year = new Date().getFullYear();
  const opt = { gl, limit: 16 };

  const primaryGenreQuery = genres[0] ? `${genres[0]} hits songs` : 'chill vibes songs';
  const secondaryGenreQuery = genres[1] ? `${genres[1]} songs` : 'deep focus instrumental lo-fi';

  const [seedRadios, artistSets, artistProfiles, trending, mood, fresh, hits, chill, focus] = await Promise.all([
    Promise.all(seeds.map((id) => radio(id, { gl, limit: 20 }))),
    Promise.all(favArtists.slice(0, 4).map((a) => searchSongs(a, opt))),
    Promise.all(favArtists.slice(0, 5).map((a) => searchArtists(a, { limit: 3, gl }))),
    searchSongs('trending songs', opt),
    searchSongs(mo.q, opt),
    searchSongs('new songs this week', opt),
    searchSongs(`top hits ${year}`, opt),
    searchSongs(primaryGenreQuery, opt),
    searchSongs(secondaryGenreQuery, opt),
  ]);

  // Build collaborative-filtering hit counter across seed radios
  const seedRadioHits = new Map();
  seedRadios.forEach((r) => {
    (r || []).slice(1).forEach((t, idx) => {
      if (!t?.id) return;
      const posBonus = Math.max(0.4, 1.4 - idx * 0.05);
      seedRadioHits.set(t.id, (seedRadioHits.get(t.id) || 0) + posBonus);
    });
  });

  const sharedUsed = new Set();
  const takeShelf = (pool, opts = {}) => {
    const ranked = scoreAndRankTracks(pool, {
      seedRadioHits,
      favArtists,
      likedIds,
      recentIds,
      skippedIds,
      excludeIds: opts.allowOverlap ? new Set() : sharedUsed,
      excludeRecent: !!opts.excludeRecent,
      excludeLiked: !!opts.excludeLiked,
      boostDiscovery: !!opts.boostDiscovery,
      maxPerArtist: opts.maxPerArtist || 2,
      limit: opts.limit || 14,
    });
    if (ranked.length < (opts.min || 4)) return [];
    if (!opts.allowOverlap) ranked.forEach((t) => sharedUsed.add(t.id));
    return ranked;
  };

  const shelves = [];
  const add = (kind, title, subtitle, tracks) => {
    if (tracks.length) shelves.push({ kind, title, subtitle, tracks });
  };

  const hasPersonalization = seeds.length > 0 || favArtists.length > 0;

  // 1. Quick picks: Collaborative-filtering weighted blend across user's seeds + favorite artists
  const quickPool = [
    ...seedRadios.flatMap((r) => (r || []).slice(1, 12).map((t) => ({ ...t, _baseScore: 2.2 }))),
    ...artistSets.flatMap((a) => (a || []).slice(0, 5).map((t) => ({ ...t, _baseScore: 1.5 }))),
    ...trending.slice(0, 8).map((t) => ({ ...t, _baseScore: hasPersonalization ? 0.2 : 1.5 })),
  ];
  add(
    'list',
    'Quick picks',
    hasPersonalization ? 'Picked for your listening taste' : 'Start radio from a song',
    takeShelf(quickPool, { limit: 16, maxPerArtist: 2, min: 4 })
  );

  // 2. Made for You / Curated Mixes (Spotify Daily Mix + Apple Music Mood Mixes + Discovery)
  const curatedPlaylists = [];
  const usedMixTrackIds = new Set();
  const usedMixThumbs = new Set();
  const isSquareArt = (u) => /googleusercontent\.com|ggpht\.com|mzstatic\.com/i.test(u || '');
  const pushPl = (id, name, subtitle, pool, opts = {}) => {
    const tracks = scoreAndRankTracks(pool, {
      seedRadioHits,
      favArtists: opts.favArtists || favArtists,
      likedIds,
      recentIds,
      skippedIds,
      excludeIds: opts.excludeIds,
      excludeRecent: !!opts.excludeRecent,
      excludeLiked: !!opts.excludeLiked,
      boostDiscovery: !!opts.boostDiscovery,
      maxPerArtist: opts.maxPerArtist || 2,
      limit: 22,
    });
    if (tracks.length >= 4) {
      // Ensure every playlist on "Made for you" has a distinct lead cover artwork (prefer square art)
      let coverIdx = tracks.findIndex((t) => t.thumbnail && !usedMixTrackIds.has(t.id) && !usedMixThumbs.has(t.thumbnail) && isSquareArt(t.thumbnail));
      if (coverIdx < 0) coverIdx = tracks.findIndex((t) => t.thumbnail && !usedMixTrackIds.has(t.id) && !usedMixThumbs.has(t.thumbnail));
      if (coverIdx > 0) {
        const [picked] = tracks.splice(coverIdx, 1);
        tracks.unshift(picked);
      }
      if (tracks[0]?.id) usedMixTrackIds.add(tracks[0].id);
      if (tracks[0]?.thumbnail) usedMixThumbs.add(tracks[0].thumbnail);
      curatedPlaylists.push({ id, name, subtitle, thumbnail: tracks[0].thumbnail || '', tracks });
    }
  };

  if (hasPersonalization) {
    // Daily Mix 1: Core favorites + closest radio neighbors
    const mix1Pool = [
      ...seedRadios.slice(0, 2).flatMap((r) => (r || []).slice(1, 12).map((t) => ({ ...t, _baseScore: 2.0 }))),
      ...artistSets.slice(0, 2).flatMap((a) => (a || []).slice(0, 8).map((t) => ({ ...t, _baseScore: 2.2 }))),
    ];
    const mix1Artists = favArtists.slice(0, 3).join(', ');
    pushPl('mix_daily_1', 'Daily Mix 1', mix1Artists ? `${mix1Artists} & more` : 'Based on your recent listens', mix1Pool);

    // Daily Mix 2: Secondary artists + deeper seed radios (diversified lead & cover)
    const mix1TopIds = new Set((curatedPlaylists[0]?.tracks || []).slice(0, 5).map((t) => t.id));
    const mix2Fav = favArtists.length > 2 ? [...favArtists.slice(2), ...favArtists.slice(0, 2)] : favArtists.slice().reverse();
    const mix2Pool = [
      ...artistSets.slice(2).flatMap((a) => (a || []).slice(0, 10).map((t) => ({ ...t, _baseScore: 2.6 }))),
      ...seedRadios.slice(1).flatMap((r) => (r || []).slice(2, 16).map((t) => ({ ...t, _baseScore: 1.9 }))),
      ...chill.slice(0, 10).map((t) => ({ ...t, _baseScore: 1.3 })),
    ];
    const mix2Sub = favArtists.length > 2
      ? `${favArtists.slice(2, 4).join(', ')} & similar`
      : (genres[0] ? `${genres[0]} & fresh cuts` : 'Your second vibe cluster');
    pushPl('mix_daily_2', 'Daily Mix 2', mix2Sub, mix2Pool, {
      favArtists: mix2Fav,
      excludeIds: mix1TopIds,
    });

    // Discovery Mix: New tracks from radio neighbors you haven't saved or recently played
    const discoverPool = [
      ...seedRadios.flatMap((r) => (r || []).slice(2, 18).map((t) => ({ ...t, _baseScore: 2.5 }))),
      ...fresh.map((t) => ({ ...t, _baseScore: 1.4 })),
    ];
    pushPl('mix_discover', 'Discovery Mix', 'New tracks matched to your taste', discoverPool, {
      excludeRecent: true,
      excludeLiked: true,
      boostDiscovery: true,
      maxPerArtist: 1,
    });
  }

  if (favArtists.length >= 1 && artistSets[0]?.length) {
    pushPl('mix_artist_radio', `${favArtists[0]} Radio`, 'Top tracks & similar artists', [
      ...artistSets[0].slice(0, 10).map((t) => ({ ...t, _baseScore: 2.5 })),
      ...(seedRadios[0] ? seedRadios[0].slice(1, 12).map((t) => ({ ...t, _baseScore: 1.8 })) : []),
    ], { maxPerArtist: 3 });
  }

  pushPl('mix_moment', mo.mixName, `${mo.sub} • Personalized mix`, [
    ...mood.map((t) => ({ ...t, _baseScore: 1.8 })),
    ...seedRadios.slice(0, 1).flatMap((r) => (r || []).slice(1, 8).map((t) => ({ ...t, _baseScore: 1.4 }))),
    ...chill.slice(0, 6).map((t) => ({ ...t, _baseScore: 1.0 })),
  ]);

  pushPl('mix_fresh', 'Fresh Finds', `New releases • ${year}`, fresh.map((t) => ({ ...t, _baseScore: 1.6 })));
  pushPl('mix_hits', region ? `${region} Top Hits` : `Top Hits ${year}`, 'Most played right now', [
    ...hits.map((t) => ({ ...t, _baseScore: 1.6 })),
    ...trending.slice(0, 8).map((t) => ({ ...t, _baseScore: 1.3 })),
  ]);
  pushPl('mix_focus', genres[1] ? `${genres[1]} Mix` : 'Focus & Flow', 'Deep work & late-night sessions', [
    ...focus.map((t) => ({ ...t, _baseScore: 1.7 })),
    ...chill.slice(0, 6).map((t) => ({ ...t, _baseScore: 1.1 })),
  ]);

  if (curatedPlaylists.length) {
    shelves.push({
      kind: 'playlists',
      title: hasPersonalization ? 'Made for you' : 'Featured playlists',
      subtitle: hasPersonalization ? 'Personalized Spotify & Apple Music-style mixes' : 'Curated playlists',
      tracks: curatedPlaylists,
    });
  }

  // 3. Seed radios: "Because you listened to X"
  seedRadios.forEach((r, i) => {
    if (!r || r.length < 3) return;
    const seed = r[0];
    if (!seed) return;
    const label = i === 0 ? 'Because you listened to' : 'More like';
    add('cards', seed.title, label, takeShelf(r.slice(1).map((t) => ({ ...t, _baseScore: 2.0 })), { limit: 14, maxPerArtist: 2 }));
  });

  // 4. Moment + Top artists + Genre/Charts shelves
  add('cards', mo.title, mo.sub, takeShelf(mood, { limit: 14 }));
  favArtists.slice(0, 2).forEach((a, i) => {
    add('cards', a, 'More from your top artist', takeShelf(artistSets[i] || [], { limit: 14, maxPerArtist: 6 }));
  });
  add('cards', region ? `Trending in ${region}` : 'Trending now', 'Charts', takeShelf(trending, { limit: 14 }));
  add('cards', 'New releases', 'Fresh this week', takeShelf(fresh, { limit: 14 }));
  add('cards', `Top hits ${year}`, 'Everyone is playing', takeShelf(hits, { limit: 14 }));
  add('cards', genres[0] ? `${genres[0]} Vibes` : 'Chill', genres[0] ? 'From your favorite genres' : 'Slow it down', takeShelf(chill, { limit: 14 }));

  // 5. Artist shelves: Your Favorite Artists + Similar Artists You Might Like
  const pickArtistProfileThumb = (name, profiles) => {
    const k = normalizeKey(name);
    const exact = (profiles || []).find((p) => normalizeKey(p.name) === k && isSquareArt(p.thumbnail));
    if (exact) return exact.thumbnail;
    const anyEq = (profiles || []).find((p) => normalizeKey(p.name) === k && p.thumbnail);
    if (anyEq) return anyEq.thumbnail;
    const sq = (profiles || []).find((p) => isSquareArt(p.thumbnail));
    return sq ? sq.thumbnail : (profiles?.[0]?.thumbnail || '');
  };
  const pickBestTrackThumbForArtist = (name, list) => {
    const k = normalizeKey(name);
    const match = (list || []).filter((t) => t?.thumbnail && normalizeKey(primaryArtist(t.uploader)) === k);
    return (match.find((t) => isSquareArt(t.thumbnail)) || match[0] || {}).thumbnail || '';
  };

  const counts = new Map();
  favArtists.forEach((name, idx) => {
    const profileThumb = pickArtistProfileThumb(name, artistProfiles[idx]);
    const trackThumb = pickBestTrackThumbForArtist(name, artistSets[idx]);
    const thumb = profileThumb || trackThumb || '';
    counts.set(name.toLowerCase(), { name, thumbnail: thumb, hasOfficial: !!profileThumb, n: 100 - idx });
  });
  for (const s of shelves) {
    if (s.kind === 'playlists' || s.kind === 'artists') continue;
    for (const t of s.tracks) {
      if (!isTrackDurationOk(t)) continue;
      const name = primaryArtist(t.uploader);
      if (!name || /various/i.test(name)) continue;
      const key = name.toLowerCase();
      const e = counts.get(key) || { name, thumbnail: isSquareArt(t.thumbnail) ? t.thumbnail : '', hasOfficial: false, n: 0 };
      e.n++;
      if (!e.hasOfficial && !isSquareArt(e.thumbnail) && isSquareArt(t.thumbnail)) e.thumbnail = t.thumbnail;
      else if (!e.thumbnail && t.thumbnail) e.thumbnail = t.thumbnail;
      counts.set(key, e);
    }
  }

  const artistsRaw = [...counts.values()]
    .sort((a, b) => b.n - a.n)
    .slice(0, 14);
  const relatedRaw = discoverRelatedArtists(seedRadios, favArtists, { limit: 12 });

  // Hydrate missing official artist portraits in parallel (cached 12h per artist)
  const needProfiles = [
    ...artistsRaw.slice(0, 10).filter((a) => !a.hasOfficial),
    ...relatedRaw.slice(0, 6),
  ];
  if (needProfiles.length) {
    const extraProfiles = await Promise.all(needProfiles.map((a) => searchArtists(a.name, { limit: 2, gl })));
    needProfiles.forEach((a, i) => {
      const pt = pickArtistProfileThumb(a.name, extraProfiles[i]);
      if (pt) { a.thumbnail = pt; a.hasOfficial = true; }
    });
  }

  const artists = artistsRaw.filter((a) => a.thumbnail).map(({ name, thumbnail }) => ({ name, thumbnail }));
  if (artists.length >= 4) {
    shelves.splice(Math.min(2, shelves.length), 0, {
      kind: 'artists',
      title: favArtists.length ? 'Your favorite artists' : 'Artists for you',
      subtitle: 'Tap to explore top songs & albums',
      tracks: artists,
    });
  }

  const related = relatedRaw.filter((a) => a.thumbnail).map(({ name, thumbnail }) => ({ name, thumbnail }));
  if (related.length >= 4) {
    shelves.push({
      kind: 'artists',
      title: favArtists.length ? `Similar to ${favArtists[0]}` : 'Discover artists',
      subtitle: 'Co-occurring in your taste graph',
      tracks: related,
    });
  }

  return shelves;
}

async function getCachedHomeFeed(params) {
  const gl = /^[a-z]{2}$/i.test(params?.gl || '') ? params.gl.toUpperCase() : 'US';
  const hour = Math.min(23, Math.max(0, parseInt(params?.h ?? '12', 10) || 12));
  const hasUser = cleanIdList(params?.seeds, 1).length || cleanStrList(params?.artists, 1).length ||
    cleanStrList(params?.genres, 1).length || cleanIdList(params?.recentIds, 1).length ||
    cleanIdList(params?.likedIds, 1).length;
  if (hasUser) return buildHomeFeed(params);

  const key = `${gl}:${Math.floor(hour / 4)}`;
  const now = Date.now();
  const hit = HOME_CACHE.get(key);
  if (hit && now - hit.t < HOME_TTL_MS) return hit.shelves;
  if (HOME_INFLIGHT.has(key)) return HOME_INFLIGHT.get(key);

  const p = buildHomeFeed({ gl, h: hour })
    .then((shelves) => {
      if (shelves.length) {
        if (HOME_CACHE.size > 24) HOME_CACHE.clear();
        HOME_CACHE.set(key, { t: Date.now(), shelves });
      }
      return shelves;
    })
    .finally(() => HOME_INFLIGHT.delete(key));
  HOME_INFLIGHT.set(key, p);
  return p;
}

export async function GET(request) {
  const sp = new URL(request.url).searchParams;
  try {
    const shelves = await getCachedHomeFeed({
      gl: sp.get('gl'),
      h: sp.get('h'),
      seeds: sp.get('seeds'),
      artists: sp.get('artists'),
      genres: sp.get('genres'),
      recentIds: sp.get('recent'),
      likedIds: sp.get('liked'),
      skippedIds: sp.get('skipped'),
    });
    return NextResponse.json(
      { sections: shelves },
      { headers: { 'Cache-Control': 'public, s-maxage=180, stale-while-revalidate=600' } }
    );
  } catch {
    return NextResponse.json({ error: 'Failed to load home feed.', sections: [] }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const shelves = await getCachedHomeFeed(body || {});
    return NextResponse.json({ sections: shelves });
  } catch {
    return NextResponse.json({ error: 'Failed to load home feed.', sections: [] }, { status: 500 });
  }
}
