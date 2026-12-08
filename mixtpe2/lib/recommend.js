// Shared collaborative-filtering, affinity scoring, and diversity reranking engine
// modeled after Spotify & Apple Music recommendation pipelines.

const YT_ID_RE = /^[\w-]{11}$/;

export function primaryArtist(s) {
  return String(s || '')
    .split(/,|&| feat\.?| ft\.?| x | with /i)[0]
    .replace(/\s*-\s*topic$/i, '')
    .trim();
}

export function normalizeKey(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function isTrackDurationOk(t) {
  return !t?.duration || (t.duration >= 45 && t.duration <= 720);
}

/**
 * Interleaves tracks so no single artist dominates consecutive slots
 * and caps total tracks per artist inside a curated shelf/mix.
 */
export function interleaveByArtist(tracks, { maxPerArtist = 2, limit = 20 } = {}) {
  const pool = tracks.slice();
  const out = [];
  const artistCounts = new Map();
  let lastArtist = '';

  while (pool.length && out.length < limit) {
    let pickIdx = -1;
    for (let i = 0; i < pool.length; i++) {
      const a = normalizeKey(primaryArtist(pool[i].uploader)) || 'unknown';
      const cnt = artistCounts.get(a) || 0;
      if (cnt >= maxPerArtist) continue;
      if (a !== lastArtist) {
        pickIdx = i;
        break;
      }
      if (pickIdx < 0) pickIdx = i;
    }
    if (pickIdx < 0) break;
    const [picked] = pool.splice(pickIdx, 1);
    const a = normalizeKey(primaryArtist(picked.uploader)) || 'unknown';
    artistCounts.set(a, (artistCounts.get(a) || 0) + 1);
    lastArtist = a;
    out.push(picked);
  }
  return out;
}

/**
 * Scores and ranks candidate tracks against the user's taste profile.
 */
export function scoreAndRankTracks(candidates, opts = {}) {
  const {
    seedRadioHits = new Map(), // videoId -> number of seed radios it appeared in
    favArtists = [],           // ordered list (highest affinity first)
    likedIds = new Set(),
    recentIds = new Set(),
    skippedIds = new Set(),
    excludeIds = new Set(),
    excludeRecent = false,
    excludeLiked = false,
    boostDiscovery = false,
    maxPerArtist = 2,
    limit = 18,
  } = opts;

  const artistWeight = new Map();
  favArtists.forEach((a, idx) => {
    const k = normalizeKey(primaryArtist(a));
    if (k) artistWeight.set(k, Math.max(0.6, 3.2 - idx * 0.45));
  });

  const bestById = new Map();
  for (const raw of candidates) {
    if (!raw?.id || !YT_ID_RE.test(raw.id) || !isTrackDurationOk(raw)) continue;
    if (excludeIds.has(raw.id) || skippedIds.has(raw.id)) continue;
    if (excludeRecent && recentIds.has(raw.id)) continue;
    if (excludeLiked && likedIds.has(raw.id)) continue;

    const existing = bestById.get(raw.id);
    const aKey = normalizeKey(primaryArtist(raw.uploader));
    let score = raw._baseScore || 0;

    // Collaborative filtering signal: appears across multiple seed radios
    const radioHits = seedRadioHits.get(raw.id) || 0;
    score += radioHits * 2.8;

    // Artist affinity signal
    const aw = artistWeight.get(aKey) || 0;
    score += aw;

    // Liked & recency signals
    if (likedIds.has(raw.id)) {
      score += boostDiscovery ? -2.0 : 1.6;
    }
    if (recentIds.has(raw.id)) {
      score += boostDiscovery ? -4.0 : -0.9;
    } else if (boostDiscovery) {
      score += 1.4;
    }

    // Prefer tracks with proper square/high-res artwork
    if (raw.thumbnail && /googleusercontent|ggpht/.test(raw.thumbnail)) score += 0.4;

    // Tiny deterministic tie-breaker based on track id so repeated refreshes stay fresh without chaos
    if (!existing || score > existing.score) {
      bestById.set(raw.id, { track: raw, score });
    }
  }

  const sorted = [...bestById.values()]
    .sort((a, b) => b.score - a.score)
    .map((x) => x.track);

  return interleaveByArtist(sorted, { maxPerArtist, limit });
}

/**
 * Finds related artists that co-occur in the user's seed radios
 * but aren't already in their top explicit favorite artists.
 */
export function discoverRelatedArtists(radioSets, favArtists = [], { limit = 12 } = {}) {
  const favSet = new Set(favArtists.map((a) => normalizeKey(primaryArtist(a))).filter(Boolean));
  const counts = new Map();

  for (const list of radioSets) {
    for (const t of list || []) {
      const name = primaryArtist(t?.uploader);
      const key = normalizeKey(name);
      if (!key || key === 'various artists' || favSet.has(key)) continue;
      const entry = counts.get(key) || { name, thumbnail: t.thumbnail || '', score: 0 };
      entry.score += 1;
      if (!entry.thumbnail && t.thumbnail) entry.thumbnail = t.thumbnail;
      counts.set(key, entry);
    }
  }

  return [...counts.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ name, thumbnail }) => ({ name, thumbnail }));
}

export function cleanIdList(val, max = 40) {
  const arr = Array.isArray(val) ? val : String(val || '').split(',');
  return [...new Set(arr.map((s) => String(s || '').trim()).filter((id) => YT_ID_RE.test(id)))].slice(0, max);
}

export function cleanStrList(val, max = 8) {
  const arr = Array.isArray(val) ? val : String(val || '').split('|');
  return [...new Set(arr.map((s) => String(s || '').trim()).filter((s) => s && s.length < 64))].slice(0, max);
}
