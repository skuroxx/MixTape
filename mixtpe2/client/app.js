const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const root = document.documentElement;
root.classList.add("js");
// Format tag beside the artist: only while audio plays through our own stream (not the YouTube iframe).
const codecStub = { set textContent(v) {
  const show = engine.active === streamEngine && /^(opus|aac|hq audio)$/i.test(String(v));
  [$("#fmt-tag"), $("#pc-fmt")].forEach((el) => {
    if (!el) return;
    el.hidden = !show;
    if (show) { el.textContent = /hq/i.test(v) ? "HQ" : v; el.dataset.f = String(v).toLowerCase(); }
  });
} };
const FMT = new Audio().canPlayType('audio/webm; codecs="opus"') ? "opus" : "aac";
const JSON_H = { "Content-Type": "application/json" };
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* ---------------- settings ---------------- */
const getSeasonalKey = () => {
  const now = new Date();
  return now.getMonth() === 11 && now.getDate() === 25 ? "christmas" : "winter";
};
const resolveTheme = (t = S.theme) => {
  if (t === "season") return getSeasonalKey();
  if (t === "system") return matchMedia("(prefers-color-scheme: dark)").matches ? "amoled" : "light";
  return t;
};
const DEF = { engine: "youtube", playerStyle: "coverflow", theme: "season", appIcon: "season", bold: false, hideNav: false, miniShape: "squircle", anim: "full", lite: false, fullArt: true, motionArt: true, blend: true, fluid: true, dynColors: true, quality: "auto", autoplay: true, fade: 0, speed: 1, keepPitch: true, eq: "flat", eqCustom: [0, 0, 0, 0, 0], lyricSource: "auto", lyricStrict: false, lyricWord: true };
const _savedSet = store("sv-settings");
const _isLowEnd = !_savedSet && (
  (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
  (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
  matchMedia("(prefers-reduced-motion: reduce)").matches
);
let S = { ...DEF, ...(_isLowEnd ? { lite: true, anim: "reduced" } : {}), ...(_savedSet || {}) };
const EQP = { flat: [0, 0, 0, 0, 0], bass: [6, 3, 0, 0, 0], vocal: [-2, 0, 3, 3, 0], acoustic: [3, 1, 0, 2, 3], treble: [0, 0, 0, 3, 6] };
const FREQ = ["60 Hz", "230 Hz", "910 Hz", "3.6 kHz", "14 kHz"];
const SET = [
  { title: "Appearance", rows: [
    { k: "theme", t: "seg", label: "Theme", opts: [["season", "Seasonal (Auto)"], ["winter", "Winter"], ["christmas", "Christmas"], ["haze", "Liquid Haze"], ["pc", "PC Studio"], ["system", "System"], ["amoled", "AMOLED"], ["dark", "Dark"], ["light", "Light"]], note: () => "Seasonal (Auto): Winter frost now, automatically switches to Christmas on Dec 25." },
    { k: "appIcon", t: "seg", label: "App icon", opts: [["season", "Seasonal (Auto)"], ["winter", "Winter"], ["christmas", "Christmas"], ["classic", "Classic"]], note: () => "Changes browser icon immediately. To refresh an already-installed phone Home Screen icon right away, remove and reinstall the app." },
    { k: "bold", t: "tog", label: "Bold text", desc: "Thicker fonts everywhere, including lyrics" },
    { k: "hideNav", t: "tog", label: "Hide navigation tabs" },
    { k: "miniShape", t: "seg", label: "Mini player artwork", opts: [["squircle", "Squircle"], ["circle", "Circle"]] },
    { k: "playerStyle", t: "seg", label: "Player style", opts: [["coverflow", "Cover Flow"], ["classic", "Classic"]], note: () => "Cover Flow: swipe, scroll or use ← → to browse the queue. Classic: full-screen artwork." }] },
  { title: "Artwork", rows: [
    { k: "fullArt", t: "tog", label: "Full-screen artwork", desc: "Edge-to-edge cover in the player" },
    { k: "motionArt", t: "tog", label: "Animated artwork", desc: "Cover slowly drifts, zooms and shimmers while playing" },
    { k: "blend", t: "tog", label: "Gradient blur", desc: "Blend the cover's bottom into the background" },
    { k: "fluid", t: "tog", label: "Fluid lyrics background", desc: "Slowly rotating blurred artwork" },
    { k: "dynColors", t: "tog", label: "Colours from artwork", desc: "Tint the whole app to match the playing song" }] },
  { title: "Audio & playback", rows: [
    { k: "engine", t: "seg", label: "Audio source", opts: [["youtube", "YouTube player"], ["stream", "Direct stream"]] },
    { k: "quality", t: "seg", label: "Streaming quality", opts: [["auto", "Auto"], ["high", "High"], ["medium", "Normal"], ["low", "Data saver"]] },
    { k: "autoplay", t: "tog", label: "Autoplay similar songs", desc: "Keep playing when the queue ends" },
    { k: "fade", t: "rng", label: "Fade between songs", min: 0, max: 12, step: 1, fmt: (v) => (v ? v + " s" : "Off") },
    { k: "speed", t: "rng", label: "Playback speed", min: 0.5, max: 2, step: 0.05, fmt: (v) => (+v).toFixed(2) + "×" },
    { k: "keepPitch", t: "tog", label: "Keep pitch", desc: "Off: pitch changes with speed" },
    { k: "eq", t: "seg", label: "Equalizer", opts: [["flat", "Flat"], ["bass", "Bass"], ["vocal", "Vocal"], ["acoustic", "Acoustic"], ["treble", "Treble"], ["custom", "Custom"]] },
    { t: "eqs" }] },
  { title: "Lyrics", rows: [
    { k: "lyricSource", t: "seg", label: "Lyrics source", opts: () => [["auto", "Auto"], ...SRCS.filter((s) => s.available !== false).map((s) => [s.id, s.name])], note: () => { const s = SRCS.find((x) => x.id === S.lyricSource); return s ? `${s.kind === "word" ? "Word-by-word" : "Line-by-line"}${s.note ? ": " + s.note : ""}` : "Tries every source at once and uses the best match, word-by-word first."; } },
    { k: "lyricStrict", t: "tog", label: "Only use this source", desc: "Don't fall back to other sources if the chosen one has no lyrics" },
    { k: "lyricWord", t: "tog", label: "Prefer word-by-word in Auto", desc: "Off: line-synced sources are tried first" }] },
  { title: "Performance", rows: [
    { k: "anim", t: "seg", label: "Animations", opts: [["full", "Full"], ["reduced", "Reduced"], ["off", "Off"]] },
    { k: "lite", t: "tog", label: "Low-end device mode", desc: "No blur effects or moving backgrounds" }] },
];
let SRCS = [["betterlyrics", "BetterLyrics", "word"], ["lyricsplus", "LyricsPlus", "word"], ["paxsenix", "Apple Music (Paxsenix)", "word"], ["netease", "NetEase Cloud Music", "word"], ["karalyr", "Karalyr", "word"], ["lrclib", "LRCLIB", "line"], ["ytmusic", "YouTube Music", "line"], ["simpmusic", "SimpMusic", "line"], ["kugou", "KuGou", "line"]].map(([id, name, kind]) => ({ id, name, kind, note: "", available: id !== "karalyr" }));
function loadSources() { return api("/api/lyrics/sources").then((d) => { SRCS = d.sources || SRCS; viewDirty.settings = true; }).catch(() => {}); }
const setS = (k, v) => { S[k] = v; store("sv-settings", S); viewDirty.settings = true; applySettings(); };

/* ---------------- helpers ---------------- */
const viewDirty = { stats: true, settings: true, library: true, queue: true };
let saved = [], playlists = [], lists = {}, homeSecs = [], meta = null, curatedPls = {}, albumMap = {}, virtualPl = null, pwaPrompt = null, swReg = null, resumeSec = 0, lastSavedPosAt = 0, pcPanelTab = "queue", pcPanelOpen = false;
let queue = [], hist = [], origList = [], uidc = 0, srcLabel = "Queue";
let shuffleOn = false, repeatMode = 0, curPl = null, libTab = "liked", extending = false;
let toastTimer, searchTimer, sgTimer, searchSeq = 0, playSeq = 0, lyrSeq = 0, curVol = 0.85;
try {
  if (localStorage.getItem("sv-art-v3") !== "1") {
    localStorage.removeItem("sv-art");
    localStorage.setItem("sv-art-v3", "1");
  }
} catch (e) {}
let artCache = store("sv-art") || {}, ST = store("sv-stats") || { sec: 0, plays: {}, artists: {} }, statDirty = false;
let TASTE = store("sv-taste") || { skips: {}, completes: {}, genres: {}, searches: [] }, tasteDirty = false;
const localTrackUrls = new Map();
let trackStartAt = 0, trackCompleted = false;
function ensure2026() {
  if (!ST.y2026) ST.y2026 = { sec: 0, plays: {}, artists: {}, hours: Array(24).fill(0), months: {}, days: [], genres: {} };
  if (!Array.isArray(ST.y2026.hours) || ST.y2026.hours.length !== 24) ST.y2026.hours = Array(24).fill(0);
  if (!Array.isArray(ST.y2026.days)) ST.y2026.days = [];
  if (!ST.y2026.plays) ST.y2026.plays = {};
  if (!ST.y2026.artists) ST.y2026.artists = {};
  if (!ST.y2026.months) ST.y2026.months = {};
  if (!ST.y2026.genres) ST.y2026.genres = {};
  return ST.y2026;
}
function bumpGenre(name, weight = 1) {
  if (!name) return;
  const g = String(name).trim();
  if (!g) return;
  TASTE.genres[g] = (TASTE.genres[g] || 0) + weight;
  tasteDirty = true;
  if (new Date().getFullYear() === 2026) {
    const y = ensure2026();
    y.genres[g] = (y.genres[g] || 0) + weight;
    statDirty = true;
  }
}
function recordSkip(t) {
  const id = vid(t && t.url);
  if (!id || !YT_ID.test(id)) return;
  TASTE.skips[id] = Date.now();
  const keys = Object.keys(TASTE.skips);
  if (keys.length > 60) {
    keys.sort((a, b) => TASTE.skips[a] - TASTE.skips[b]).slice(0, keys.length - 60).forEach((k) => delete TASTE.skips[k]);
  }
  tasteDirty = true;
}
function recordComplete(t) {
  const id = vid(t && t.url);
  if (!id || !YT_ID.test(id)) return;
  TASTE.completes[id] = (TASTE.completes[id] || 0) + 1;
  if (TASTE.skips[id]) delete TASTE.skips[id];
  const a = first(t.uploader);
  if (a && a !== "Unknown") { ST.artists[a] = (ST.artists[a] || 0) + 25; statDirty = true; }
  tasteDirty = true;
}
function buildTastePayload() {
  const ok = (id) => /^[\w-]{11}$/.test(id);
  const now = Date.now();
  const rec = getRecent();
  const topCompleted = Object.entries(TASTE.completes || {})
    .filter(([id]) => ok(id))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => id);
  const topPlayed = Object.values(ST.plays || {})
    .sort((a, b) => (b.c || 0) - (a.c || 0))
    .map((t) => vid(t.url))
    .filter(ok)
    .slice(0, 3);
  const seeds = [...new Set([
    ...rec.slice(0, 2).map((t) => vid(t.url)).filter(ok),
    ...topCompleted,
    ...saved.slice(0, 2).map((t) => vid(t.url)).filter(ok),
    ...topPlayed,
  ])].slice(0, 4);

  const artistScores = new Map();
  Object.entries(ST.artists || {}).forEach(([name, sec]) => {
    if (!name || name === "Unknown") return;
    artistScores.set(name, (artistScores.get(name) || 0) + Math.min(200, sec / 20));
  });
  saved.slice(0, 20).forEach((t, idx) => {
    const a = first(t.uploader);
    if (a) artistScores.set(a, (artistScores.get(a) || 0) + Math.max(4, 18 - idx * 0.6));
  });
  rec.slice(0, 10).forEach((t, idx) => {
    const a = first(t.uploader);
    if (a) artistScores.set(a, (artistScores.get(a) || 0) + Math.max(3, 12 - idx));
  });
  const artists = [...artistScores.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n]) => n);
  const genres = Object.entries(TASTE.genres || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g]) => g);
  const skippedIds = Object.entries(TASTE.skips || {})
    .filter(([, ts]) => now - ts < 14 * 86400e3)
    .map(([id]) => id)
    .filter(ok)
    .slice(0, 35);
  const recentIds = rec.map((t) => vid(t.url)).filter(ok).slice(0, 24);
  const likedIds = saved.map((t) => vid(t.url)).filter(ok).slice(0, 40);
  return { seeds, artists, genres, recentIds, likedIds, skippedIds };
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (s) => { if (!Number.isFinite(s) || s < 0) return "0:00"; const m = Math.floor(s / 60), r = Math.floor(s % 60); return `${m}:${r < 10 ? "0" : ""}${r}`; };
const hue = (s = "") => Math.abs([...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)) % 360;
const vid = (u = "") => {
  if (!u) return "";
  const m = String(u).match(/(?:[?&]v=|youtu\.be\/|embed\/|\/v\/)([^&?#/]+)/);
  return m ? m[1] : String(u);
};
const first = (s) => String(s || "").split(/,|&| feat\.?| ft\.?| x /i)[0].trim();
const safeUrl = (u) => String(u).replace(/['"()\\\s]/g, (c) => encodeURIComponent(c));
const thumbUrl = (u = "") => {
  if (!u) return "";
  if (/googleusercontent\.com|ggpht\.com/i.test(u)) {
    const pFlag = /-p-(?:l\d+|rj)/i.test(u) ? "-p" : "";
    return /=w\d+-h\d+/.test(u) ? u.replace(/=w\d+-h\d+[^=]*$/, `=w240-h240${pFlag}-l80-rj`) : `${u}=w240-h240${pFlag}-l80-rj`;
  }
  if (/mzstatic\.com/i.test(u)) {
    return u.replace(/\/\d+x\d+bb\.(jpg|png|webp)/i, "/240x240bb.$1");
  }
  if (/i\.ytimg\.com\/vi\/[^/]+\/(hq|sd|maxres)default\.jpg/i.test(u)) {
    return u.replace(/\/(hq|sd|maxres)default\.jpg/i, "/mqdefault.jpg");
  }
  return u;
};
const hqArtUrl = (u = "") => {
  if (!u) return "";
  if (/googleusercontent\.com|ggpht\.com/i.test(u)) {
    const pFlag = /-p-(?:l\d+|rj)/i.test(u) ? "-p" : "";
    return /=w\d+-h\d+/.test(u) ? u.replace(/=w\d+-h\d+[^=]*$/, `=w900-h900${pFlag}-l95-rj`) : `${u}=w900-h900${pFlag}-l95-rj`;
  }
  if (/mzstatic\.com/i.test(u)) {
    return u.replace(/\/\d+x\d+bb\.(jpg|png|webp)/i, "/1200x1200bb.$1");
  }
  return u;
};
const rawArt = (t) => (t && (artCache[vid(t.url || "")] || t.thumbnail)) || "";
const poster = (t) => hqArtUrl(rawArt(t));
const thumb = (t) => thumbUrl(rawArt(t));
const artGrad = (t) => {
  const h = hue(t && (t.title || t.name));
  return `background-image:linear-gradient(135deg,hsl(${h} 40% 32%),hsl(${(h + 50) % 360} 45% 16%))`;
};
const art = (t, hq = false) => {
  const p = hq ? poster(t) : thumb(t);
  return p ? `background-image:url('${safeUrl(p)}')` : artGrad(t);
};
const artLazy = (t, eager = false) => {
  const p = thumb(t);
  if (!p) return `style="${artGrad(t)}"`;
  return eager ? `style="background-image:url('${safeUrl(p)}')"` : `style="${artGrad(t)}" data-bg="${safeUrl(p)}"`;
};
let artVertObs = null, artHObs = [];
function observeArt(container) {
  if (!container) return;
  const applyBg = (el) => {
    const u = el.dataset.bg;
    if (!u) return;
    el.style.backgroundImage = `url('${u}')`;
    delete el.dataset.bg;
  };
  if (!("IntersectionObserver" in window)) {
    container.querySelectorAll(".art[data-bg]").forEach(applyBg);
    return;
  }
  if (container.id === "home-sections") {
    artHObs.forEach((o) => o.disconnect());
    artHObs = [];
    if (artVertObs) { artVertObs.disconnect(); artVertObs = null; }
  }
  const watchHScroll = (hsEl) => {
    const lazyInHs = hsEl.querySelectorAll(".art[data-bg]");
    if (!lazyInHs.length) return;
    const hObs = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        hObs.unobserve(en.target);
        applyBg(en.target);
      });
    }, { root: hsEl, rootMargin: "40px" });
    artHObs.push(hObs);
    lazyInHs.forEach((el) => hObs.observe(el));
  };
  if (!artVertObs) {
    artVertObs = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        artVertObs.unobserve(en.target);
        if (en.target.dataset.lazyhs) {
          delete en.target.dataset.lazyhs;
          watchHScroll(en.target);
        } else {
          applyBg(en.target);
        }
      });
    }, { rootMargin: "320px 0px" });
  }
  container.querySelectorAll(".hscroll").forEach((hsEl) => {
    if (hsEl.querySelector(".art[data-bg]")) {
      hsEl.dataset.lazyhs = "1";
      artVertObs.observe(hsEl);
    }
  });
  container.querySelectorAll(".art[data-bg]").forEach((el) => {
    if (!el.closest(".hscroll")) artVertObs.observe(el);
  });
}
const icon = (n, c = "") => `<svg class="i ${c}"><use href="#i-${n}"/></svg>`;
const isSaved = (t) => !!t && saved.some((s) => vid(s.url) === vid(t.url));
const isCur = (t) => !!meta && !!t && vid(t.url) === vid(meta.url);
const api = async (u, o) => { const r = await fetch(u, o); const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || "Request failed"); return d; };
const slim = (t) => ({ url: t.url, title: t.title, uploader: t.uploader || "", thumbnail: poster(t), duration: t.duration || 0, ...(t.isLocal ? { isLocal: true } : {}) });
const withUid = (t) => ({ ...t, uid: ++uidc });

/* ---------------- Cover Flow player (Settings → Appearance → Player style) ---------------- */
const CF = { cards: new Map(), w: 240, range: 3, drag: null, moved: false, wheelAt: 0 };
function cfLayout() {
  const cf = $("#cf"); if (!cf || !cf.clientWidth) return;
  CF.w = Math.round(Math.max(120, Math.min(cf.clientWidth * 0.58, cf.clientHeight * 0.68, 380)));
  cf.style.setProperty("--w", CF.w + "px");
}
function cfItems() {
  const out = [], seen = new Set(), add = (t, off) => { const k = vid(t.url); if (!seen.has(k)) { seen.add(k); out.push({ t, k, off }); } };
  queue.slice(0, CF.range + 1).forEach((t, i) => add(t, i));            // current first, so it always wins a duplicate
  const h = hist.slice(-CF.range); h.forEach((t, i) => add(t, i - h.length));
  return out;
}
function cfPose(off, w) {
  if (!off) return { tf: "translate3d(0,0,70px) rotateY(0deg) scale(1)", z: 20, op: 1, br: 1 };
  const a = Math.abs(off), s = off < 0 ? -1 : 1;
  return { tf: `translate3d(${s * w * (0.68 + 0.3 * (a - 1))}px,0,${-120 - 70 * (a - 1)}px) rotateY(${-s * 58}deg) scale(.94)`, z: 20 - a, op: Math.max(0.15, 1 - 0.2 * a), br: Math.max(0.3, 0.78 - 0.16 * (a - 1)) };
}
function cfRender() {
  const stage = $("#cf-stage"); if (!stage || S.playerStyle !== "coverflow") return;
  cfLayout();
  const items = cfItems(), keep = new Set(items.map((i) => i.k)), w = CF.w;
  CF.cards.forEach((el, k) => { if (!keep.has(k)) { el.classList.add("out"); CF.cards.delete(k); setTimeout(() => el.remove(), 600); } });
  items.forEach(({ t, k, off }) => {
    let el = CF.cards.get(k);
    if (!el) {
      el = document.createElement("div"); el.className = "cf-card"; el.innerHTML = '<div class="cf-art"></div>';
      const p0 = cfPose(off + (off > 0 ? 1 : -1), w); el.style.transition = "none"; el.style.transform = p0.tf; el.style.opacity = 0;
      stage.appendChild(el); void el.offsetWidth; el.style.transition = ""; CF.cards.set(k, el);
    }
    const st = art(t, true); if (el._st !== st) { el._st = st; el.firstChild.setAttribute("style", st); }
    const p = cfPose(off, w);
    el.style.transform = p.tf; el.style.opacity = p.op; el.style.filter = `brightness(${p.br})`; el.style.zIndex = p.z;
    el.dataset.off = off; el.classList.toggle("c", off === 0); el.title = t.title || "";
  });
}
function cfJump(off) {
  if (!off || !queue.length) return;
  if (off > 0) { off = Math.min(off, queue.length - 1); if (!off) return; for (let i = 0; i < off; i++) hist.push(queue.shift()); if (hist.length > 60) hist.splice(0, hist.length - 60); }
  else for (let i = 0; i < -off && hist.length; i++) queue.unshift(withUid(hist.pop()));
  startCurrent();
}
(function cfBind() {
  const cf = $("#cf"), stage = $("#cf-stage"); if (!cf) return;
  const steps = (dx) => Math.max(1, Math.min(CF.range, Math.round(Math.abs(dx) / (CF.w * 0.45)))) * (dx < 0 ? 1 : -1);
  cf.addEventListener("pointerdown", (e) => { if (e.button) return; CF.drag = { x: e.clientX, id: e.pointerId }; CF.moved = false; });
  cf.addEventListener("pointermove", (e) => {
    const d = CF.drag; if (!d) return; const dx = e.clientX - d.x;
    if (!CF.moved && Math.abs(dx) > 10) { CF.moved = true; stage.classList.add("drag"); try { cf.setPointerCapture(d.id); } catch (er) {} }
    if (CF.moved) stage.style.translate = `${dx * 0.35}px 0`;
  });
  const end = (e) => { const d = CF.drag; if (!d) return; CF.drag = null; stage.classList.remove("drag"); stage.style.translate = ""; const dx = e.clientX - d.x; if (CF.moved && Math.abs(dx) > 40) cfJump(steps(dx)); };
  cf.addEventListener("pointerup", end); cf.addEventListener("pointercancel", () => { CF.drag = null; CF.moved = false; stage.classList.remove("drag"); stage.style.translate = ""; });
  stage.addEventListener("click", (e) => {
    if (CF.moved) { CF.moved = false; return; }
    const c = e.target.closest(".cf-card"); if (!c) return;
    const off = +c.dataset.off; if (off) cfJump(off); else toggle();
  });
  cf.addEventListener("wheel", (e) => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(d) < 18) return;
    e.preventDefault(); const n = Date.now(); if (n - CF.wheelAt < 450) return; CF.wheelAt = n; cfJump(d > 0 ? 1 : -1);
  }, { passive: false });
  document.addEventListener("keydown", (e) => {
    if (S.playerStyle !== "coverflow" || !$("#player").classList.contains("open") || $("#lyrics").classList.contains("open") || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === "ArrowRight") cfJump(1); else if (e.key === "ArrowLeft") cfJump(-1);
  });
  if (window.ResizeObserver) new ResizeObserver(() => cfRender()).observe(cf);
})();
const dur = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m` : `${Math.floor(s / 60)}m`);
const paintRange = (el) => el.style.setProperty("--v", ((el.value - el.min) / (el.max - el.min)) * 100 + "%");
function toast(msg) {
  const t = $("#status-msg"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2800);
}

/* ---------------- Audio Playback Engine (Native Audio + Web Audio API) ---------------- */
class AudioPlaybackEngine {
  constructor() {
    this.el = new Audio();
    this.el.preload = "none";
    this.el.crossOrigin = "anonymous";
    this.ctx = null;
    this.sourceNode = null;
    this.eqNodes = [];
    this.gainNode = null;
    this.analyser = null;
    this._listeners = {};
    this._seekHandler = null;
    this._corsRetried = false;
    this._bindNativeEvents();
  }

  _bindNativeEvents() {
    ["play", "pause", "ended", "timeupdate", "loadedmetadata", "waiting", "playing", "error"].forEach((ev) => {
      this.el.addEventListener(ev, (e) => {
        if (ev === "error" && !this.ctx && this.el.crossOrigin === "anonymous" && !this._corsRetried && /^https?:/i.test(this.el.src)) {
          this._corsRetried = true;
          const curSrc = this.el.src;
          const rate = this.el.playbackRate || 1;
          this.el.removeAttribute("crossorigin");
          this.el.crossOrigin = null;
          this.el.src = curSrc;
          this.el.defaultPlaybackRate = this.el.playbackRate = rate;
          this.el.play().catch(() => {});
          return;
        }
        (this._listeners[ev] || []).forEach((fn) => fn(e));
      });
    });
  }

  on(event, fn) {
    if (!this._listeners[event]) this._listeners[event] = [];
    this._listeners[event].push(fn);
  }

  initWebAudio() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.sourceNode = this.ctx.createMediaElementSource(this.el);
      this.eqNodes = [60, 230, 910, 3600, 14000].map((hz, i) => {
        const filter = this.ctx.createBiquadFilter();
        filter.type = i === 0 ? "lowshelf" : i === 4 ? "highshelf" : "peaking";
        filter.frequency.value = hz;
        filter.Q.value = 1;
        return filter;
      });
      this.gainNode = this.ctx.createGain();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;

      this.sourceNode.connect(this.eqNodes[0]);
      for (let i = 0; i < this.eqNodes.length - 1; i++) {
        this.eqNodes[i].connect(this.eqNodes[i + 1]);
      }
      this.eqNodes[this.eqNodes.length - 1].connect(this.gainNode);
      this.gainNode.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    } catch (e) {
      this.ctx = null;
    }
  }

  resumeContext() {
    if (this.ctx && this.ctx.state === "suspended") {
      return this.ctx.resume().catch(() => {});
    }
  }

  setEQ(gains) {
    if (gains.some((g) => g !== 0) && !this.ctx) {
      this.initWebAudio();
    }
    if (this.ctx && this.eqNodes.length) {
      this.eqNodes.forEach((node, i) => {
        node.gain.setTargetAtTime(gains[i] || 0, this.ctx.currentTime, 0.015);
      });
      this.resumeContext();
    }
  }

  setVolume(val) {
    const v = Math.max(0, Math.min(1, val));
    if (this.ctx && this.gainNode) {
      this.el.volume = 1;
      this.gainNode.gain.setTargetAtTime(v, this.ctx.currentTime, 0.015);
    } else {
      this.el.volume = v;
    }
  }

  setMuted(muted) {
    this.el.muted = !!muted;
  }

  get muted() {
    return this.el.muted;
  }

  setPlaybackRate(rate, preservePitch = true) {
    this.el.defaultPlaybackRate = this.el.playbackRate = rate;
    ["preservesPitch", "mozPreservesPitch", "webkitPreservesPitch"].forEach((k) => {
      if (k in this.el) this.el[k] = preservePitch;
    });
  }

  loadAndPlay(url, rate = 1, startSec = 0) {
    this.resumeContext();
    if (this._seekHandler) {
      this.el.removeEventListener("loadedmetadata", this._seekHandler);
      this._seekHandler = null;
    }
    this._corsRetried = false;
    if (!this.ctx && !this.el.crossOrigin) this.el.crossOrigin = "anonymous";
    this.el.src = url;
    this.el.defaultPlaybackRate = this.el.playbackRate = rate;
    if (startSec > 1) {
      this._seekHandler = () => {
        this._seekHandler = null;
        if (Number.isFinite(this.el.duration) && startSec < this.el.duration - 1) this.el.currentTime = startSec;
      };
      this.el.addEventListener("loadedmetadata", this._seekHandler, { once: true });
    }
    return this.el.play();
  }

  play() {
    this.resumeContext();
    return this.el.play();
  }

  pause() {
    this.el.pause();
  }

  seek(time) {
    if (Number.isFinite(this.el.duration)) {
      this.el.currentTime = Math.max(0, Math.min(this.el.duration, time));
    }
  }

  get currentTime() { return this.el.currentTime; }
  set currentTime(v) { this.el.currentTime = v; }
  get duration() { return this.el.duration; }
  get paused() { return this.el.paused; }
  get src() { return this.el.src; }
}

/* ---------------- YouTube iframe engine (ported from Musically) ----------------
   Same interface as AudioPlaybackEngine, but audio comes from a real YouTube <iframe> (IFrame Player API).
   The iframe lives in #yt-host, layered underneath the whole UI and never hidden with display:none or
   unmounted, so it keeps playing in the background while the cover art is what you see. It survives
   closing the player, switching tabs and opening sheets. */
class YouTubeIframeEngine {
  constructor(host) {
    this.host = host; this.p = null; this.frame = null; this.isReady = false; this.failed = false;
    this._boot = null; this._listeners = {}; this._pending = null;
    this._vid = ""; this._paused = true; this._playing = false; this._live = false; this._metaSent = false; this._endedFor = "";
    this._t = 0; this._at = 0; this._raw = 0; this._hold = 0; this._lastEmit = 0; this._lastT = 0;
    this._vol = 1; this._volSent = -1; this._muted = false; this._mutedSent = null; this._rate = 1;
    this._pollTimer = 0;
  }
  _startPoll() { if (!this._pollTimer) this._pollTimer = setInterval(() => this._poll(), 60); }
  _stopPoll() { if (this._pollTimer) { clearInterval(this._pollTimer); this._pollTimer = 0; } }

  on(event, fn) { (this._listeners[event] = this._listeners[event] || []).push(fn); }
  _emit(event, arg) { (this._listeners[event] || []).forEach((fn) => fn(arg)); }
  _safe(name, ...args) { try { return this.p ? this.p[name](...args) : undefined; } catch (e) { return undefined; } }

  /* Creates the iframe once and binds the IFrame API to it. Rejects if YouTube is unreachable/blocked. */
  ready() {
    if (this._boot) return this._boot;
    this.failed = false;
    this._boot = new Promise((resolve, reject) => {
      let done = false;
      const fin = (ok, val) => {
        if (done) return;
        done = true;
        clearTimeout(bootTimer);
        if (ok) resolve(val); else reject(val);
      };
      const bootTimer = setTimeout(() => fin(false, new Error("YouTube player timed out")), 15000);
      const frame = (this.frame = document.createElement("iframe"));
      frame.id = "yt-frame"; frame.title = "YouTube audio player"; frame.tabIndex = -1; frame.width = frame.height = 240;
      frame.allow = "autoplay; encrypted-media; picture-in-picture";
      // The page sets <meta name="referrer" content="no-referrer">; YouTube embeds need a referrer (error 153 otherwise).
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.src = "https://www.youtube.com/embed/?enablejsapi=1&playsinline=1&controls=0&disablekb=1&rel=0&iv_load_policy=3&origin=" + encodeURIComponent(location.origin);
      this.host.appendChild(frame);
      const make = () => {
        try {
          this.p = new YT.Player(frame, { events: {
            onReady: () => { this.isReady = true; this._applyVol(); fin(true); },
            onStateChange: (e) => this._onState(e.data),
            onError: (e) => this._onError(e.data),
          } });
        } catch (err) { fin(false, err); }
      };
      if (window.YT && YT.Player) make();
      else {
        const prev = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => { if (prev) prev(); make(); };
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api"; tag.onerror = () => fin(false, new Error("YouTube player is blocked"));
        document.head.appendChild(tag);
      }
    });
    this._boot.catch(() => {
      this.failed = true;
      this._boot = null;
      if (this.frame && !this.isReady) { try { this.frame.remove(); } catch (e) {} this.frame = null; }
    });
    return this._boot;
  }
  preload() { this.ready().catch(() => {}); }

  /* ---- player events -> HTMLAudioElement-style events ---- */
  _settle(ok, err) {
    const p = this._pending; if (!p) return;
    this._pending = null; clearTimeout(p.timer);
    if (ok) p.res(); else p.rej(err);
  }
  _onState(s) {
    if (s === 1) { // playing
      this._playing = true; this._paused = false; this._live = true;
      this._t = this._raw = this._safe("getCurrentTime") || 0; this._at = performance.now();
      this._applyRate();
      this._startPoll();
      if (!this._metaSent) { this._metaSent = true; this._emit("loadedmetadata"); }
      this._settle(true);
      this._emit("play"); this._emit("playing");
    } else if (s === 2) { // paused
      this._playing = false; this._paused = true; this._stopPoll(); this._emit("pause");
    } else if (s === 3) { // buffering
      this._playing = false; this._startPoll(); this._emit("waiting");
    } else if (s === 0) { // ended (HTMLAudio fires pause, then ended)
      this._fireEnded();
    } else if ((s === -1 || s === 5) && this._vid && !this._paused && this._pending == null && this._live) {
      // Browser (Brave, locked screen) left the next video cued instead of playing: nudge it.
      this._safe("playVideo");
    }
  }
  _fireEnded() { // fires "ended" once per video, whichever path detects it first
    if (this._endedFor === this._vid) return;
    this._endedFor = this._vid;
    this._playing = false; this._paused = true; this._stopPoll(); this._emit("pause"); this._emit("ended");
  }
  _onError(code) {
    this._playing = false;
    this._stopPoll();
    const msg = ({ 2: "invalid video", 5: "player error", 100: "video unavailable", 101: "embedding disabled", 150: "embedding disabled", 153: "player configuration error" })[code] || "player error";
    if (this._pending) return this._settle(false, Object.assign(new Error(msg), { code }));
    this._paused = true; this._emit("pause"); this._emit("error", { ytError: code, message: msg });
  }

  /* ---- time: the IFrame API only reports position ~4x/second, so interpolate for smooth lyric sync ---- */
  _poll() {
    if (!this.isReady || !this._vid || !this._live) return;
    const now = performance.now(); if (now < this._hold) return;
    const raw = this._safe("getCurrentTime") || 0;
    const dur = this.duration;
    if (Number.isFinite(dur) && dur > 5 && raw >= dur - 0.3 && this._playing) { this._fireEnded(); return; }
    if (raw !== this._raw) { this._raw = raw; this._t = raw; this._at = now; }
    const t = this.currentTime;
    if (this._playing ? now - this._lastEmit >= 100 : Math.abs(t - this._lastT) > 0.01) { this._lastEmit = now; this._lastT = t; this._emit("timeupdate"); }
  }
  get currentTime() {
    if (!this._playing) return this._t;
    let t = this._t + ((performance.now() - this._at) / 1000) * (this._safe("getPlaybackRate") || 1);
    t = Math.min(t, this._t + 0.6); // never run far ahead of the last real report (stalls/buffering)
    const d = this.duration; return Number.isFinite(d) ? Math.min(t, d) : t;
  }
  set currentTime(v) {
    const d = this.duration;
    if (!Number.isFinite(d) || v < d - 1) this._endedFor = "";
    this._t = this._raw = v; this._at = performance.now(); this._hold = this._at + 450; // ignore stale reports while the seek lands
    this._safe("seekTo", v, true); this._emit("timeupdate");
  }
  get duration() { const d = this._safe("getDuration"); return d > 0 ? d : NaN; }
  get paused() { return this._paused; }
  get src() { return this._vid ? "yt:" + this._vid : ""; }
  get muted() { return this._muted; }
  seek(time) { const d = this.duration; if (Number.isFinite(d)) this.currentTime = Math.max(0, Math.min(d, time)); }

  /* ---- controls ---- */
  _applyVol() {
    if (!this.isReady) return;
    const v = Math.round(this._vol * 100);
    if (v !== this._volSent) { this._volSent = v; this._safe("setVolume", v); }
    if (this._muted !== this._mutedSent) { this._mutedSent = this._muted; this._safe(this._muted ? "mute" : "unMute"); }
  }
  _applyRate() { // YouTube only supports fixed steps (0.25x increments); snap to the nearest
    if (!this.isReady) return;
    const av = this._safe("getAvailablePlaybackRates") || [1];
    const r = av.reduce((a, b) => (Math.abs(b - this._rate) < Math.abs(a - this._rate) ? b : a), av[0]);
    if (this._safe("getPlaybackRate") !== r) this._safe("setPlaybackRate", r);
  }
  setEQ() {} // cross-origin iframe audio can't be routed through Web Audio
  setVolume(v) { this._vol = Math.max(0, Math.min(1, v)); this._applyVol(); }
  setMuted(m) { this._muted = !!m; this._applyVol(); }
  setPlaybackRate(rate) { this._rate = rate; if (this._playing) this._applyRate(); }

  async loadAndPlay(id, rate = 1, startSec = 0) {
    await this.ready();
    this._settle(false, Object.assign(new Error("superseded"), { code: "superseded" }));
    this._rate = rate; this._vid = id; this._endedFor = ""; this._paused = false; this._playing = false; this._live = false; this._metaSent = false;
    this._t = this._raw = startSec > 1 ? startSec : 0; this._at = performance.now();
    this._applyVol();
    const self = this;
    return new Promise((res, rej) => {
      // If the browser blocks autoplay the video just stays cued: don't hang, let the user tap play.
      let retried = false;
      const timer = setTimeout(function fire() {
        if (self._pending && self._pending.timer === timer && !retried) { retried = true; self._safe("playVideo"); setTimeout(fire, 4000); return; }
        if (self._pending && self._pending.timer === timer) { self._pending = null; self._paused = true; rej(Object.assign(new Error("tap play to start"), { code: "blocked" })); }
      }, 6000);
      this._pending = { res, rej, timer };
      this._safe("loadVideoById", startSec > 1 ? { videoId: id, startSeconds: Math.floor(startSec) } : id);
    });
  }
  play() { this._paused = false; if (this._vid && this._live) this._startPoll(); this._safe("playVideo"); return Promise.resolve(); }
  pause() { this._paused = true; this._stopPoll(); this._safe("pauseVideo"); }
  stop() { this._settle(false, Object.assign(new Error("superseded"), { code: "superseded" })); this._stopPoll(); this._safe("stopVideo"); this._vid = ""; this._playing = false; this._paused = true; this._live = false; }
  videoData() { const d = this._safe("getVideoData") || {}; return { title: d.title || "", author: d.author || "" }; }
}

/* Routes the app's single `engine` to whichever backend is active (YouTube iframe or direct stream). */
class PlaybackRouter {
  constructor(stream, yt) {
    this.stream = stream; this.yt = yt; this.active = stream; this._listeners = {};
    ["play", "pause", "ended", "timeupdate", "loadedmetadata", "waiting", "playing", "error"].forEach((ev) => {
      [stream, yt].forEach((eng) => eng.on(ev, (e) => { if (eng === this.active) (this._listeners[ev] || []).forEach((fn) => fn(e)); }));
    });
  }
  on(ev, fn) { (this._listeners[ev] = this._listeners[ev] || []).push(fn); }
  use(kind) {
    const next = kind === "youtube" ? this.yt : this.stream;
    if (next === this.active) return;
    const old = this.active; this.active = next; // switch first so late events from the old engine are dropped
    if (old === this.yt) old.stop(); else old.pause();
  }
  setEQ(g) { this.stream.setEQ(g); }
  setVolume(v) { this.stream.setVolume(v); this.yt.setVolume(v); }
  setMuted(m) { this.stream.setMuted(m); this.yt.setMuted(m); }
  setPlaybackRate(r, keepPitch) { this.stream.setPlaybackRate(r, keepPitch); this.yt.setPlaybackRate(r); }
  loadAndPlay(src, rate, startSec = 0) { return this.active.loadAndPlay(src, rate, startSec); }
  play() { return this.active.play(); }
  pause() { return this.active.pause(); }
  seek(t) { return this.active.seek(t); }
  get muted() { return this.active.muted; }
  get currentTime() { return this.active.currentTime; }
  set currentTime(v) { this.active.currentTime = v; }
  get duration() { return this.active.duration; }
  get paused() { return this.active.paused; }
  get src() { return this.active.src; }
}

const streamEngine = new AudioPlaybackEngine();
const ytEngine = new YouTubeIframeEngine($("#yt-host"));
const engine = new PlaybackRouter(streamEngine, ytEngine);

function applyEQ() {
  const g = S.eq === "custom" ? S.eqCustom : EQP[S.eq] || EQP.flat;
  engine.setEQ(g);
}
function applyVol() {
  let f = 1;
  const dur = engine.duration, cur = engine.currentTime;
  if (S.fade > 0 && Number.isFinite(dur) && dur > 5 && cur >= 0 && !engine.paused) {
    f = Math.max(0, Math.min(1, cur / S.fade + 0.05, (dur - cur) / S.fade));
  }
  engine.setVolume(curVol * f);
}

/* ---------------- theme from the playing cover ---------------- */
let themeUrl = null; const themeCache = {};
const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0; if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; } return [h, s, l]; };
const THEME_VARS = ["--c1", "--c2", "--c3", "--acc", "--onacc", "--cont", "--oncont"];
function resetTheme() {
  const pl = $("#player");
  THEME_VARS.forEach((v) => { root.style.removeProperty(v); if (pl) pl.style.removeProperty(v); });
  themeUrl = null;
}
function applyTheme(h1, s1, h2) {
  const activeT = resolveTheme();
  const seasonal = activeT === "christmas" || activeT === "winter";
  const target = seasonal ? $("#player") : root;
  if (seasonal) THEME_VARS.forEach((v) => root.style.removeProperty(v));
  else if ($("#player")) THEME_VARS.forEach((v) => $("#player").style.removeProperty(v));
  if (!target) return;
  const r = target.style, s = Math.round(Math.min(85, Math.max(35, s1 * 100)));
  r.setProperty("--c1", `hsl(${h1} ${s}% 44%)`); r.setProperty("--c2", `hsl(${h2} ${Math.max(40, s - 10)}% 36%)`); r.setProperty("--c3", `hsl(${h1} 45% 8%)`);
  r.setProperty("--acc", `hsl(${h1} ${Math.max(55, s)}% 79%)`); r.setProperty("--onacc", `hsl(${h1} 60% 13%)`);
  r.setProperty("--cont", `hsl(${h1} 42% 24%)`); r.setProperty("--oncont", `hsl(${h1} 100% 93%)`);
  if (!seasonal) {
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = `hsl(${h1} 45% 8%)`;
  }
}
async function themeFrom(url) {
  if (!S.dynColors || !url || url === themeUrl) return;
  themeUrl = url;
  if (themeCache[url]) return applyTheme(...themeCache[url]);
  try {
    const img = new Image(); img.crossOrigin = "anonymous"; img.src = `/api/art?u=${encodeURIComponent(url)}`; await img.decode();
    if (url !== themeUrl) return;
    const cv = document.createElement("canvas"); cv.width = cv.height = 32; const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(img, 0, 0, 32, 32);
    const px = cx.getImageData(0, 0, 32, 32).data, B = Array.from({ length: 12 }, () => ({ w: 0, s: 0, h: 0 }));
    for (let i = 0; i < px.length; i += 4) {
      const [h, s, l] = hsl(px[i], px[i + 1], px[i + 2]); if (s < 0.22 || l < 0.14 || l > 0.88) continue;
      const w = s * (1 - Math.abs(l - 0.5) * 1.4), k = Math.floor(h / 30) % 12; B[k].w += w; B[k].s += s * w; B[k].h += h * w;
    }
    const top = B.map((b, k) => ({ ...b, k })).filter((b) => b.w > 0).sort((a, b) => b.w - a.w);
    let res;
    if (!top.length) { resetTheme(); return; }
    else { const a = top[0], h1 = a.h / a.w, o = top.find((b) => { const d = Math.abs(b.h / b.w - h1); return Math.min(d, 360 - d) > 35; }); res = [Math.round(h1), a.s / a.w, Math.round(o ? o.h / o.w : (h1 + 45) % 360)]; }
    const keys = Object.keys(themeCache); if (keys.length >= 40) delete themeCache[keys[0]];
    themeCache[url] = res; applyTheme(...res);
  } catch (e) {}
}

/* ---------------- apply settings ---------------- */
function applyAppIcon() {
  const raw = S.appIcon || "season";
  const mode = raw === "season" ? getSeasonalKey() : raw;
  root.dataset.icon = mode;
  try {
    document.cookie = `mixtape-icon=${encodeURIComponent(raw)};path=/;max-age=31536000;SameSite=Lax`;
    document.cookie = `mixtape-theme=${encodeURIComponent(S.theme || "season")};path=/;max-age=31536000;SameSite=Lax`;
  } catch (e) {}
  const base = `/icons/${mode}`;
  document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach((l) => {
    const isApple = l.getAttribute("rel") === "apple-touch-icon";
    const is512 = /512/.test(l.getAttribute("sizes") || "") || /512/.test(l.getAttribute("href") || "");
    const target = isApple ? `${base}/icon-maskable-512.png?v=210` : `${base}/icon-${is512 ? "512" : "192"}.png?v=210`;
    if (l.getAttribute("href") !== target) l.setAttribute("href", target);
  });
  const man = document.querySelector('link[rel="manifest"]');
  if (man) {
    const target = raw === "season" ? "/manifest.json" : `/manifest.json?icon=${encodeURIComponent(mode)}&v=210`;
    if (man.getAttribute("href") !== target) man.setAttribute("href", target);
  }
}
function applySettings() {
  root.dataset.theme = resolveTheme();
  applyAppIcon();
  const c = root.classList, activeT = resolveTheme();
  const seenThemes = !!store("sv-seen-themes");
  c.toggle("seen-themes", seenThemes);
  $("#pc-set-badge") && $("#pc-set-badge").classList.toggle("hidden", seenThemes);
  $("#acc-dot") && $("#acc-dot").classList.toggle("hidden", seenThemes);
  const gt = $("#greet-theme-txt");
  if (gt) {
    gt.textContent = activeT === "christmas"
      ? "Christmas Glow · Switch theme & icon in Settings"
      : activeT === "winter"
        ? "Winter Frost · Switch theme & icon in Settings"
        : "Themes & App Icons · Winter, Christmas & Classic in Settings";
  }
  c.toggle("bold", S.bold); c.toggle("hide-nav", S.hideNav); c.toggle("mini-circle", S.miniShape === "circle"); c.toggle("lite", S.lite);
  c.toggle("anim-off", S.anim === "off"); c.toggle("anim-reduced", S.anim === "reduced" || S.lite);
  c.toggle("cf-on", S.playerStyle === "coverflow"); c.toggle("no-fullart", !S.fullArt); c.toggle("no-motion", !S.motionArt); c.toggle("no-blend", !S.blend); c.toggle("no-fluid", !S.fluid);
  engine.setPlaybackRate(+S.speed, S.keepPitch);
  applyEQ(); applyVol();
  if (!S.dynColors) resetTheme(); else if (meta && poster(meta)) { themeUrl = null; themeFrom(poster(meta)); }
  $("#auto-btn") && $("#auto-btn").classList.toggle("on", S.autoplay);
  placeLens(); cfRender();
  if (typeof aml !== "undefined") aml.setFx(lyrFx());
  if (typeof pcAml !== "undefined" && pcAml) pcAml.setFx(lyrFx());
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applySettings);

function setRow(r) {
  if (r.t === "eqs") return `<div class="srow col"><div class="eqs">${S.eqCustom.map((v, i) => `<label>${FREQ[i]}<input type="range" data-eqb="${i}" min="-12" max="12" step="1" value="${S.eq === "custom" ? v : (EQP[S.eq] || EQP.flat)[i]}" /></label>`).join("")}</div></div>`;
  const v = S[r.k];
  if (r.t === "tog") return `<div class="srow"><div><b>${r.label}</b>${r.desc ? `<span>${r.desc}</span>` : ""}</div><button class="tog${v ? " on" : ""}" data-tog="${r.k}" role="switch" aria-checked="${!!v}"><i></i></button></div>`;
  if (r.t === "seg") { const opts = typeof r.opts === "function" ? r.opts() : r.opts; return `<div class="srow col"><div><b>${r.label}</b>${r.note ? `<span>${esc(r.note())}</span>` : ""}</div><div class="seg" data-segs="${r.k}">${opts.map(([val, l]) => `<button class="${v === val ? "on" : ""}" data-seg="${r.k}" data-v="${val}">${esc(l)}</button>`).join("")}</div></div>`; }
  if (r.t === "rng") return `<div class="srow col"><div><b>${r.label}</b><em id="rv-${r.k}">${r.fmt(v)}</em></div><input type="range" data-rng="${r.k}" min="${r.min}" max="${r.max}" step="${r.step}" value="${v}" /></div>`;
  return "";
}
function renderSettings() {
  viewDirty.settings = false;
  store("sv-seen-themes", 1);
  root.classList.add("seen-themes");
  $("#pc-set-badge") && $("#pc-set-badge").classList.add("hidden");
  $("#acc-dot") && $("#acc-dot").classList.add("hidden");
  const curName = getName() || "MixTape";
  const profileCard = `<div class="card-sec glass set-card" id="set-profile"><h4>Profile</h4><div class="srow"><div><b>Display name</b><span>Shown in your sidebar and home greeting: <strong style="color:var(--text)">${esc(curName)}</strong></span></div><button class="pill sm glass" data-changename>${icon("edit")}Change</button></div></div>`;
  const isStandalone = matchMedia("(display-mode: standalone)").matches || !!navigator.standalone;
  const pwaCard = (pwaPrompt || isStandalone) ? `<div class="card-sec glass set-card" id="set-pwa"><h4>App & PWA</h4><div class="srow"><div><b>${pwaPrompt ? "Install or re-add MixTape" : "Refresh phone Home Screen icon"}</b><span>${pwaPrompt ? "Install MixTape or re-add to your Home Screen with the active seasonal/selected icon." : "Synced with your active icon. Remove old shortcut and re-add to apply a custom icon immediately."}</span></div>${pwaPrompt ? `<button class="pill pill-acc sm" data-pwainstall>${icon("install")}Install / Re-add</button>` : `<button class="pill sm glass" data-readdhelp>${icon("install")}How to update</button>`}</div></div>` : "";
  $("#settings-body").innerHTML = profileCard + pwaCard + SET.map((sec) => `<div class="card-sec glass set-card" id="set-${sec.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}"><h4>${sec.title}</h4>${sec.rows.map(setRow).join("")}</div>`).join("") +
    `<div class="card-sec glass set-card" id="set-import"><h4>Import & playlists</h4><div class="srow col"><div><b>Import a playlist</b><span>Paste a YouTube Music or Spotify playlist link. It becomes one of your playlists.</span></div><div class="imp"><input id="imp-url" type="text" placeholder="https://open.spotify.com/playlist/…" /><button class="pill pill-acc sm" data-import>Import</button></div></div><div class="srow"><div><b>Your playlists</b><span id="pl-count">${playlists.length} playlist${playlists.length === 1 ? "" : "s"}</span></div><button class="pill sm glass" data-newpl>${icon("plus")}New</button></div></div>`;
  $$("#settings-body input[type=range]").forEach(paintRange);
}
document.addEventListener("input", (e) => {
  const r = e.target.closest("[data-rng]"), q = e.target.closest("[data-eqb]");
  if (r) { const row = SET.flatMap((s) => s.rows).find((x) => x.k === r.dataset.rng); const v = +r.value; setS(r.dataset.rng, v); $("#rv-" + r.dataset.rng).textContent = row.fmt(v); paintRange(r); }
  if (q) { const arr = S.eq === "custom" ? [...S.eqCustom] : [...(EQP[S.eq] || EQP.flat)]; arr[+q.dataset.eqb] = +q.value; S.eqCustom = arr; S.eq = "custom"; store("sv-settings", S); applyEQ(); paintRange(q); $$("[data-seg=eq]").forEach((b) => b.classList.toggle("on", b.dataset.v === "custom")); }
});

/* ---------------- navigation, lens, dock ---------------- */
const NAVV = ["home", "stats", "library"], VT = { home: "Home", stats: "Stats", library: "Library", search: "Search", queue: "Queue", settings: "Settings", playlist: "Playlist" };
let stack = ["home"], curView = "home";
function placePcLens(animate = true) {
  const lens = $("#pc-nav-lens"), active = $("#pc-nav-sec .pc-nav-item.active");
  if (!lens) return;
  if (!active || innerWidth < 960) { lens.classList.add("off"); return; }
  lens.classList.remove("off");
  if (!animate) lens.style.transition = "none";
  lens.style.height = active.offsetHeight + "px";
  lens.style.transform = `translate3d(0, ${active.offsetTop}px, 0)`;
  if (!animate) { lens.offsetHeight; lens.style.transition = ""; }
}
/* Nav lens: ONE rAF spring-follower drives it (no CSS transition fighting the loop, transform-based, stops when settled). */
const LS = { x: 0, y: 0, w: 0, h: 0, sw: -1, sh: -1, raf: 0, hold: 0, last: 0, snap: true, drag: null };
function lensTarget() {
  const b = $("#nav button.active");
  return b ? { x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight } : null;
}
function lensFrame(now) {
  LS.raf = 0;
  const lens = $("#lens");
  if (!lens || innerWidth >= 960) return; // mobile nav is hidden on PC
  const t = LS.drag || lensTarget();
  const show = !!t && (LS.drag || NAVV.includes(curView));
  lens.classList.toggle("off", !show);
  if (!t) return;
  const dt = Math.min(0.05, Math.max(0.001, (now - (LS.last || now - 16)) / 1000));
  LS.last = now;
  let moving = false, speed = 0;
  if (LS.snap) { LS.x = t.x; LS.y = t.y; LS.w = t.w; LS.h = t.h; LS.snap = false; }
  else {
    const kp = 1 - Math.exp(-dt / (LS.drag ? 0.035 : 0.07)); // position
    const ks = 1 - Math.exp(-dt / (LS.drag ? 0.05 : 0.085)); // size
    const px = LS.x, py = LS.y;
    LS.x += (t.x - LS.x) * kp; LS.y += (t.y - LS.y) * kp;
    LS.w += (t.w - LS.w) * ks; LS.h += (t.h - LS.h) * ks;
    speed = Math.hypot(LS.x - px, LS.y - py) / dt;
    moving = Math.abs(t.x - LS.x) > 0.2 || Math.abs(t.y - LS.y) > 0.2 || Math.abs(t.w - LS.w) > 0.2 || Math.abs(t.h - LS.h) > 0.2;
    if (!moving) { LS.x = t.x; LS.y = t.y; LS.w = t.w; LS.h = t.h; }
  }
  // liquid squash & stretch along the travel axis (compositor-only)
  const st = Math.min(0.12, speed * 0.00006), sq = Math.min(0.06, speed * 0.00003);
  const vert = innerWidth >= 960;
  const sx = vert ? 1 - sq : 1 + st, sy = vert ? 1 + st : 1 - sq;
  const w = Math.round(LS.w * 10) / 10, h = Math.round(LS.h * 10) / 10;
  if (w !== LS.sw) { lens.style.width = w + "px"; LS.sw = w; }
  if (h !== LS.sh) { lens.style.height = h + "px"; LS.sh = h; }
  lens.style.transform = `translate3d(${LS.x.toFixed(2)}px,${LS.y.toFixed(2)}px,0) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
  if (moving || LS.drag || now < LS.hold) LS.raf = requestAnimationFrame(lensFrame);
  else LS.last = 0;
}
function lensKick(ms) {
  LS.hold = Math.max(LS.hold, performance.now() + ms);
  if (!LS.raf) LS.raf = requestAnimationFrame(lensFrame);
}
function placeLens() { // re-measure (fonts, resize, settings): jump, don't glide
  placePcLens(false);
  if (innerWidth >= 960) return;
  LS.snap = true; lensKick(80);
}
function lensLoop(ms = 650) { // a view/dock change: glide to the active tab while the labels finish animating
  placePcLens(true);
  if (innerWidth >= 960) return;
  lensKick(ms);
}
const _allViews = $$(".view"), _mobNavBtns = $$("#nav button"), _pcNavBtns = $$("[data-pcnav]");
function show(v, dir = 1) {
  root.classList.add("nav-ready");
  _allViews.forEach((el) => { const on = el.id === "v-" + v; if (on) el.style.setProperty("--sx", dir * 38 + "px"); el.classList.toggle("active", on); });
  curView = v;
  const activeNav = NAVV.includes(v) ? v : "home";
  _mobNavBtns.forEach((b) => b.classList.toggle("active", b.dataset.view === activeNav));
  $("#view-title").textContent = v === "playlist" ? ((virtualPl && virtualPl.name) || (playlists.find((p) => p.id === curPl) || {}).name || "Playlist") : VT[v];
  $("#back-btn").classList.toggle("hidden", NAVV.includes(v));
  _pcNavBtns.forEach((b) => b.classList.toggle("active", b.dataset.pcnav === v));
  if (v === "stats" && viewDirty.stats) renderStats();
  else if (v === "settings" && viewDirty.settings) renderSettings();
  else if (v === "queue" && viewDirty.queue) renderQueue();
  else if (v === "library" && viewDirty.library) renderLibrary();
  scrollTo({ top: 0 }); document.body.classList.remove("docked"); lensLoop();
}
function navTo(v) { const from = NAVV.indexOf(stack[stack.length - 1]); const dir = from < 0 ? -1 : Math.sign(NAVV.indexOf(v) - from) || 1; stack = [v]; show(v, dir); }
function push(v) { if (curView === v) return; stack.push(v); show(v, 1); }
function back() { if (stack.length > 1) { stack.pop(); show(stack[stack.length - 1], -1); } }
(() => {
  const nav = $("#nav"), lens = $("#lens");
  let slide = null, suppressClick = false;

  nav.addEventListener("pointerdown", (e) => {
    if (e.button && e.button !== 0) return;
    if (document.body.classList.contains("docked")) return;
    const btns = $$("#nav button");
    if (!btns.length) return;
    const isVert = innerWidth >= 960;
    const rect = nav.getBoundingClientRect();
    slide = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
      isVert,
      rect,
      btns,
      hoverView: curView
    };
    try { nav.setPointerCapture(e.pointerId); } catch (er) {}
  });

  nav.addEventListener("pointermove", (e) => {
    if (!slide || e.pointerId !== slide.id) return;
    const dx = e.clientX - slide.x0, dy = e.clientY - slide.y0;
    if (!slide.moved && Math.hypot(dx, dy) < 8) return;
    slide.moved = true;
    lens.classList.add("dragging");
    lens.classList.remove("off");

    const vx = e.clientX - slide.lastX, vy = e.clientY - slide.lastY;
    slide.lastX = e.clientX; slide.lastY = e.clientY;
    // Find closest tab button under pointer
    let best = slide.btns[0], bestDist = Infinity;
    slide.btns.forEach((b) => {
      const r = b.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dist = slide.isVert ? Math.abs(e.clientY - cy) : Math.abs(e.clientX - cx);
      if (dist < bestDist) { bestDist = dist; best = b; }
    });

    if (best && best.dataset.view !== slide.hoverView) {
      slide.hoverView = best.dataset.view;
      slide.btns.forEach((b) => b.classList.toggle("active", b === best));
    }

    // the lens follows the finger (spring-smoothed); it snaps to the chosen tab on release
    const activeBtn = $("#nav button.active") || best;
    const w = activeBtn.offsetWidth, h = activeBtn.offsetHeight;
    if (slide.isVert) {
      const rawTop = e.clientY - slide.rect.top - h / 2;
      LS.drag = { x: activeBtn.offsetLeft, y: Math.max(8, Math.min(nav.clientHeight - h - 8, rawTop)), w, h };
    } else {
      const rawLeft = e.clientX - slide.rect.left - w / 2;
      LS.drag = { x: Math.max(7, Math.min(nav.clientWidth - w - 7, rawLeft)), y: activeBtn.offsetTop, w, h };
    }
    lensKick(0);
  });

  const endSlide = (e) => {
    if (!slide || e.pointerId !== slide.id) return;
    const wasMoved = slide.moved, targetView = slide.hoverView;
    slide = null;
    lens.classList.remove("dragging");
    LS.drag = null;
    if (wasMoved) {
      suppressClick = true;
      setTimeout(() => (suppressClick = false), 50);
      document.body.classList.remove("docked");
      if (targetView && targetView !== curView) navTo(targetView);
      else lensLoop(400);
    }
  };

  nav.addEventListener("pointerup", endSlide);
  nav.addEventListener("pointercancel", endSlide);

  nav.addEventListener("click", (e) => {
    if (suppressClick) { e.stopPropagation(); return; }
    const b = e.target.closest("button"); if (!b) return;
    if (document.body.classList.contains("docked") && NAVV.includes(curView)) { document.body.classList.remove("docked"); lensLoop(); return; }
    document.body.classList.remove("docked");
    navTo(b.dataset.view);
  });
})();
$("#back-btn").onclick = back;
$("#account-btn").onclick = () => push("settings");
$("#search-btn").onclick = openSearch;
let lastY = 0, scrollTick = 0;
const topbarEl = $("#topbar");
function onScrollFrame() {
  scrollTick = 0;
  const y = scrollY, d = y - lastY, body = document.body;
  topbarEl.classList.toggle("scrolled", y > 20);
  if (innerWidth < 960 && !S.hideNav) {
    const was = body.classList.contains("docked");
    let now = was;
    if (Math.abs(d) > 10) { now = d > 0 && y > 90; lastY = y; }
    if (y < 60) now = false;
    if (now !== was) { body.classList.toggle("docked", now); lensLoop(); }
  }
}
addEventListener("scroll", () => { if (!scrollTick) scrollTick = requestAnimationFrame(onScrollFrame); }, { passive: true });
addEventListener("resize", placeLens);

/* bouncy entrance for list items (zero style-mutation timeouts) */
const io = new IntersectionObserver((es) => {
  es.forEach((e) => { if (!e.isIntersecting) return; e.target.classList.add("in"); io.unobserve(e.target); });
}, { threshold: 0.04, rootMargin: "40px 0px" });
const popIn = (scope = document) => scope.querySelectorAll(".pop:not(.in)").forEach((el) => io.observe(el));

/* ---------------- renderers ---------------- */
const row = (t, i, l, eager = false) => {
  const artistName = first(t.uploader);
  const artistHtml = artistName ? `<span class="t-artist" data-artist="${esc(artistName)}" title="Open ${esc(artistName)}">${esc(t.uploader || "")}</span>` : "";
  return `<div class="row pop${isCur(t) ? " active" : ""}" data-l="${l}" data-i="${i}"><div class="art" ${eager ? `style="${art(t)}"` : artLazy(t, false)}></div><div class="t" title="${esc(t.title)}"><b>${esc(t.title)}</b><span>${artistHtml}${t.duration ? (artistHtml ? " • " : "") + fmt(t.duration) : ""}</span></div><button class="addq" data-addq data-l="${l}" data-i="${i}" title="Add to playlist">${icon("plus", "s")}</button><button class="sv${isSaved(t) ? " on" : ""}" data-sv data-l="${l}" data-i="${i}" title="Like">${icon("heart")}</button><button class="del" data-more data-l="${l}" data-i="${i}" title="More">${icon("more")}</button></div>`;
};
const card = (t, i, l, eager = false) => {
  const artistName = first(t.uploader);
  return `<div class="pcard pop" data-l="${l}" data-i="${i}"><div class="art" ${artLazy(t, eager)}><span class="pc-play"><svg class="i" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span></div><b title="${esc(t.title)}">${esc(t.title)}</b><span class="${artistName ? "t-artist" : ""}" ${artistName ? `data-artist="${esc(artistName)}"` : ""}>${esc(t.uploader || "")}</span></div>`;
};
const acard = (a) => `<div class="acard pop" data-artist="${esc(a.name)}"><div class="art" ${artLazy(a, false)}></div><b>${esc(a.name)}</b><span>Artist</span></div>`;
const plcard = (p, attr) => `<div class="pcard plcard pop" ${attr}="${esc(p.id)}"><div class="art" ${artLazy(p.tracks && p.tracks[0] ? p.tracks[0] : p, false)}><span class="pl-badge">${(p.tracks || []).length} songs</span><span class="pc-play"><svg class="i" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span></div><b title="${esc(p.name)}">${esc(p.name)}</b><span>${esc(p.subtitle || `${(p.tracks || []).length} songs`)}</span></div>`;
const albcard = (a) => {
  const key = a.browseId || a.id || ("alb_" + a.title);
  albumMap[key] = a;
  const sub = [a.artist, a.year].filter(Boolean).join(" • ") || a.kind || "Album";
  return `<div class="pcard plcard albcard pop" data-album="${esc(key)}"><div class="art" style="${art(a)}"><span class="pl-badge">${esc(a.kind || "Album")}</span><span class="pc-play"><svg class="i" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span></div><b title="${esc(a.title)}">${esc(a.title)}</b><span>${esc(sub)}</span></div>`;
};
const hs = (arr, k, eagerN = 0) => `<div class="hscroll">${arr.map((t, i) => card(t, i, k, i < eagerN)).join("")}</div>`;
const shelf = (title, sub, inner, shuf) => `<div class="card-sec glass"><div class="sec-head"><div><h4>${esc(title)}</h4><p>${esc(sub)}</p></div><div class="sec-tools">${/class="[^"]*\bhscroll\b/.test(inner) ? `<button class="cbtn sm hs" data-hs="-1" style="--r:90deg" title="Scroll left">${icon("down")}</button><button class="cbtn sm hs" data-hs="1" style="--r:-90deg" title="Scroll right">${icon("down")}</button>` : ""}${shuf ? `<button class="cbtn acc" data-shuf="${shuf}" title="Shuffle play">${icon("shuffle")}</button>` : ""}</div></div>${inner}</div>`;
const getRecent = () => store("sv-recent") || [];
const GENRES = [["Pop", 330], ["Rock", 12], ["Hip Hop", 38], ["Indie", 150], ["Electronic", 190], ["R&B", 280], ["Metal", 0], ["Jazz", 45], ["Classical", 210], ["Country", 28], ["K-pop", 320], ["Punjabi", 55], ["Bollywood", 8], ["Lo-fi", 200]];
const renderGenres = () => { if ($("#genres .gchip")) return; $("#genres").innerHTML = GENRES.map(([n]) => `<button class="gchip" data-genre="${esc(n)}">${esc(n)}</button>`).join(""); };

function renderWrappedBanner() {
  const box = $("#wrapped-banner");
  if (!box) return;
  const w = getWrapped2026Data();
  const sub = w.totalMin > 0
    ? `${w.totalMin} min listened • ${w.uniqueArtists} artists • ${w.personality.title}`
    : "See your top songs, artists, aura & listening personality for 2026";
  const subEl = $("#wrap-banner-sub");
  if (subEl) { subEl.textContent = sub; return; }
  box.innerHTML = `<div class="wrap-banner" data-wrapped role="button" tabindex="0">
    <div class="wrap-banner-txt">
      <div class="wrap-banner-kicker">${icon("sparkles", "s")} 2026 WRAPPED</div>
      <h3>Your 2026 in Music is ready</h3>
      <p id="wrap-banner-sub">${esc(sub)}</p>
    </div>
    <span class="wrap-banner-cta">${icon("play", "s")} Open Wrapped</span>
  </div>`;
}

function renderHome() {
  const parts = [], all = [], rec = getRecent();
  curatedPls = {};
  renderWrappedBanner();
  if (rec.length) { lists.recent = rec; parts.push(shelf("Listen again", "From your listening history", hs(rec, "recent", 2), "recent")); }
  if (playlists.length) {
    parts.push(shelf("Your playlists", "Jump back into your mixes", `<div class="hscroll">${playlists.map((p, idx) => plcard(p, "data-pl", idx)).join("")}</div>`));
  }
  const onRepeat = Object.values(ST.plays || {})
    .filter((t) => t && t.url && !t.isLocal && (t.c || 0) >= 1)
    .sort((a, b) => (b.c || 0) - (a.c || 0))
    .slice(0, 18);
  homeSecs.forEach((s, n) => {
    const k = "h" + n;
    if (s.kind === "artists") { parts.push(shelf(s.title, s.subtitle, `<div class="hscroll">${s.tracks.map((a, idx) => acard(a, idx)).join("")}</div>`)); return; }
    if (s.kind === "playlists") {
      const list = s.tracks.slice();
      if (onRepeat.length >= 4 && !list.some((p) => p.id === "mix_on_repeat")) {
        const usedCov = new Set(list.map((p) => poster(p.tracks && p.tracks[0] ? p.tracks[0] : p)).filter(Boolean));
        const lead = onRepeat.find((t) => poster(t) && !usedCov.has(poster(t))) || onRepeat[0];
        list.splice(Math.min(2, list.length), 0, {
          id: "mix_on_repeat",
          name: "On Repeat",
          subtitle: "Songs you can't stop playing",
          thumbnail: poster(lead),
          tracks: onRepeat,
        });
      }
      list.forEach((p) => { curatedPls[p.id] = p; });
      parts.push(shelf(s.title, s.subtitle, `<div class="hscroll">${list.map((p, idx) => plcard(p, "data-cpl", idx)).join("")}</div>`));
      return;
    }
    lists[k] = s.tracks; all.push(...s.tracks);
    parts.push(shelf(s.title, s.subtitle, s.kind === "list" ? `<div class="rows cols hscroll qp">${s.tracks.map((t, i) => row(t, i, k, n === 0 && i < 4)).join("")}</div>` : hs(s.tracks, k, n === 0 ? 3 : 0), k));
  });
  lists.all = all;
  const homeBox = $("#home-sections");
  homeBox.innerHTML = parts.join("") || `<p class="empty">Couldn't load suggestions. Check your connection and reload.</p>`;
  observeArt(homeBox);
  renderTiles(); popIn(homeBox);
}
function renderTiles() {
  const src = saved.length ? saved : getRecent();
  lists.tiles = src.slice(0, 6);
  const n = lists.tiles.length;
  root.classList.toggle("has-tiles", n > 0);
  if (n > 0) {
    root.style.setProperty("--tile-rows-m", Math.ceil(n / 2));
    root.style.setProperty("--tile-rows-t", Math.ceil(n / 3));
    root.style.setProperty("--tile-rows-d", Math.ceil(n / 6));
  }
  $("#tiles").innerHTML = lists.tiles.map((t, i) => `<div class="tile glass pop" data-l="tiles" data-i="${i}"><div class="art" style="${art(t)}"></div><b>${esc(t.title)}</b></div>`).join("");
  popIn($("#tiles"));
}
function renderLibrary() {
  viewDirty.library = false;
  $$("#lib-seg button").forEach((b) => b.classList.toggle("on", b.dataset.lib === libTab));
  const b = $("#lib-body");
  if (libTab === "liked") {
    lists.saved = saved;
    b.innerHTML = saved.length ? `<div class="qbar"><button class="pill pill-acc sm" data-libplay>${icon("play")}Play</button><button class="pill sm glass" data-libshuf>${icon("shuffle")}Shuffle</button><button class="pill sm glass" data-addsong="liked">${icon("plus")}Add song</button></div><div class="rows glass-list" style="margin-top:16px">${saved.map((t, i) => row(t, i, "saved")).join("")}</div>` : `<div class="qbar"><button class="pill pill-acc sm" data-addsong="liked">${icon("plus")}Add song</button></div><p class="empty">Nothing liked yet. Tap the heart on any song, or add songs directly.</p>`;
  } else {
    b.innerHTML = `<div class="qbar"><button class="pill pill-acc sm" data-newpl>${icon("plus")}New playlist</button><button class="pill sm glass" data-addsong="">${icon("plus")}Add song</button><button class="pill sm glass" data-gosettings>Import from link</button></div>` +
      (playlists.length ? `<div class="plgrid">${playlists.map((p) => `<div class="plc pop" data-pl="${p.id}"><div class="art" style="${art(p.tracks[0])}"></div><b>${esc(p.name)}</b><span>${p.tracks.length} songs</span></div>`).join("")}</div>` : `<p class="empty">No playlists yet. Create one, or import a Spotify / YouTube Music link.</p>`);
  }
  popIn(b);
}
let plRecsCache = { key: "", tracks: [] };
async function loadPlaylistRecs(pl, refresh = false) {
  const box = $("#pl-recs");
  if (!box || !pl || virtualPl) return;
  const seedTrack = (pl.tracks || []).find((t) => YT_ID.test(vid(t.url))) || getRecent().find((t) => YT_ID.test(vid(t.url))) || saved.find((t) => YT_ID.test(vid(t.url)));
  const seedId = seedTrack ? vid(seedTrack.url) : "";
  const key = `${pl.id}:${seedId}:${(pl.tracks || []).length}`;
  if (!seedId) {
    box.innerHTML = "";
    return;
  }
  if (!refresh && plRecsCache.key === key && plRecsCache.tracks.length) {
    renderPlaylistRecsBox(plRecsCache.tracks, pl.id);
    return;
  }
  try {
    const taste = buildTastePayload();
    const have = new Set((pl.tracks || []).map((t) => vid(t.url)));
    const d = await api("/api/radio", {
      method: "POST",
      headers: JSON_H,
      body: JSON.stringify({
        v: seedId,
        seeds: (pl.tracks || []).slice(0, 3).map((t) => vid(t.url)),
        artists: taste.artists,
        likedIds: taste.likedIds,
        recentIds: taste.recentIds,
        skippedIds: taste.skippedIds,
        queueIds: [...have],
      }),
    });
    const recs = (d.tracks || []).filter((t) => !have.has(vid(t.url))).slice(0, 8);
    plRecsCache = { key, tracks: recs };
    if (curPl === pl.id && curView === "playlist") renderPlaylistRecsBox(recs, pl.id);
  } catch (e) {}
}
function renderPlaylistRecsBox(recs, plId) {
  const box = $("#pl-recs");
  if (!box) return;
  if (!recs || !recs.length) { box.innerHTML = ""; return; }
  lists.plrec = recs;
  box.innerHTML = `<div class="card-sec glass rec-box"><div class="sec-head"><div><h4>Recommended songs</h4><p>Based on what's in this playlist</p></div><div class="sec-tools"><button class="pill sm glass" data-plrecrefresh="${esc(plId)}">Refresh</button></div></div><div class="rows">${recs.map((t, i) => `<div class="row pop" data-l="plrec" data-i="${i}"><div class="art" style="${art(t)}"></div><div class="t"><b>${esc(t.title)}</b><span>${esc(t.uploader || "")}${t.duration ? " • " + fmt(t.duration) : ""}</span></div><button class="pill sm glass" data-addtopl="${esc(plId)}" data-i="${i}">${icon("plus", "s")}Add</button></div>`).join("")}</div></div>`;
  popIn(box);
}
function renderPlaylist() {
  const p = virtualPl || playlists.find((x) => x.id === curPl); if (!p) { back(); return; }
  lists.pl = p.tracks || [];
  $("#view-title").textContent = p.name;
  const isVirt = Boolean(virtualPl);
  const cover = p.thumbnail || (lists.pl[0] ? poster(lists.pl[0]) : "");
  const badge = p.kind || (isVirt ? "Collection" : "Playlist");
  const artistLink = p.artist ? `<button class="alb-artist-link" data-artist="${esc(p.artist)}" type="button">${esc(p.artist)}</button>` : "";
  const metaParts = [artistLink, p.year ? esc(p.year) : "", `${lists.pl.length} song${lists.pl.length === 1 ? "" : "s"}`].filter(Boolean);
  const subHtml = p.artist ? metaParts.join(" • ") : (p.subtitle ? `${esc(p.subtitle)} • ${lists.pl.length} songs` : `${lists.pl.length} songs`);
  const actionBtn = isVirt
    ? `<button class="pill sm glass" data-plsave>${icon("plus")}Save playlist</button>`
    : `<button class="pill sm glass" data-addsong="${esc(p.id)}">${icon("plus")}Add songs</button><button class="pill sm glass" data-plrename title="Rename playlist">${icon("edit")}Rename</button><button class="pill sm glass" data-pldel>${icon("trash")}Delete</button>`;

  const heroHtml = `<div class="alb-hero glass">
    <div class="art alb-cover" style="${cover ? `background-image:url('${esc(cover)}')` : ""}"></div>
    <div class="alb-meta">
      <span class="alb-kind">${esc(badge)}</span>
      <h2>${esc(p.name)}</h2>
      <p class="alb-sub">${subHtml}</p>
      <div class="qbar">
        <button class="pill pill-acc sm" data-plplay>${icon("play")}Play</button>
        <button class="pill sm glass" data-plshuf>${icon("shuffle")}Shuffle</button>
        ${actionBtn}
      </div>
    </div>
  </div>`;

  const albumsHtml = p.albums && p.albums.length
    ? shelf("Albums & Singles", `Releases by ${p.name}`, `<div class="hscroll">${p.albums.map(albcard).join("")}</div>`)
    : "";

  const tracksHtml = lists.pl.length
    ? `<div class="rows glass-list" style="margin-top:16px">${lists.pl.map((t, i) => row(t, i, "pl")).join("")}</div>`
    : `<p class="empty">${p.loading ? "Loading songs…" : (isVirt ? "No songs found." : "Empty playlist. Click + Add songs or use + on any song to add it here.")}</p>`;

  const recsHtml = !isVirt ? `<div id="pl-recs"></div>` : "";
  $("#pl-body").innerHTML = heroHtml + albumsHtml + tracksHtml + recsHtml;
  popIn($("#pl-body"));
  if (!isVirt) loadPlaylistRecs(p);
}

async function openAlbumView(a) {
  if (!a) return;
  const reqId = "alb_" + Date.now();
  virtualPl = {
    reqId,
    id: a.browseId || a.id || reqId,
    name: a.title || a.name || "Album",
    artist: a.artist || "",
    year: a.year || "",
    kind: a.kind || "Album",
    thumbnail: a.thumbnail || "",
    tracks: [],
    loading: true,
  };
  curPl = null;
  renderPlaylist();
  if (curView !== "playlist") push("playlist");
  try {
    const qs = new URLSearchParams();
    if (a.browseId || a.id) qs.set("id", a.browseId || a.id);
    if (a.title || a.name) qs.set("title", a.title || a.name);
    if (a.artist) qs.set("artist", a.artist);
    const d = await api(`/api/album?${qs}`);
    if (virtualPl && virtualPl.reqId === reqId) {
      virtualPl.name = (d.title && d.title !== "Album") ? d.title : virtualPl.name;
      virtualPl.artist = (d.artist && d.artist !== "Various Artists") ? d.artist : virtualPl.artist;
      virtualPl.year = d.year || virtualPl.year;
      virtualPl.thumbnail = d.thumbnail || virtualPl.thumbnail;
      virtualPl.tracks = d.tracks || [];
      virtualPl.loading = false;
      renderPlaylist();
    }
  } catch (e) {
    if (virtualPl && virtualPl.reqId === reqId) {
      virtualPl.loading = false;
      renderPlaylist();
    }
    toast("Couldn't load album songs");
  }
}

async function openArtistView(name) {
  const reqId = "art_" + Date.now();
  virtualPl = { reqId, id: "artist_" + name, name, kind: "Artist", subtitle: "Top songs & albums", tracks: [], albums: [], loading: true };
  curPl = null;
  renderPlaylist();
  if (curView !== "playlist") push("playlist");
  try {
    const d = await api(`/api/search?q=${encodeURIComponent(name)}&n=18`);
    if (virtualPl && virtualPl.reqId === reqId) {
      virtualPl.tracks = d.tracks || [];
      virtualPl.albums = d.albums || [];
      if (!virtualPl.thumbnail && virtualPl.tracks[0]) virtualPl.thumbnail = poster(virtualPl.tracks[0]);
      virtualPl.loading = false;
      renderPlaylist();
    }
  } catch (e) {
    if (virtualPl && virtualPl.reqId === reqId) { virtualPl.loading = false; renderPlaylist(); }
    toast("Couldn't load artist tracks");
  }
}
function renderPcSidebarLib() {
  const cnt = $("#pc-liked-cnt");
  if (cnt) cnt.textContent = String(saved.length);
  const plBox = $("#pc-pl-list");
  if (!plBox) return;
  plBox.innerHTML = playlists.length
    ? playlists.map((p) => `<button class="pc-pl-item" data-pl="${esc(p.id)}" title="${esc(p.name)}"><span class="pc-pl-dot" style="${art(p.tracks[0])}"></span><span>${esc(p.name)}</span><em>${p.tracks.length}</em></button>`).join("")
    : `<p class="pc-pl-empty">No playlists yet</p>`;
}
function renderPcPanel() {
  const qBox = $("#pc-panel-queue"), lWrap = $("#pc-panel-lyr-wrap"), lBox = $("#pc-panel-lyrics");
  if (!qBox || !lBox) return;
  $$("#pc-pseg button").forEach((b) => b.classList.toggle("on", b.dataset.pcp === pcPanelTab));
  $("#pc-btn-queue") && $("#pc-btn-queue").classList.toggle("on", pcPanelOpen && pcPanelTab === "queue");
  $("#pc-btn-lyrics") && $("#pc-btn-lyrics").classList.toggle("on", pcPanelOpen && pcPanelTab === "lyrics");
  qBox.classList.toggle("hidden", pcPanelTab !== "queue");
  if (lWrap) lWrap.classList.toggle("hidden", pcPanelTab !== "lyrics");
  else lBox.classList.toggle("hidden", pcPanelTab !== "lyrics");
  if (!queue.length) {
    qBox.innerHTML = `<p class="empty">Queue is empty. Play any song or album to start.</p>`;
  } else {
    const now = queue[0], up = queue.slice(1);
    qBox.innerHTML = `<div class="qsec">Now playing</div><div class="rows"><div class="row qrow now"><div class="art" style="${art(now)}"></div><div class="t"><b>${esc(now.title)}</b><span>${esc(now.uploader || "")}</span></div></div></div>` +
      (up.length ? `<div class="qsec">Up next (${up.length})</div><div class="rows">${up.map((t, i) => `<div class="row qrow" data-qj="${i + 1}"><div class="art" style="${art(t)}"></div><div class="t"><b>${esc(t.title)}</b><span>${esc(t.uploader || "")}</span></div><button class="del" data-qrm="${i + 1}" title="Remove">${icon("close")}</button></div>`).join("")}</div>` : `<p class="empty">Nothing up next.</p>`);
  }
  if (typeof pcAml !== "undefined" && pcAml) {
    if (pcPanelOpen && pcPanelTab === "lyrics" && lyr.lines && lyr.lines.length) pcAml.start();
    else pcAml.stop();
  }
}
function setPcPanel(open, tab) {
  if (tab) pcPanelTab = tab;
  pcPanelOpen = open;
  document.body.classList.toggle("pc-panel-open", pcPanelOpen);
  $("#pc-panel-btn") && $("#pc-panel-btn").classList.toggle("on", pcPanelOpen);
  if (pcPanelOpen && pcPanelTab === "lyrics") ensureLyricsForCurrent();
  renderPcPanel();
}
let queueRecsCache = { key: "", tracks: [] };
async function loadQueueRecs() {
  const box = $("#queue-recs");
  if (!box) return;
  const seed = queue[0] && YT_ID.test(vid(queue[0].url)) ? vid(queue[0].url) : (getRecent().find((t) => YT_ID.test(vid(t.url))) ? vid(getRecent().find((t) => YT_ID.test(vid(t.url))).url) : "");
  if (!seed) { box.innerHTML = ""; return; }
  const qIds = queue.map((t) => vid(t.url));
  const key = `${seed}:${qIds.length}`;
  if (queueRecsCache.key === key && queueRecsCache.tracks.length) {
    renderQueueRecsBox(queueRecsCache.tracks);
    return;
  }
  try {
    const taste = buildTastePayload();
    const d = await api("/api/radio", {
      method: "POST",
      headers: JSON_H,
      body: JSON.stringify({
        v: seed,
        seeds: taste.seeds,
        artists: taste.artists,
        likedIds: taste.likedIds,
        recentIds: taste.recentIds,
        skippedIds: taste.skippedIds,
        queueIds: qIds,
      }),
    });
    const have = new Set(qIds);
    const recs = (d.tracks || []).filter((t) => !have.has(vid(t.url))).slice(0, 8);
    queueRecsCache = { key, tracks: recs };
    if (curView === "queue") renderQueueRecsBox(recs);
  } catch (e) {}
}
function renderQueueRecsBox(recs) {
  const box = $("#queue-recs");
  if (!box) return;
  if (!recs || !recs.length) { box.innerHTML = ""; return; }
  lists.qrec = recs;
  box.innerHTML = `<div class="card-sec glass rec-box"><div class="sec-head"><div><h4>Recommended for your queue</h4><p>Inspired by your current mix</p></div></div><div class="rows">${recs.map((t, i) => `<div class="row pop" data-l="qrec" data-i="${i}"><div class="art" style="${art(t)}"></div><div class="t"><b>${esc(t.title)}</b><span>${esc(t.uploader || "")}${t.duration ? " • " + fmt(t.duration) : ""}</span></div><button class="pill sm glass" data-addtoq="${i}">${icon("plus", "s")}Queue</button></div>`).join("")}</div></div>`;
  popIn(box);
}
function renderQueue() {
  viewDirty.queue = false;
  cfRender();
  $("#q-count").textContent = `${queue.length} song${queue.length === 1 ? "" : "s"}`;
  $("#auto-btn").classList.toggle("on", S.autoplay);
  const b = $("#queue-body");
  if (!queue.length) {
    b.innerHTML = `<p class="empty">Queue is empty. Play a song, click + Add song, or use ⋯ → Add to queue.</p>`;
    renderPcPanel();
    loadQueueRecs();
    return;
  }
  const now = queue[0], up = queue.slice(1);
  b.innerHTML = `<div class="qsec">Now playing</div><div class="rows glass-list"><div class="row qrow now"><div class="art" style="${art(now)}"></div><div class="t"><b>${esc(now.title)}</b><span>${esc(now.uploader || "")}</span></div></div></div>` +
    (up.length ? `<div class="qsec">Next up</div><div class="rows glass-list">${up.map((t, i) => `<div class="row qrow" data-qj="${i + 1}"><span class="grip" data-grip title="Drag to reorder">${icon("grip")}</span><div class="art" style="${art(t)}"></div><div class="t"><b>${esc(t.title)}</b><span>${esc(t.uploader || "")}</span></div><button class="del" data-qrm="${i + 1}" title="Remove">${icon("close")}</button></div>`).join("")}</div>` : `<p class="empty">Nothing up next.</p>`);
  renderPcPanel();
  if (curView === "queue") loadQueueRecs();
}
function renderStats() {
  viewDirty.stats = false;
  const arts = Object.entries(ST.artists).sort((a, b) => b[1] - a[1]).slice(0, 5), songs = Object.values(ST.plays).sort((a, b) => b.c - a.c).slice(0, 6);
  const max = arts[0] ? arts[0][1] : 1, total = Object.values(ST.plays).reduce((n, p) => n + p.c, 0);
  const w = getWrapped2026Data();
  lists.top = songs;
  const wrapCard = `<div class="wrap-banner pop" data-wrapped role="button" tabindex="0" style="margin-top:20px">
    <div class="wrap-banner-txt">
      <div class="wrap-banner-kicker">${icon("sparkles", "s")} 2026 WRAPPED</div>
      <h3>Experience your 2026 Wrapped</h3>
      <p>${w.totalMin > 0 ? `${w.totalMin} min • Top artist: ${esc(w.topArtists[0] ? w.topArtists[0].name : "MixTape")} • ${esc(w.personality.title)}` : "Interactive year-in-review story & shareable card"}</p>
    </div>
    <span class="wrap-banner-cta">${icon("play", "s")} Launch</span>
  </div>`;
  $("#stats-body").innerHTML = wrapCard + `<div class="stat-grid"><div class="stat glass"><span>Listening time</span><b>${dur(ST.sec)}</b></div><div class="stat glass"><span>Songs played</span><b>${total}</b></div></div>` +
    `<div class="card-sec glass"><h4 style="margin-bottom:10px">Top artists</h4>${arts.length ? arts.map(([n, s]) => `<div class="bar-row"><b>${esc(n)}</b><i style="--w:${(s / max) * 100}%"></i><em>${dur(s)}</em></div>`).join("") : `<p class="empty">Play some songs and your stats show up here.</p>`}</div>` +
    (songs.length ? `<div class="card-sec glass"><h4 style="margin-bottom:10px">Top songs</h4><div class="rows">${songs.map((t, i) => row(t, i, "top")).join("")}</div></div>` : "");
  popIn($("#stats-body"));
}
function refreshMarks() {
  $$("[data-sv]").forEach((b) => b.classList.toggle("on", isSaved((lists[b.dataset.l] || [])[+b.dataset.i])));
  $$(".row[data-l]").forEach((r) => r.classList.toggle("active", isCur((lists[r.dataset.l] || [])[+r.dataset.i])));
  $("#p-like").classList.toggle("on", isSaved(meta));
  $("#pc-like") && $("#pc-like").classList.toggle("on", isSaved(meta));
  $("#fs-like") && $("#fs-like").classList.toggle("on", isSaved(meta));
}

/* ---------------- data (browser localStorage) ---------------- */
function getSaved() { return store("sv-liked") || []; }
function setSaved(list) { saved = list; store("sv-liked", saved); viewDirty.library = true; }
function getPlaylists() { return store("sv-playlists") || []; }
function setPlaylists(list) { playlists = list; store("sv-playlists", playlists); viewDirty.library = true; viewDirty.settings = true; }

function loadSaved() {
  saved = getSaved();
  if (curView === "library") renderLibrary(); else viewDirty.library = true;
  renderTiles(); refreshMarks(); renderPcSidebarLib();
}
const homeSig = (secs) => (secs || []).map((s) => `${s.kind}:${s.title}:${(s.tracks || []).length}:${(s.tracks?.[0]?.id || s.tracks?.[0]?.name || "")}:${(s.tracks?.[1]?.id || s.tracks?.[1]?.name || "")}`).join("|");
async function loadHome() {
  const cachedHome = store("sv-home");
  let paintedCached = false;
  if (cachedHome && Array.isArray(cachedHome.secs) && cachedHome.secs.length && !homeSecs.length) {
    homeSecs = cachedHome.secs;
    renderHome();
    refreshMarks();
    paintedCached = true;
  }
  try {
    const taste = buildTastePayload();
    const gl = ((navigator.language || "").split("-")[1] || "").slice(0, 2);
    const h = new Date().getHours();
    const hasPersonal = taste.seeds.length || taste.artists.length || taste.genres.length || taste.recentIds.length || taste.likedIds.length;
    const data = hasPersonal
      ? await api("/api/home", { method: "POST", headers: JSON_H, body: JSON.stringify({ h, gl, ...taste }) })
      : await api(`/api/home?h=${h}&gl=${encodeURIComponent(gl)}`);
    const fresh = data.sections || [];
    if (fresh.length) {
      const sameLayout = paintedCached && homeSig(fresh) === homeSig(homeSecs);
      homeSecs = fresh;
      store("sv-home", { t: Date.now(), secs: fresh });
      if (sameLayout) return;
    } else if (!homeSecs.length) homeSecs = [];
  } catch (e) {
    if (!homeSecs.length) homeSecs = [];
  }
  renderHome(); refreshMarks();
}
async function loadPlaylists() {
  playlists = getPlaylists();
  renderPcSidebarLib();
  if (curView === "library") renderLibrary(); else viewDirty.library = true;
  if (curView === "playlist") renderPlaylist();
  if (curView === "settings") renderSettings(); else viewDirty.settings = true;
}
function toggleSave(t) {
  if (!t) return;
  saved = getSaved();
  const idx = saved.findIndex((s) => vid(s.url) === vid(t.url));
  if (idx >= 0) {
    saved.splice(idx, 1);
    toast("Removed from liked");
  } else {
    saved.unshift(slim(t));
    toast("Added to liked songs");
  }
  setSaved(saved);
  loadSaved();
}
async function fixPosters() {
  let fixed = 0;
  for (const t of saved) {
    if (fixed >= 3) break;
    const k = vid(t.url);
    if (artCache[k] || /googleusercontent|ggpht/.test(t.thumbnail || "")) continue;
    try {
      const a = (await api(`/api/search?q=${encodeURIComponent(t.title + " " + (t.uploader || ""))}&n=1`)).tracks[0];
      if (a && /googleusercontent|ggpht/.test(a.thumbnail || "")) {
        artCache[k] = a.thumbnail; store("sv-art", artCache);
        fixed++;
        if (curView === "library") renderLibrary(); else viewDirty.library = true;
        renderTiles();
      }
    } catch (e) {}
  }
}
function addRecent(t) { if (!t || t.isLocal) return; const r = getRecent().filter((x) => vid(x.url) !== vid(t.url)); r.unshift(slim(t)); store("sv-recent", r.slice(0, 20)); }
function countPlay(t) {
  if (!t || t.isLocal) return;
  const k = vid(t.url), p = ST.plays[k] || { ...slim(t), c: 0 };
  p.c++;
  if (!p.thumbnail && poster(t)) p.thumbnail = poster(t);
  ST.plays[k] = p;
  const now = new Date();
  if (now.getFullYear() === 2026) {
    const y = ensure2026();
    const yp = y.plays[k] || { ...slim(t), c: 0, sec: 0 };
    yp.c++;
    if (!yp.thumbnail && poster(t)) yp.thumbnail = poster(t);
    y.plays[k] = yp;
    const a = first(t.uploader);
    if (a && a !== "Unknown") {
      const ya = y.artists[a] || { sec: 0, c: 0 };
      ya.c++;
      y.artists[a] = ya;
    }
    const dayKey = now.toISOString().slice(0, 10);
    if (!y.days.includes(dayKey)) { y.days.push(dayKey); if (y.days.length > 366) y.days.shift(); }
  }
  statDirty = true;
  viewDirty.stats = true;
}
setInterval(() => {
  if (statDirty) { store("sv-stats", ST); statDirty = false; }
  if (tasteDirty) { store("sv-taste", TASTE); tasteDirty = false; }
}, 8000);
addEventListener("pagehide", () => { store("sv-stats", ST); store("sv-taste", TASTE); });

/* ---------------- sheet + modal ---------------- */
const openSheet = (h) => { $("#sheet").innerHTML = h; $("#sheet").classList.add("open"); $("#sheet-back").classList.add("open"); };
const closeSheet = () => { $("#sheet").classList.remove("open"); $("#sheet-back").classList.remove("open"); };
const openModal = (h) => { $("#modal").innerHTML = h; $("#modal-back").classList.add("open"); };
const closeModal = () => $("#modal-back").classList.remove("open");
$("#sheet-back").onclick = closeSheet;
$("#modal-back").onclick = (e) => { if (e.target.id === "modal-back") closeModal(); };
let menuT = null, menuL = null, lastCard = null;
function showMenu(t, l) {
  menuT = t; menuL = l;
  const items = [["playnext", "playnext", "Play next"], ["queue", "plus", "Add to queue"], ["playlist", "plist", "Add to playlist"], ["like", "heart", isSaved(t) ? "Remove from liked" : "Add to liked"], ["share", "share", "Share link"]];
  if (l === "pl") items.push(["rmpl", "trash", "Remove from playlist"]);
  if (l === "player") items.unshift(["openq", "queue", "Open queue"]);
  openSheet(`<div class="sh-head"><div class="art" style="${art(t)}"></div><div><b>${esc(t.title)}</b><span>${esc(t.uploader || "")}</span></div></div>` + items.map(([a, ic, lb]) => `<button class="it" data-act="${a}">${icon(ic)}${lb}</button>`).join(""));
}
$("#sheet").addEventListener("click", async (e) => {
  const a = e.target.closest("[data-act]"); if (!a) return;
  const t = menuT, act = a.dataset.act; closeSheet();
  if (act === "playnext") playNext(t);
  else if (act === "queue") addToQueue(t);
  else if (act === "playlist") pickPlaylist(t);
  else if (act === "like") toggleSave(t);
  else if (act === "share") shareLink(t);
  else if (act === "openq") { closePlayer(); push("queue"); }
  else if (act === "rmpl") {
    playlists = getPlaylists();
    const p = playlists.find((x) => x.id === curPl);
    const i = p ? p.tracks.findIndex((x) => vid(x.url) === vid(t.url)) : -1;
    if (p && i >= 0) {
      p.tracks.splice(i, 1);
      setPlaylists(playlists);
      toast("Removed from playlist");
      loadPlaylists();
    }
  }
});
function pickPlaylist(t) {
  menuT = t;
  playlists = getPlaylists();
  openModal(`<h3>Add to playlist</h3>${playlists.map((p) => `<button class="opt" data-addpl="${p.id}"><div class="art" style="${art(p.tracks[0])}"></div><div><b>${esc(p.name)}</b><span style="color:var(--mut);font-size:.85rem">${p.tracks.length} songs</span></div></button>`).join("")}<input class="txt" id="np-name" placeholder="New playlist name" maxlength="60" style="margin-top:12px" /><button class="pill pill-acc" data-npcreate>Create & add</button>`);
}
function newPlaylistModal() { menuT = null; openModal(`<h3>New playlist</h3><input class="txt" id="np-name" placeholder="Playlist name" maxlength="60" /><button class="pill pill-acc" data-npcreate>Create</button>`); setTimeout(() => $("#np-name") && $("#np-name").focus(), 300); }
$("#modal").addEventListener("click", async (e) => {
  const add = e.target.closest("[data-addpl]"), mk = e.target.closest("[data-npcreate]");
  try {
    if (add) {
      const pid = add.dataset.addpl;
      playlists = getPlaylists();
      const pl = playlists.find((p) => p.id === pid);
      if (pl && menuT) {
        if (!pl.tracks.some((t) => vid(t.url) === vid(menuT.url))) {
          pl.tracks.push(slim(menuT));
          setPlaylists(playlists);
          toast("Added to playlist");
        } else {
          toast("Already in playlist");
        }
      }
      closeModal();
      loadPlaylists();
    }
    if (mk) {
      const name = ($("#np-name").value || "").trim() || "New playlist";
      playlists = getPlaylists();
      const newPl = {
        id: "pl_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        name,
        tracks: menuT ? [slim(menuT)] : []
      };
      playlists.push(newPl);
      setPlaylists(playlists);
      closeModal();
      toast(`Created “${newPl.name}”`);
      loadPlaylists();
    }
    const ls = e.target.closest("[data-lsrc]"); if (ls && !ls.disabled) { closeModal(); if (meta) loadLyrics(meta, ls.dataset.lsrc); }
    if (e.target.closest("[data-carddl]") && lastCard) { const a = document.createElement("a"); a.href = lastCard.toDataURL("image/png"); a.download = "mixtape-lyrics.png"; a.click(); }
    if (e.target.closest("[data-cardshare]") && lastCard) lastCard.toBlob(async (b) => { const f = new File([b], "mixtape-lyrics.png", { type: "image/png" }); try { const shareData = { files: [f], title: meta.title, text: `${meta.title} • ${meta.uploader || ""}` }; if (YT_ID.test(vid(meta.url))) shareData.url = `https://music.youtube.com/watch?v=${vid(meta.url)}`; if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share(shareData); else { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "mixtape-lyrics.png"; a.click(); } } catch (er) {} });
    if (e.target.closest("[data-cardlink]") && meta) shareLink(meta);
  } catch (er) { toast("Error: " + er.message); }
});
async function shareLink(t) {
  const id = vid(t.url);
  if (!YT_ID.test(id)) { toast("Local tracks don't have a shareable web link"); return; }
  const url = `https://music.youtube.com/watch?v=${id}`;
  try { if (navigator.share) { await navigator.share({ title: t.title, text: `${t.title} • ${t.uploader || ""}`, url }); return; } await navigator.clipboard.writeText(url); toast("Link copied"); } catch (e) {}
}

/* ---------------- queue + playback ---------------- */
function setPlayingUI(p) {
  const i = icon(p ? "pause" : "play");
  $("#play-pause-btn").innerHTML = i; $("#l-play").innerHTML = i; $("#mini-play").innerHTML = i; if ($("#pc-play")) $("#pc-play").innerHTML = i; if ($("#fs-play")) $("#fs-play").innerHTML = i;
  $("#mini").classList.toggle("playing", p); $("#player").classList.toggle("playing", p);
  if ("mediaSession" in navigator) navigator.mediaSession.playbackState = p ? "playing" : "paused";
}
function marquee() {
  const h = $("#p-title"); h.classList.remove("marq"); h.style.removeProperty("--d");
  requestAnimationFrame(() => { const d = h.offsetWidth - h.parentElement.clientWidth; if (d > 6) { h.style.setProperty("--d", d + "px"); h.style.setProperty("--t", d / 45 + 4 + "s"); h.classList.add("marq"); } });
}
function setMeta(m) {
  meta = m;
  const st = art(m), p = poster(m), a1 = first(m.uploader);
  const hqSt = p ? `background-image:url('${safeUrl(p)}')` : st;
  $("#mini").classList.remove("hidden");
  $("#mini-art").setAttribute("style", st); $("#mini-title").textContent = m.title; $("#mini-artist").textContent = a1;
  if ($("#pc-art")) { $("#pc-art").setAttribute("style", st); $("#pc-title").textContent = m.title; $("#pc-artist").textContent = a1; $("#pc-artist").dataset.artist = a1; }
  $("#p-poster").setAttribute("style", hqSt); $("#l-bg").setAttribute("style", hqSt); if ($("#p-fluid-bg")) $("#p-fluid-bg").setAttribute("style", hqSt);
  $("#p-title").textContent = m.title;
  $("#p-artist").textContent = a1;
  if (a1) { $("#p-artist").dataset.artist = a1; $("#p-artist").style.cursor = "pointer"; }
  else { delete $("#p-artist").dataset.artist; $("#p-artist").style.cursor = ""; }
  marquee();
  $("#l-title").textContent = `${m.title}${a1 ? " • " + a1 : ""}`; $("#p-src").textContent = m.title || srcLabel;
  document.title = `MixTape - ${m.title}`;
  themeFrom(p); refreshMarks(); cfRender();
  if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({
    title: m.title,
    artist: m.uploader || "",
    album: srcLabel || "MixTape",
    artwork: p ? [
      { src: p, sizes: "96x96", type: "image/jpeg" },
      { src: p, sizes: "192x192", type: "image/jpeg" },
      { src: p, sizes: "512x512", type: "image/jpeg" },
    ] : [],
  });
}
const qual = () => (S.quality === "auto" ? (navigator.connection && (navigator.connection.saveData || /2g|3g/.test(navigator.connection.effectiveType || "")) ? "medium" : "high") : S.quality);
const YT_ID = /^[\w-]{11}$/;
/* Plays through the live YouTube iframe. Returns true when handled (played, waiting for a tap, or superseded),
   false when the caller should fall back to the direct stream (embedding blocked, API unreachable, ...). */
async function playViaIframe(t, id, my, commit, startSec = 0) {
  try {
    engine.use("youtube"); applyVol();
    if (t.title && t.title !== t.url) commit({ ...t });
    codecStub.textContent = FMT === "opus" ? "Opus" : "AAC";
    await engine.loadAndPlay(id, +S.speed, startSec);
  } catch (err) {
    if (my !== playSeq || err.code === "superseded") return true;
    if (err.code !== "blocked") { toast(`YouTube player: ${err.message}. Streaming directly instead.`); return false; }
    toast("Tap play to start");
  }
  if (my !== playSeq) return true;
  const m = ytEngine.videoData(), full = { ...t };
  if (!t.title || t.title === t.url) full.title = m.title || t.title;
  if (!t.uploader) full.uploader = m.author;
  if (!poster(t)) full.thumbnail = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  if (!t.duration) full.duration = Math.round(engine.duration) || 0;
  commit(full);
  setPlayingUI(!engine.paused);
  return true;
}
let _saveSessTimer = 0;
function saveSessionDeferred() {
  if (_saveSessTimer) return;
  const run = () => { _saveSessTimer = 0; saveSession(); };
  if (typeof requestIdleCallback === "function") _saveSessTimer = requestIdleCallback(run, { timeout: 2500 });
  else _saveSessTimer = setTimeout(run, 400);
}
function saveSession() {
  try {
    const q = queue.filter((t) => t && !t.isLocal).slice(0, 40).map(slim);
    if (!q.length) { localStorage.removeItem("sv-session"); return; }
    const tNow = Math.max(0, Math.floor(engine.src ? (engine.currentTime || 0) : (resumeSec || 0)));
    const dNow = Math.max(0, Math.floor((Number.isFinite(engine.duration) && engine.duration) || (queue[0] && queue[0].duration) || 0));
    store("sv-session", {
      queue: q,
      hist: hist.filter((t) => t && !t.isLocal).slice(-20).map(slim),
      srcLabel,
      shuffleOn: !!shuffleOn,
      repeatMode: repeatMode || 0,
      curVol,
      time: tNow,
      dur: dNow,
    });
  } catch (e) {}
}
function paintTimeUI(t, d) {
  if (!Number.isFinite(d) || d <= 0) return;
  const p = Math.max(0, Math.min(100, (t / d) * 100));
  $$(".seek").forEach((e) => e.style.setProperty("--p", p));
  if (innerWidth < 960 && $("#mini-prog")) $("#mini-prog").style.width = `${p}%`;
  const ts = fmt(t), ls = "-" + fmt(Math.max(0, d - t));
  [$("#current-time"), $("#l-cur"), $("#pc-cur")].filter(Boolean).forEach((e) => (e.textContent = ts));
  [$("#duration-time"), $("#l-left"), $("#pc-left")].filter(Boolean).forEach((e) => (e.textContent = ls));
}
function syncPlaybackModes() {
  $("#shuffle-btn") && $("#shuffle-btn").classList.toggle("on", !!shuffleOn);
  $("#pc-shuffle") && $("#pc-shuffle").classList.toggle("on", !!shuffleOn);
  $("#repeat-btn") && $("#repeat-btn").classList.toggle("on", repeatMode > 0);
  $("#repeat-btn") && $("#repeat-btn").classList.toggle("one", repeatMode === 2);
  const rem = $("#repeat-btn em"); if (rem) rem.textContent = repeatMode === 2 ? "1" : "";
  $("#pc-repeat") && $("#pc-repeat").classList.toggle("on", repeatMode > 0);
  $("#pc-repeat") && $("#pc-repeat").classList.toggle("one", repeatMode === 2);
  const pem = $("#pc-repeat em"); if (pem) pem.textContent = repeatMode === 2 ? "1" : "";
}
function restoreSession() {
  const s = store("sv-session");
  if (!s || !Array.isArray(s.queue) || !s.queue.length || queue.length) return;
  queue = s.queue.map(withUid);
  hist = Array.isArray(s.hist) ? s.hist.map(withUid) : [];
  origList = [...hist, ...queue].map((t) => ({ ...t }));
  srcLabel = s.srcLabel || "Queue";
  shuffleOn = !!s.shuffleOn;
  repeatMode = s.repeatMode || 0;
  if (typeof s.curVol === "number" && s.curVol >= 0 && s.curVol <= 1) { curVol = s.curVol; applyVol(); syncVolUI(); }
  syncPlaybackModes();
  resumeSec = Math.max(0, Number(s.time) || 0);
  renderQueue();
  setMeta(queue[0]);
  setPlayingUI(false);
  if (s.dur > 0) paintTimeUI(resumeSec, s.dur);
}
async function streamTrack(t, startSec = 0) {
  resumeSec = 0;
  const my = ++playSeq, id = vid(t.url);
  trackStartAt = Date.now();
  trackCompleted = false;
  setMeta({ ...t }); codecStub.textContent = "Loading…"; saveSession();
  let committed = false;
  const commit = (full) => { // runs once per track: queue entry, header, history, stats, lyrics
    if (committed) return; committed = true;
    if (queue[0] && queue[0].uid === t.uid) queue[0] = full;
    setMeta(full); addRecent(full); countPlay(full); loadLyrics(full);
    if (full.title && !poster(full) && !full.isLocal) {
      fetch(`/api/art/hq?title=${encodeURIComponent(full.title)}&artist=${encodeURIComponent(full.uploader || "")}&thumb=${encodeURIComponent(poster(full))}`)
        .then((r) => r.json())
        .then((d) => {
          if (d.artworkUrl && d.artworkUrl !== poster(full)) {
            artCache[vid(full.url)] = d.artworkUrl;
            store("sv-art", artCache);
            full.thumbnail = d.artworkUrl;
            if (meta && vid(meta.url) === vid(full.url)) {
              meta.thumbnail = d.artworkUrl;
              setMeta(meta);
            }
          }
        }).catch(() => {});
    }
  };
  // Local uploaded audio file support
  if (t.isLocal || /^blob:/i.test(t.url)) {
    const playUrl = localTrackUrls.get(t.id || t.url) || t.url;
    if (!/^blob:/i.test(playUrl)) { toast("Local file expired from session — re-add it via Add song."); return; }
    engine.use("stream");
    commit(t);
    codecStub.textContent = "HQ Audio";
    applyVol();
    try {
      await engine.loadAndPlay(playUrl, +S.speed);
      if (my === playSeq) setPlayingUI(true);
    } catch (err) { toast("Couldn't play local file"); }
    return;
  }
  if (S.engine === "youtube" && YT_ID.test(id) && !ytEngine.failed && (await playViaIframe(t, id, my, commit, startSec))) return;
  if (my !== playSeq) return;
  engine.use("stream");
  try {
    const qs = `fmt=${FMT}&quality=${qual()}`;
    const pKey = `${id}|${FMT}|${qual()}`;
    const cachedHit = prefetchCache.get(pKey);
    const m = (cachedHit && cachedHit.exp > Date.now())
      ? cachedHit.data
      : await api(`/api/extract?q=${encodeURIComponent(t.url)}&${qs}`);
    if (cachedHit) prefetchCache.delete(pKey);
    if (my !== playSeq) return;
    const full = { ...t }; if (!t.title || t.title === t.url) full.title = m.title; if (!t.uploader) full.uploader = m.uploader; if (m.thumbnail) { full.thumbnail = m.thumbnail; artCache[vid(t.url)] = m.thumbnail; store("sv-art", artCache); } if (!t.duration) full.duration = m.duration;
    commit(full);
    const isOpus = (m.codec && /opus/i.test(m.codec)) || (m.ext === "opus") || (m.audioUrl && /opus|itag=251|itag=250|itag=249/i.test(m.audioUrl)) || FMT === "opus";
    codecStub.textContent = isOpus ? "Opus" : (m.codec && /aac|mp4a/i.test(m.codec) ? "AAC" : "HQ Audio");
    if (!m || !m.audioUrl) throw new Error("No direct audio stream URL returned");
    applyVol();
    await engine.loadAndPlay(m.audioUrl, +S.speed, startSec);
    if (my !== playSeq) return;
    setPlayingUI(true);
  } catch (err) {
    if (my !== playSeq) return;
    if (S.engine !== "youtube" && YT_ID.test(id) && (await playViaIframe(t, id, my, commit, startSec))) return;
    setPlayingUI(false); kaPause();
    toast(`Error: ${err.message}`);
  }
}
const prefetchCache = new Map();
let prefetchingId = "";
async function prefetchNext() {
  const nxt = queue[1];
  if (!nxt || S.engine === "youtube") return;
  const id = vid(nxt.url);
  if (!id || prefetchingId === id) return;
  const key = `${id}|${FMT}|${qual()}`;
  const hit = prefetchCache.get(key);
  if (hit && hit.exp > Date.now()) return;
  prefetchingId = id;
  try {
    const data = await api(`/api/extract?q=${encodeURIComponent(nxt.url)}&fmt=${FMT}&quality=${qual()}`);
    if (prefetchCache.size > 6) prefetchCache.delete(prefetchCache.keys().next().value);
    prefetchCache.set(key, { exp: Date.now() + 10 * 60e3, data });
  } catch (e) {} finally { if (prefetchingId === id) prefetchingId = ""; }
}
function startCurrent() { if (!queue[0]) return; kaPlay(); viewDirty.queue = true; if (curView === "queue") renderQueue(); else renderPcPanel(); streamTrack(queue[0]); maybeExtend(); }
function playList(list, i, label) {
  if (!list || !list[i]) return;
  origList = list.map((t) => ({ ...t })); hist = list.slice(0, i).map((t) => ({ ...t }));
  queue = list.slice(i).map(withUid); srcLabel = label || srcLabel;
  $("#suggest").classList.add("hidden"); startCurrent();
}
function addToQueue(t) { if (!queue.length) return playList([t], 0, "Queue"); if (queue.some((q) => vid(q.url) === vid(t.url))) return toast("Already in queue"); queue.push(withUid(t)); viewDirty.queue = true; if (curView === "queue") renderQueue(); else renderPcPanel(); saveSessionDeferred(); toast("Added to queue"); }
function playNext(t) { if (!queue.length) return playList([t], 0, "Queue"); queue = queue.filter((q, i) => i === 0 || vid(q.url) !== vid(t.url)); queue.splice(1, 0, withUid(t)); viewDirty.queue = true; if (curView === "queue") renderQueue(); else renderPcPanel(); saveSessionDeferred(); toast("Playing next"); }
async function maybeExtend(force) {
  const cur = queue[0];
  if (!cur || !S.autoplay || extending || (!force && queue.length > 3)) return;
  const seedId = YT_ID.test(vid(cur.url)) ? vid(cur.url) : (getRecent().find((t) => YT_ID.test(vid(t.url))) ? vid(getRecent().find((t) => YT_ID.test(vid(t.url))).url) : "");
  if (!seedId) return;
  extending = true;
  try {
    const taste = buildTastePayload();
    const queueIds = [...queue, ...hist].map((x) => vid(x.url));
    const d = await api("/api/radio", {
      method: "POST",
      headers: JSON_H,
      body: JSON.stringify({
        v: seedId,
        seeds: taste.seeds,
        artists: taste.artists,
        likedIds: taste.likedIds,
        recentIds: taste.recentIds,
        skippedIds: taste.skippedIds,
        queueIds,
      }),
    });
    const have = new Set(queueIds);
    queue.push(...(d.tracks || []).filter((t) => !have.has(vid(t.url))).map(withUid));
    viewDirty.queue = true;
    if (curView === "queue") renderQueue(); else { renderPcPanel(); cfRender(); }
  } catch (e) {} finally { extending = false; }
}
async function next(autoEnded = false) {
  if (!queue.length) return;
  const cur = queue[0];
  if (!autoEnded && cur && !trackCompleted) {
    const t = engine.currentTime || 0, d = engine.duration || 0;
    if (t > 0.5 && t < 20 && (!Number.isFinite(d) || t / d < 0.25)) recordSkip(cur);
  }
  if (shuffleOn && queue.length > 2) { const j = 1 + Math.floor(Math.random() * (queue.length - 1)); const [t] = queue.splice(j, 1); queue.splice(1, 0, t); }
  if (queue.length < 2 && S.autoplay && repeatMode !== 1) await maybeExtend(true);
  if (queue.length > 1) { hist.push(queue.shift()); if (hist.length > 60) hist.shift(); return startCurrent(); }
  if (repeatMode === 1 && origList.length) { queue = origList.map(withUid); hist = []; return startCurrent(); }
  setPlayingUI(false);
}
function prev() { if (engine.currentTime > 4 || !hist.length) { engine.currentTime = 0; return; } queue.unshift(withUid(hist.pop())); startCurrent(); }
const labelOf = (k) => ({ saved: "Liked songs", res: "Search", recent: "History", pl: "Playlist", top: "Top songs", tiles: "Library", mood: "Mood", genre: "Genre" }[k] || "Suggestions");

/* queue drag-to-reorder */
document.addEventListener("pointerdown", (e) => {
  const g = e.target.closest("[data-grip]"); if (!g) return;
  const row = g.closest(".qrow"), rows = [...row.parentElement.children], from = rows.indexOf(row), y0 = e.clientY; let to = from;
  e.preventDefault(); row.classList.add("lift"); try { g.setPointerCapture(e.pointerId); } catch (er) {}
  const mv = (ev) => {
    row.style.transform = `translateY(${ev.clientY - y0}px)`;
    const r = row.getBoundingClientRect(), cy = r.top + r.height / 2, others = rows.filter((x) => x !== row);
    to = others.filter((o) => { const b = o.getBoundingClientRect(); return cy > b.top + b.height / 2; }).length;
    others.forEach((o, i) => o.classList.toggle("drop", i === to));
  };
  const up = () => {
    g.removeEventListener("pointermove", mv); g.removeEventListener("pointerup", up); g.removeEventListener("pointercancel", up);
    if (to !== from) { const arr = queue.slice(1); const [it] = arr.splice(from, 1); arr.splice(to, 0, it); queue = [queue[0], ...arr]; }
    renderQueue();
  };
  g.addEventListener("pointermove", mv); g.addEventListener("pointerup", up); g.addEventListener("pointercancel", up);
});

/* ---------------- search + autocomplete ---------------- */
const qinput = $("#query-input");
const moods = [["Pop", 330], ["Hip Hop", 28], ["Bollywood", 8], ["Punjabi", 45], ["Lo-fi", 200], ["Rock", 260], ["Indie", 150], ["Workout", 350]];
$("#browse").innerHTML = moods.map(([n, h]) => `<button class="btile" data-mood="${n}" style="background:linear-gradient(135deg,hsl(${h} 60% 42%),hsl(${h + 30} 60% 22%))">${n}</button>`).join("");
function resetSearch() {
  searchSeq++; qinput.value = "";
  if ($("#pc-top-input")) $("#pc-top-input").value = "";
  $("#clear-btn").classList.add("hidden");
  $("#pc-top-clear") && $("#pc-top-clear").classList.add("hidden");
  $("#results").innerHTML = "";
  if ($("#search-top-result")) $("#search-top-result").innerHTML = "";
  if ($("#search-albums")) $("#search-albums").innerHTML = "";
  $("#suggest").classList.add("hidden");
  $("#browse").classList.remove("hidden");
}
function openSearch() {
  if (curView !== "search") push("search");
  resetSearch();
  setTimeout(() => {
    const target = innerWidth >= 960 && $("#pc-top-input") ? $("#pc-top-input") : qinput;
    target && target.focus();
  }, 150);
}
async function doSearch(q) {
  const my = ++searchSeq; $("#browse").classList.add("hidden");
  if ($("#search-top-result")) $("#search-top-result").innerHTML = "";
  $("#results").innerHTML = `<div class="skel-block" style="height:200px;margin:8px"></div>`;
  try {
    const d = await api(`/api/search?q=${encodeURIComponent(q)}&n=12`);
    if (my !== searchSeq) return;
    lists.res = d.tracks || [];
    const topBox = $("#search-top-result");
    if (topBox) {
      if (lists.res.length) {
        const top = lists.res[0];
        topBox.innerHTML = `<div class="sr-grid">
          <div class="sr-top-card glass pop" data-l="res" data-i="0">
            <div style="display:flex;align-items:center;gap:14px">
              <div class="art" style="${art(top)}"></div>
              <div style="min-width:0">
                <span class="alb-kind">Top Result</span>
                <h3 title="${esc(top.title)}">${esc(top.title)}</h3>
                <p class="t-artist" data-artist="${esc(first(top.uploader))}">${esc(top.uploader || "Song")}</p>
              </div>
            </div>
            <div class="sr-top-acts">
              <button class="pill pill-acc sm" data-l="res" data-i="0">${icon("play", "s")}Play</button>
              <button class="pill sm glass" data-addq data-l="res" data-i="0">${icon("plus", "s")}Add to playlist</button>
              <button class="sv${isSaved(top) ? " on" : ""}" data-sv data-l="res" data-i="0" title="Like">${icon("heart")}</button>
            </div>
          </div>
          <div class="glass-list rows">${lists.res.slice(0, 4).map((t, i) => row(t, i, "res")).join("")}</div>
        </div>`;
        popIn(topBox);
      } else {
        topBox.innerHTML = "";
      }
    }
    const albBox = $("#search-albums");
    if (albBox) {
      const albs = d.albums || [];
      albBox.innerHTML = albs.length ? shelf("Albums", `Matching albums for “${q}”`, `<div class="hscroll">${albs.map(albcard).join("")}</div>`) : "";
      if (albs.length) popIn(albBox);
    }
    const rest = lists.res.length > 4 ? lists.res.slice(4) : [];
    $("#results").innerHTML = lists.res.length
      ? (topBox ? rest.map((t, i) => row(t, i + 4, "res")).join("") : lists.res.map((t, i) => row(t, i, "res")).join(""))
      : `<p class="empty">No songs found for "${esc(q)}".</p>`;
    popIn($("#results"));
  } catch (e) { if (my === searchSeq) $("#results").innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
}
let suggestSongs = [];
async function suggest(q) {
  try {
    const d = await api(`/api/suggest?q=${encodeURIComponent(q)}`); if (qinput.value.trim() !== q) return;
    const box = $("#suggest");
    const songs = d.songs || [];
    const queries = (d.suggestions || []).filter((s) => s.toLowerCase() !== q.toLowerCase()).slice(0, 6);
    if (!songs.length && !queries.length) { box.classList.add("hidden"); return; }
    suggestSongs = songs;
    let html = "";
    if (songs.length) {
      html += `<div class="suggest-sec-title">Music & Playlists</div>`;
      html += songs.slice(0, 4).map((s, idx) => `
        <button class="suggest-item" data-sgsong="${idx}">
          <img src="${esc(s.thumbnail || '')}" alt="" onerror="this.style.display='none'" />
          <div class="meta">
            <b>${esc(s.title)}</b>
            <span>${esc(s.subtitle || (s.type === 'playlist' ? 'Playlist' : 'Song'))}</span>
          </div>
          <span class="suggest-badge">${esc(s.type || 'Song')}</span>
        </button>
      `).join("");
    }
    if (queries.length) {
      if (songs.length) html += `<div class="suggest-sec-title">Searches</div>`;
      html += queries.map((s) => `<button data-sg="${esc(s)}">${icon("search", "s")}<span>${esc(s)}</span></button>`).join("");
    }
    box.innerHTML = html; box.classList.remove("hidden");
  } catch (e) {}
}
qinput.addEventListener("input", () => {
  const q = qinput.value.trim(); $("#clear-btn").classList.toggle("hidden", !q);
  clearTimeout(searchTimer); clearTimeout(sgTimer);
  if (!q) return resetSearch();
  if (/^https?:\/\//.test(q)) return;
  sgTimer = setTimeout(() => suggest(q), 160); searchTimer = setTimeout(() => doSearch(q), 520);
});
qinput.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return; const q = qinput.value.trim(); if (!q) return;
  clearTimeout(searchTimer); $("#suggest").classList.add("hidden");
  if (/^https?:\/\//.test(q)) playList([{ url: q, title: q, uploader: "", thumbnail: "" }], 0, "Link"); else doSearch(q);
});
$("#clear-btn").onclick = () => { resetSearch(); qinput.focus(); };

/* ---------------- home chips + genres ---------------- */
$$(".chip").forEach((c) => (c.onclick = async () => {
  $$(".chip").forEach((x) => x.classList.toggle("active", x === c));
  const box = $("#mood-shelf"); if (!c.dataset.q) { box.innerHTML = ""; return; }
  bumpGenre(c.textContent, 1.5);
  box.innerHTML = `<div class="skel-block glass" style="height:300px;margin-top:8px"></div>`;
  try { const d = await api(`/api/search?q=${encodeURIComponent(c.dataset.q)}&n=14`); lists.mood = d.tracks; box.innerHTML = shelf(c.textContent, "Picked for this mood", hs(d.tracks, "mood"), "mood"); popIn(box); } catch (e) { box.innerHTML = ""; toast("Error: " + e.message); }
}));
async function startGenre(name) {
  bumpGenre(name, 2);
  try {
    const d = await api(`/api/search?q=${encodeURIComponent(name + " songs")}&n=20`); const pool = d.tracks.slice();
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    lists.genre = pool; toast(`${name} radio`); playList(pool, 0, name);
  } catch (e) { toast("Error: " + e.message); }
}

/* ---------------- global clicks ---------------- */
let drag = null, justDragged = false;
document.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || e.button !== 0) return; const h = e.target.closest(".hscroll"); if (h) drag = { h, x: e.clientX, sl: h.scrollLeft, moved: false }; });
addEventListener("pointermove", (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; drag.h.classList.add("dragging"); } if (drag.moved) drag.h.scrollLeft = drag.sl - dx; });
addEventListener("pointerup", () => { if (!drag) return; const h = drag.h; justDragged = drag.moved; drag = null; setTimeout(() => { h.classList.remove("dragging"); justDragged = false; }, 0); });
const shuffleArr = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
document.addEventListener("click", (e) => {
  if (justDragged) { e.stopPropagation(); return; }
  const g = (s) => e.target.closest(s); let x;
  if ((x = g("[data-hs]"))) { const h = x.closest(".card-sec").querySelector(".hscroll"); return h.scrollBy({ left: +x.dataset.hs * h.clientWidth * 0.85, behavior: "smooth" }); }
  if ((x = g("[data-wrapped]"))) return openWrapped2026();
  if ((x = g("[data-addsong]"))) return openAddSongModal(x.dataset.addsong || "");
  if ((x = g("[data-addq]"))) { e.stopPropagation(); const t = (lists[x.dataset.l] || [])[+x.dataset.i]; if (t) pickPlaylist(t); return; }
  if ((x = g("[data-addtopl]"))) {
    e.stopPropagation();
    const pid = x.dataset.addtopl, t = lists.plrec && lists.plrec[+x.dataset.i];
    if (pid && t) {
      playlists = getPlaylists();
      const pl = playlists.find((p) => p.id === pid);
      if (pl && !pl.tracks.some((x2) => vid(x2.url) === vid(t.url))) {
        pl.tracks.push(slim(t)); setPlaylists(playlists); toast(`Added to ${pl.name}`); loadPlaylists();
      }
    }
    return;
  }
  if ((x = g("[data-plrecrefresh]"))) { const p = playlists.find((pl) => pl.id === x.dataset.plrecrefresh); if (p) loadPlaylistRecs(p, true); return; }
  if ((x = g("[data-addtoq]"))) { e.stopPropagation(); const t = lists.qrec && lists.qrec[+x.dataset.addtoq]; if (t) addToQueue(t); return; }
  if ((x = g("[data-sv]"))) { e.stopPropagation(); return toggleSave(lists[x.dataset.l][+x.dataset.i]); }
  if ((x = g("[data-more]"))) { e.stopPropagation(); return showMenu(lists[x.dataset.l][+x.dataset.i], x.dataset.l); }
  if ((x = g("[data-qrm]"))) { e.stopPropagation(); queue.splice(+x.dataset.qrm, 1); return renderQueue(); }
  if (g("[data-grip]")) return;
  if ((x = g("[data-qj]"))) { const j = +x.dataset.qj; hist.push(...queue.splice(0, j)); return startCurrent(); }
  if ((x = g("[data-shuf]"))) { shuffleOn = true; syncPlaybackModes(); const l = lists[x.dataset.shuf]; return playList(l, Math.floor(Math.random() * l.length), labelOf(x.dataset.shuf)); }
  if ((x = g("[data-mood]"))) { qinput.value = x.dataset.mood + " songs"; $("#clear-btn").classList.remove("hidden"); return doSearch(qinput.value); }
  if ((x = g("[data-sgsong]"))) {
    const s = suggestSongs[+x.dataset.sgsong];
    if (s) {
      $("#suggest").classList.add("hidden");
      const kind = String(s.type || "Song").toLowerCase();
      if (kind === "album" || kind === "playlist") {
        const artistGuess = (s.subtitle || "").replace(/^(Album|Single|EP|Playlist)\s*•\s*/i, "").replace(/\s*•\s*(19|20)\d{2}.*$/i, "").trim();
        return openAlbumView({ id: s.browseId || s.id, browseId: s.browseId || s.id, title: s.title, artist: artistGuess, kind: s.type, thumbnail: s.thumbnail });
      }
      if (kind === "artist") {
        return openArtistView(s.title);
      }
      if (s.url) {
        qinput.value = s.title;
        return playList([{
          url: s.url,
          title: s.title,
          uploader: s.subtitle ? s.subtitle.replace(/^Song\s*•\s*/i, "").replace(/\s*•\s*\d+.*$/i, "") : "",
          thumbnail: s.thumbnail
        }], 0, "Suggestions");
      }
    }
  }
  if ((x = g("[data-album]"))) { const a = albumMap[x.dataset.album]; if (a) return openAlbumView(a); }
  if ((x = g("[data-pcnav]"))) { const v = x.dataset.pcnav; if (v === "search") return openSearch(); if (NAVV.includes(v)) return navTo(v); return push(v); }
  if ((x = g("[data-pclib]"))) { libTab = x.dataset.pclib; renderLibrary(); return navTo("library"); }
  if ((x = g("[data-pcp]"))) { setPcPanel(true, x.dataset.pcp); return; }
  if ((x = g("[data-pclyr]"))) { const t = parseFloat(x.dataset.t); if (Number.isFinite(t)) engine.seek(Math.max(0, t - (lyr.off || 0))); return; }
  if ((x = g("[data-sg]"))) { qinput.value = x.dataset.sg; $("#suggest").classList.add("hidden"); return doSearch(x.dataset.sg); }
  if ((x = g("[data-artist]"))) { e.stopPropagation(); if ($("#player").classList.contains("open")) closePlayer(); return openArtistView(x.dataset.artist); }
  if ((x = g("[data-genre]"))) return startGenre(x.dataset.genre);
  if ((x = g("[data-lib]"))) { libTab = x.dataset.lib; return renderLibrary(); }
  if ((x = g("[data-pl]"))) { virtualPl = null; curPl = x.dataset.pl; renderPlaylist(); return push("playlist"); }
  if ((x = g("[data-cpl]"))) { const cp = curatedPls[x.dataset.cpl]; if (cp) { virtualPl = cp; curPl = null; renderPlaylist(); return push("playlist"); } }
  if (g("[data-plsave]")) {
    if (virtualPl && virtualPl.tracks && virtualPl.tracks.length) {
      playlists = getPlaylists();
      const newPl = { id: "pl_" + Date.now().toString(36), name: virtualPl.name, tracks: virtualPl.tracks.map(slim) };
      playlists.unshift(newPl); setPlaylists(playlists); loadPlaylists(); renderHome();
      toast(`Saved “${newPl.name}” to Library`);
    }
    return;
  }
  if (g("[data-pwainstall]") || g("#pwa-install-btn")) {
    if (pwaPrompt) {
      pwaPrompt.prompt();
      pwaPrompt.userChoice.then((ch) => {
        if (ch && ch.outcome === "accepted") store("sv-installed-icon", root.dataset.icon || getSeasonalKey());
        pwaPrompt = null; $("#pwa-install-btn") && $("#pwa-install-btn").classList.add("hidden"); if (curView === "settings") renderSettings();
      }).catch(() => {});
    }
    return;
  }
  if (g("[data-readdhelp]")) {
    openModal(`<h3>Refresh phone Home Screen icon</h3><p style="color:var(--mut);line-height:1.55;margin-bottom:12px">Your browser has already updated to the <b>${esc(root.dataset.icon || "winter")}</b> icon. Android &amp; iOS lock existing Home Screen icons at install time:</p><ol style="padding-left:18px;line-height:1.6;color:var(--text);margin-bottom:14px"><li>Long-press the MixTape icon on your Home Screen and tap <b>Remove / Uninstall</b>.</li><li>Open MixTape in Chrome (Android) or Safari (iPhone) and tap <b>Install app / Add to Home Screen</b>.</li></ol><button class="pill pill-acc" onclick="this.closest('#modal-back').click()">Got it</button>`);
    return;
  }
  if (g("[data-changename]")) return nameModal();
  if (g("[data-newpl]")) return newPlaylistModal();
  if ((x = g("[data-gosettings]"))) {
    const sec = x.dataset.gosettings;
    push("settings");
    if (sec === "appearance") {
      const card = $("#set-appearance");
      if (card) {
        requestAnimationFrame(() => {
          card.scrollIntoView({ behavior: "smooth", block: "center" });
          card.classList.remove("set-focus");
          void card.offsetWidth;
          card.classList.add("set-focus");
        });
      }
    }
    return;
  }
  if (g("[data-libplay]")) return playList(saved, 0, "Liked songs");
  if (g("[data-libshuf]")) { shuffleOn = true; syncPlaybackModes(); return playList(saved, Math.floor(Math.random() * saved.length), "Liked songs"); }
  if (g("[data-plplay]")) return playList(lists.pl, 0, "Playlist");
  if (g("[data-plshuf]")) { shuffleOn = true; syncPlaybackModes(); const l = lists.pl; return playList(l, Math.floor(Math.random() * l.length), "Playlist"); }
  if (g("[data-plrename]")) {
    const pl = playlists.find((x2) => x2.id === curPl);
    if (pl) {
      openModal(`<h3>Rename playlist</h3><input class="txt" id="pl-rename-inp" value="${esc(pl.name)}" maxlength="60" /><button class="pill pill-acc" data-plrenamesave>Save</button>`);
      setTimeout(() => { const i = $("#pl-rename-inp"); if (i) { i.focus(); i.select(); } }, 200);
    }
    return;
  }
  if (g("[data-pldel]")) {
    if (confirm("Delete this playlist?")) {
      playlists = getPlaylists().filter((p) => p.id !== curPl);
      setPlaylists(playlists);
      toast("Playlist deleted");
      back();
      loadPlaylists();
    }
    return;
  }
  if ((x = g("[data-tog]"))) { const k = x.dataset.tog; setS(k, !S[k]); x.classList.toggle("on", S[k]); if ((k === "lyricStrict" || k === "lyricWord") && meta) loadLyrics(meta); return x.setAttribute("aria-checked", S[k]); }
  if ((x = g("[data-seg]"))) { const k = x.dataset.seg, v = x.dataset.v; setS(k, v); if (k === "lyricSource" && meta) loadLyrics(meta);
    if (k === "appIcon") {
      swReg && swReg.update().catch(() => {});
      const resolvedIc = root.dataset.icon || getSeasonalKey();
      fetch(`/manifest.json?icon=${encodeURIComponent(resolvedIc)}&v=210&ts=${Date.now()}`, { cache: "no-store" }).catch(() => {});
      if (pwaPrompt) {
        pwaPrompt.prompt();
        pwaPrompt.userChoice.then((ch) => {
          if (ch && ch.outcome === "accepted") store("sv-installed-icon", resolvedIc);
          pwaPrompt = null; $("#pwa-install-btn") && $("#pwa-install-btn").classList.add("hidden");
          if (curView === "settings") renderSettings();
        }).catch(() => {});
      } else {
        toast("App icon synced — remove & re-add shortcut to refresh a phone Home Screen icon");
      }
    }
    if (k === "eq" || k === "lyricSource") renderSettings(); else x.parentElement.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === x)); return; }
  if (g("[data-import]")) return doImport();
  if ((x = g("[data-l]"))) {
    const l = x.dataset.l, idx = +x.dataset.i;
    if (l === "res") {
      const chosen = lists.res && lists.res[idx];
      if (chosen) return playList([chosen], 0, "Search");
      return;
    }
    return playList(lists[l], idx, labelOf(l));
  }
});
async function doImport() {
  const inp = $("#imp-url"), url = (inp.value || "").trim(), btn = $("[data-import]");
  if (!url) return toast("Paste a playlist link first");
  btn.disabled = true; btn.textContent = "Importing…"; toast("Importing. Big playlists can take a minute.");
  try {
    const d = await api("/api/import", { method: "POST", headers: JSON_H, body: JSON.stringify({ url }) });
    const importedTracks = (d.playlist && d.playlist.tracks) || d.tracks || [];
    const playlistName = (d.playlist && d.playlist.name) || d.name || "Imported playlist";
    if (!importedTracks.length) throw new Error("No songs could be imported from that link.");
    playlists = getPlaylists();
    const newPl = {
      id: "pl_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: playlistName,
      tracks: importedTracks.map(slim).filter((t) => t.url)
    };
    playlists.push(newPl);
    setPlaylists(playlists);
    toast(`Imported ${newPl.tracks.length} songs into “${newPl.name}”`);
    inp.value = "";
    loadPlaylists();
    const c = $("#pl-count");
    if (c) c.textContent = `${playlists.length} playlists`;
  }
  catch (e) { toast("Error: " + e.message); } finally { btn.disabled = false; btn.textContent = "Import"; }
}

/* ---------------- player controls + mini gestures ---------------- */
const toggle = () => {
  if (!engine.src) {
    if (queue[0]) { const s = resumeSec; resumeSec = 0; kaPlay(); streamTrack(queue[0], s); }
    return;
  }
  if (engine.paused) Promise.resolve(engine.play()).catch(() => { setPlayingUI(false); toast("Playback blocked or stream expired — retrying"); if (queue[0]) streamTrack(queue[0], engine.currentTime || 0); });
  else { engine.pause(); saveSession(); }
};
engine.on("play", () => setPlayingUI(true)); engine.on("pause", () => setPlayingUI(false));
$("#play-pause-btn").onclick = $("#l-play").onclick = toggle;
$("#mini-play").onclick = (e) => { e.stopPropagation(); toggle(); };
$("#mini-next").onclick = (e) => { e.stopPropagation(); next(false); };
$("#next-btn").onclick = $("#l-next").onclick = () => next(false);
$("#prev-btn").onclick = $("#l-prev").onclick = prev;
$("#shuffle-btn").onclick = () => { shuffleOn = !shuffleOn; syncPlaybackModes(); saveSession(); };
$("#repeat-btn").onclick = () => { repeatMode = (repeatMode + 1) % 3; syncPlaybackModes(); saveSession(); toast(["Repeat off", "Repeat queue", "Repeat one"][repeatMode]); };
function syncVolUI() {
  const vb = $("#volume-bar"), pv = $("#pc-vol");
  const displayVal = engine.muted ? 0 : curVol;
  if (vb) { vb.value = String(curVol); paintRange(vb); }
  if (pv) { pv.value = String(displayVal); paintRange(pv); pv.classList.toggle("muted", !!engine.muted); }
  $("#mute-btn") && $("#mute-btn").classList.toggle("on", !!engine.muted);
  $("#pc-mute") && $("#pc-mute").classList.toggle("on", !!engine.muted);
}
$("#volume-bar").oninput = (e) => {
  curVol = parseFloat(e.target.value);
  if (curVol > 0 && engine.muted) engine.setMuted(false);
  applyVol();
  syncVolUI();
};
$("#mute-btn").onclick = () => {
  engine.setMuted(!engine.muted);
  syncVolUI();
};
syncVolUI();
$("#p-like").onclick = () => toggleSave(meta);
$("#p-more").onclick = () => meta && showMenu(meta, "player");
$("#queue-btn").onclick = () => { closePlayer(); push("queue"); };
$("#auto-btn").onclick = () => { setS("autoplay", !S.autoplay); toast(S.autoplay ? "Autoplay on: similar songs keep playing" : "Autoplay off"); if (S.autoplay) maybeExtend(); };
$("#q-clear").onclick = () => { queue = queue.slice(0, 1); renderQueue(); saveSession(); };
if ($("#cf-prev")) $("#cf-prev").onclick = (e) => { e.stopPropagation(); cfJump(-1); };
if ($("#cf-next")) $("#cf-next").onclick = (e) => { e.stopPropagation(); cfJump(1); };
if ($("#fs-like")) $("#fs-like").onclick = () => toggleSave(meta);
if ($("#fs-prev")) $("#fs-prev").onclick = prev;
if ($("#fs-play")) $("#fs-play").onclick = toggle;
if ($("#fs-next")) $("#fs-next").onclick = () => next(false);
if ($("#fs-queue")) $("#fs-queue").onclick = () => { closePlayer(); push("queue"); };
if ($("#pc-artist")) $("#pc-artist").onclick = () => { if (meta && first(meta.uploader)) openArtistView(first(meta.uploader)); };
document.addEventListener("contextmenu", (e) => {
  if (innerWidth < 960) return;
  const el = e.target.closest(".row[data-l], .pcard[data-l], .tile[data-l]");
  if (!el) return;
  const t = (lists[el.dataset.l] || [])[+el.dataset.i];
  if (!t) return;
  e.preventDefault();
  showMenu(t, el.dataset.l);
});
const isMobileLand = () => innerWidth < 960 && matchMedia("(orientation: landscape)").matches;
function setFsMode(on) {
  const pl = $("#player"), btn = $("#p-fs-btn");
  if (!pl) return;
  pl.classList.toggle("fs-mode", !!on);
  if (btn) {
    btn.classList.toggle("on", !!on);
    const sp = btn.querySelector("span");
    if (sp) sp.textContent = on ? "Exit full screen" : "Full screen";
    btn.title = on ? "Exit full screen mode" : "Full screen mode";
  }
  if (on) ensureLyricsForCurrent();
  if (typeof aml !== "undefined") {
    if (on || $("#lyrics").classList.contains("open") || (isMobileLand() && pl.classList.contains("open"))) aml.start();
    else aml.stop();
  }
}
let _pt;
const openPlayer = () => {
  $("#player").classList.add("open");
  $("#player").setAttribute("aria-hidden", "false");
  if (isMobileLand() || $("#player").classList.contains("fs-mode")) { ensureLyricsForCurrent(); if (typeof aml !== "undefined") aml.start(); }
  clearTimeout(_pt);
  _pt = setTimeout(() => { if ($("#player").classList.contains("open")) root.classList.add("player-open"); }, 560);
};
document.addEventListener("visibilitychange", () => {
  root.classList.toggle("tab-hidden", document.hidden);
  if (document.hidden) saveSession();
});
function closePlayer() {
  clearTimeout(_pt);
  root.classList.remove("player-open");
  $("#lyrics").classList.remove("open", "sharing");
  $("#player").classList.remove("open", "lyrics-open", "fs-mode");
  $("#player").setAttribute("aria-hidden", "true");
  const sp = $("#p-fs-btn span"); if (sp) sp.textContent = "Full screen";
  $("#p-fs-btn") && $("#p-fs-btn").classList.remove("on");
  if (typeof aml !== "undefined") aml.stop();
}
if ($("#p-fs-btn")) $("#p-fs-btn").onclick = () => setFsMode(!$("#player").classList.contains("fs-mode"));
matchMedia("(orientation: landscape)").addEventListener("change", () => {
  if ($("#player").classList.contains("open") && typeof aml !== "undefined") {
    if (isMobileLand() || $("#player").classList.contains("fs-mode") || $("#lyrics").classList.contains("open")) { ensureLyricsForCurrent(); aml.start(); }
    else aml.stop();
  }
});
$("#p-close").onclick = closePlayer;
const mini = $("#mini"); let mg = null;
mini.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; mg = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; try { mini.setPointerCapture(e.pointerId); } catch (er) {} });
mini.addEventListener("pointermove", (e) => { if (!mg) return; mg.dx = e.clientX - mg.x; mg.dy = e.clientY - mg.y; mini.style.translate = `${mg.dx * 0.5}px ${Math.min(0, mg.dy) * 0.4}px`; });
mini.addEventListener("pointerup", () => { if (!mg) return; const { dx, dy } = mg; mg = null; mini.style.translate = ""; if (dy < -40 && Math.abs(dy) > Math.abs(dx)) openPlayer(); else if (dx < -70) next(); else if (dx > 70) prev(); else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) openPlayer(); });
mini.addEventListener("pointercancel", () => { mg = null; mini.style.translate = ""; });
document.addEventListener("keydown", (e) => {
  const inInput = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  if (e.key === "Escape") { if ($("#modal-back").classList.contains("open")) closeModal(); else if ($("#sheet").classList.contains("open")) closeSheet(); else if ($("#player").classList.contains("fs-mode")) setFsMode(false); else if ($("#lyrics").classList.contains("open")) $("#l-back").click(); else closePlayer(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); return; }
  if (inInput) return;
  if (e.key === "/") { e.preventDefault(); openSearch(); return; }
  if (e.code === "Space") { e.preventDefault(); toggle(); return; }
  if (e.shiftKey && e.key === "ArrowRight") { e.preventDefault(); next(); return; }
  if (e.shiftKey && e.key === "ArrowLeft") { e.preventDefault(); prev(); return; }
  if (e.key.toLowerCase() === "m") { $("#mute-btn") && $("#mute-btn").click(); }
});
document.addEventListener("visibilitychange", () => {
  root.classList.toggle("tab-hidden", document.hidden);
});
/* ---- lock screen / notification controls + background keep-alive ----
   The YouTube player lives in a cross-origin iframe, so the browser doesn't treat the page as "playing media":
   no lock-screen controls, and the tab gets suspended in the background. A silent looping <audio> owned by this
   page fixes both: the page owns the media session (our next/prev/seek handlers), and the tab stays alive. */
const keepAlive = (() => {
  const rate = 8000, n = rate; // 1 second of silence
  const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o, str) => [...str].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, "data"); v.setUint32(40, n * 2, true);
  const a = new Audio(URL.createObjectURL(new Blob([buf], { type: "audio/wav" })));
  a.loop = true; a.volume = 1; a.setAttribute("playsinline", "");
  return a;
})();
let kaStop = 0;
const kaPlay = () => { clearTimeout(kaStop); if (keepAlive.paused) keepAlive.play().catch(() => {}); };
// Delay the pause: between songs the engine briefly pauses, and dropping the session then makes the browser suspend us.
const kaPause = () => { clearTimeout(kaStop); kaStop = setTimeout(() => { if (engine.paused) keepAlive.pause(); }, 4000); };
engine.on("play", () => { kaPlay(); });
engine.on("playing", () => { kaPlay(); });
engine.on("pause", () => { kaPause(); });
["pointerdown", "keydown"].forEach((ev) => document.addEventListener(ev, function once() { // unlock on first gesture
  document.removeEventListener(ev, once);
  keepAlive.play().then(() => { if (engine.paused) keepAlive.pause(); }).catch(() => {});
}, { passive: true }));
if ("mediaSession" in navigator) {
  const ms = navigator.mediaSession, set = (a, f) => { try { ms.setActionHandler(a, f); } catch (e) {} };
  set("play", () => { if (engine.paused) toggle(); kaPlay(); });
  set("pause", () => { if (!engine.paused) toggle(); });
  set("stop", () => { if (!engine.paused) toggle(); });
  set("nexttrack", () => next(false));
  set("previoustrack", prev);
  set("seekbackward", (d) => { engine.currentTime = Math.max(0, engine.currentTime - ((d && d.seekOffset) || 10)); });
  set("seekforward", (d) => { const t = engine.currentTime + ((d && d.seekOffset) || 10), du = engine.duration; engine.currentTime = Number.isFinite(du) ? Math.min(du - 0.5, t) : t; });
  set("seekto", (d) => { if (d && d.seekTime != null) engine.currentTime = d.seekTime; });
  let psAt = 0;
  engine.on("timeupdate", () => {
    const now = performance.now(), d = engine.duration;
    if (now - psAt < 1000 || !Number.isFinite(d) || !ms.setPositionState) return; psAt = now;
    try { ms.setPositionState({ duration: d, position: Math.min(engine.currentTime, d), playbackRate: +S.speed || 1 }); } catch (e) {}
  });
}
engine.on("error", (e) => {
  if (e && e.ytError) {
    toast(`Couldn't play that song (${e.message}). Skipping.`);
    next(true);
  } else if (engine.active === streamEngine && streamEngine.el.error && queue[0]) {
    const t = queue[0], id = vid(t.url);
    if (YT_ID.test(id)) {
      const my = ++playSeq;
      playViaIframe(t, id, my, () => {}, engine.currentTime || 0).then((ok) => {
        if (!ok && my === playSeq) { toast("Audio stream interrupted. Skipping."); next(true); }
      });
    } else {
      toast("Audio stream failed.");
      setPlayingUI(false); kaPause();
    }
  }
});
engine.on("ended", () => {
  if (meta && !trackCompleted) { trackCompleted = true; recordComplete(meta); }
  if (repeatMode === 2) {
    trackCompleted = false;
    ytEngine._endedFor = "";
    ytEngine._raw = 0;
    engine.currentTime = 0;
    Promise.resolve(engine.play()).catch(() => {});
  } else next(true);
});
let lastT = 0;
const _se = $$(".seek"), _mp = $("#mini-prog"), _ct = [$("#current-time"), $("#l-cur"), $("#pc-cur")].filter(Boolean), _dt = [$("#duration-time"), $("#l-left"), $("#pc-left")].filter(Boolean); let _lp = -1, _lk = "", _lastPcLyr = -1;
engine.on("timeupdate", () => {
  const d = engine.duration, t = engine.currentTime, dt = t - lastT; lastT = t;
  if (dt > 0 && dt < 1.5 && !engine.paused && meta) {
    ST.sec += dt;
    const a = first(meta.uploader) || "Unknown";
    ST.artists[a] = (ST.artists[a] || 0) + dt;
    const now = new Date();
    if (now.getFullYear() === 2026) {
      const y = ensure2026();
      y.sec += dt;
      y.hours[now.getHours()] = (y.hours[now.getHours()] || 0) + dt;
      const mKey = now.toISOString().slice(0, 7);
      y.months[mKey] = (y.months[mKey] || 0) + dt;
      if (a && a !== "Unknown") {
        const ya = y.artists[a] || { sec: 0, c: 0 };
        ya.sec += dt;
        y.artists[a] = ya;
      }
      const mk = vid(meta.url);
      if (mk && y.plays[mk]) y.plays[mk].sec = (y.plays[mk].sec || 0) + dt;
    }
    statDirty = true;
    viewDirty.stats = true;
  }
  if (!trackCompleted && Number.isFinite(d) && d > 20 && t / d >= 0.7 && meta) {
    trackCompleted = true;
    recordComplete(meta);
  }
  if (S.fade > 0) applyVol();
  if (!Number.isFinite(d)) return;
  const p = (t / d) * 100;
  if (d > 25 && d - t < 22 && queue.length > 1) prefetchNext();
  if (Math.abs(p - _lp) > 0.08) {
    _lp = p;
    const pcMode = innerWidth >= 960;
    const playerOpen = $("#player").classList.contains("open");
    _se.forEach((e) => {
      if (e.id === "pc-seek" && !pcMode) return;
      if ((e.id === "seek" || e.id === "l-seek") && !playerOpen) return;
      e.style.setProperty("--p", p);
    });
    if (!pcMode && _mp) _mp.style.width = `${p}%`;
    const nowMs = Date.now();
    if (nowMs - lastSavedPosAt > 4000) { lastSavedPosAt = nowMs; saveSessionDeferred(); }
  }
  const k = Math.floor(t) + ":" + Math.floor(d);
  if (k !== _lk) {
    _lk = k; const a = fmt(t), b = "-" + fmt(d - t);
    _ct.forEach((e) => (e.textContent = a)); _dt.forEach((e) => (e.textContent = b));
  }
});
function bindSeek(seek) {
  const to = (e) => { const r = seek.getBoundingClientRect(), p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); if (Number.isFinite(engine.duration)) { engine.seek(p * engine.duration); $$(".seek").forEach((s) => s.style.setProperty("--p", p * 100)); } };
  const end = () => { seek.onpointermove = null; seek.classList.remove("drag"); };
  seek.addEventListener("pointerdown", (e) => { try { seek.setPointerCapture(e.pointerId); } catch (er) {} seek.classList.add("drag"); to(e); seek.onpointermove = to; });
  seek.addEventListener("pointerup", end); seek.addEventListener("pointercancel", end);
}
bindSeek($("#seek")); bindSeek($("#l-seek")); if ($("#pc-seek")) bindSeek($("#pc-seek"));
if ($("#pc-play")) $("#pc-play").onclick = toggle;
if ($("#pc-prev")) $("#pc-prev").onclick = prev;
if ($("#pc-next")) $("#pc-next").onclick = () => next(false);
if ($("#pc-like")) $("#pc-like").onclick = () => toggleSave(meta);
if ($("#pc-art")) $("#pc-art").onclick = () => { if (meta) openPlayer(); };
if ($("#pc-btn-expand")) $("#pc-btn-expand").onclick = () => { if (meta) openPlayer(); };
if ($("#pc-shuffle")) $("#pc-shuffle").onclick = () => { $("#shuffle-btn").click(); };
if ($("#pc-repeat")) $("#pc-repeat").onclick = () => { $("#repeat-btn").click(); };
if ($("#pc-mute")) $("#pc-mute").onclick = () => { $("#mute-btn").click(); };
if ($("#pc-vol")) {
  $("#pc-vol").oninput = (e) => {
    curVol = parseFloat(e.target.value);
    if (curVol > 0 && engine.muted) engine.setMuted(false);
    applyVol();
    syncVolUI();
  };
  syncVolUI();
}
if ($("#pc-panel-btn")) $("#pc-panel-btn").onclick = () => setPcPanel(!pcPanelOpen);
if ($("#pc-panel-close")) $("#pc-panel-close").onclick = () => setPcPanel(false);
if ($("#pc-btn-queue")) $("#pc-btn-queue").onclick = () => setPcPanel(!(pcPanelOpen && pcPanelTab === "queue"), "queue");
if ($("#pc-btn-lyrics")) $("#pc-btn-lyrics").onclick = () => setPcPanel(!(pcPanelOpen && pcPanelTab === "lyrics"), "lyrics");
if ($("#pc-brand-btn")) $("#pc-brand-btn").onclick = nameModal;
if ($("#pc-top-input")) {
  const ti = $("#pc-top-input"), tc = $("#pc-top-clear");
  ti.addEventListener("focus", () => { if (curView !== "search") push("search"); });
  ti.addEventListener("input", () => {
    if (curView !== "search") push("search");
    tc && tc.classList.toggle("hidden", !ti.value.trim());
    qinput.value = ti.value;
    qinput.dispatchEvent(new Event("input"));
  });
  ti.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      if (curView !== "search") push("search");
      qinput.value = ti.value;
      qinput.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    }
  });
  if (tc) tc.onclick = () => { resetSearch(); ti.focus(); };
}

/* ---------------- lyrics: Apple Music-style player (static/amlyrics.js) + share card ---------------- */
let lyr = { lines: [], off: 0, sel: new Set() }, lyrTrackKey = "";
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const KIND = { word: "WORD SYNC", line: "LINE SYNC", plain: "PLAIN TEXT", none: "NO LYRICS" };
const lyrFx = () => (S.lite ? "lite" : "full");
const noopAml = { start() {}, stop() {}, clear() {}, setOffset() {}, setFx() {}, load() {} };
let aml = noopAml, pcAml = null, amlReady = false;
function ensureLyricsForCurrent() {
  ensureLyricsCss();
  ensureSfFont();
  initLyricsEngines();
  if (meta && vid(meta.url) !== lyrTrackKey) loadLyrics(meta);
}
function initLyricsEngines() {
  if (amlReady || typeof AMLyrics === "undefined") return false;
  amlReady = true;
  aml = new AMLyrics($("#l-scroll"), {
    fx: lyrFx(),
    anchor: 0.22,
    getTime: () => {
      const t = engine.currentTime;
      return Number.isFinite(t) ? t + 0.06 : 0;
    },
    onSeek: (t) => engine.seek(t),
    active: () => $("#lyrics").classList.contains("open") || ($("#player").classList.contains("open") && ($("#player").classList.contains("fs-mode") || isMobileLand())),
    onLineClick: (i, el) => {
      if (!$("#lyrics").classList.contains("sharing")) return false;
      if (i < 0) return true;
      if (lyr.sel.has(i)) lyr.sel.delete(i); else if (lyr.sel.size < 6) lyr.sel.add(i); else toast("Up to 6 lines");
      el.classList.toggle("sel", lyr.sel.has(i));
      $("#l-selcount").textContent = lyr.sel.size ? `${lyr.sel.size} line${lyr.sel.size > 1 ? "s" : ""} selected` : "Tap lines to select";
      return true;
    },
  });
  pcAml = $("#pc-panel-lyrics") ? new AMLyrics($("#pc-panel-lyrics"), {
    fx: lyrFx(),
    anchor: 0.25,
    getTime: () => {
      const t = engine.currentTime;
      return Number.isFinite(t) ? t + 0.06 : 0;
    },
    onSeek: (t) => engine.seek(t),
    active: () => pcPanelOpen && pcPanelTab === "lyrics",
  }) : null;
  if (lyr.lines && lyr.lines.length) {
    aml.setOffset(lyr.off); aml.load({ lines: lyr.lines }); aml.start();
    if (pcAml) { pcAml.setOffset(lyr.off); pcAml.load({ lines: lyr.lines }); if (pcPanelOpen && pcPanelTab === "lyrics") pcAml.start(); }
  }
  return true;
}
initLyricsEngines();
if (!amlReady) {
  let _amlWait = 0;
  const tryInit = setInterval(() => { if (initLyricsEngines() || ++_amlWait > 80) clearInterval(tryInit); }, 150);
}
async function loadLyrics(m, override) {
  ensureLyricsCss();
  initLyricsEngines();
  lyrTrackKey = m ? vid(m.url) : "";
  const my = ++lyrSeq, sc = $("#l-scroll");
  let trackOff = 0;
  if (m && vid(m.url)) {
    try {
      const allOff = JSON.parse(localStorage.getItem("sv-lyr-offsets") || "{}");
      if (typeof allOff[vid(m.url)] === "number") trackOff = allOff[vid(m.url)];
    } catch (e) {}
  }
  lyr = { lines: [], off: trackOff, sel: new Set() };
  aml.setOffset(trackOff);
  aml.setFx(lyrFx());
  $("#lyrics").classList.remove("sharing");
  aml.clear();
  if (pcAml) { pcAml.setOffset(trackOff); pcAml.setFx(lyrFx()); pcAml.clear(); }
  sc.innerHTML = `<p class="l-none">Looking for lyrics…</p>`;
  if ($("#pc-panel-lyrics")) $("#pc-panel-lyrics").innerHTML = `<p class="l-none">Looking for lyrics…</p>`;
  $("#l-badge").textContent = "SEARCHING…";
  if ($("#pc-l-badge")) $("#pc-l-badge").textContent = "SEARCHING…";
  const offStr = (trackOff > 0 ? "+" : "") + trackOff.toFixed(1) + "s";
  $("#l-offv").textContent = offStr;
  if ($("#pc-l-offv")) $("#pc-l-offv").textContent = offStr;
  sc.scrollTop = 0;
  if ($("#pc-panel-lyrics")) $("#pc-panel-lyrics").scrollTop = 0;
  const src = override || S.lyricSource, strict = override ? (override !== "auto" ? 1 : 0) : (S.lyricStrict && S.lyricSource !== "auto" ? 1 : 0);
  try {
    const d = await api(`/api/lyrics?title=${encodeURIComponent(m.title)}&artist=${encodeURIComponent(m.uploader || "")}&duration=${m.duration || 0}&vid=${encodeURIComponent(vid(m.url))}&source=${src}&strict=${strict}&prefer=${S.lyricWord ? "word" : "line"}`);
    if (my !== lyrSeq) return;
    const badgeLabel = `${KIND[d.kind] || "LYRICS"}${d.sourceName ? " · " + d.sourceName : ""}`;
    $("#l-badge").textContent = badgeLabel;
    if ($("#pc-l-badge")) $("#pc-l-badge").textContent = badgeLabel;
    if (d.synced && d.synced.length) {
      lyr.lines = d.synced;
      aml.load({ lines: d.synced }); aml.start();
      if (pcAml) { pcAml.load({ lines: d.synced }); if (pcPanelOpen && pcPanelTab === "lyrics") pcAml.start(); }
      renderPcPanel();
    } else if (d.plain) {
      sc.innerHTML = `<div class="l-plain">${esc(d.plain)}</div>`;
      if ($("#pc-panel-lyrics")) $("#pc-panel-lyrics").innerHTML = `<div class="l-plain">${esc(d.plain)}</div>`;
    } else {
      sc.innerHTML = `<p class="l-none">No lyrics found${strict ? " from this source" : ""}. Tap the badge above to try another source.</p>`;
      if ($("#pc-panel-lyrics")) $("#pc-panel-lyrics").innerHTML = `<p class="l-none">No lyrics found for this track.</p>`;
    }
  } catch (e) { if (my === lyrSeq) { $("#l-badge").textContent = "LYRICS"; if ($("#pc-l-badge")) $("#pc-l-badge").textContent = "LYRICS"; sc.innerHTML = `<p class="l-none">Lyrics unavailable right now.</p>`; if ($("#pc-panel-lyrics")) $("#pc-panel-lyrics").innerHTML = `<p class="l-none">Lyrics unavailable right now.</p>`; } }
}
$("#p-lyrics").onclick = () => {
  const willOpen = !$("#lyrics").classList.contains("open");
  $("#lyrics").classList.toggle("open", willOpen);
  $("#player").classList.toggle("lyrics-open", willOpen);
  $("#p-lyrics").classList.toggle("on", willOpen);
  if (willOpen) { ensureLyricsForCurrent(); aml.start(); } else aml.stop();
};
$("#l-back").onclick = () => {
  $("#lyrics").classList.remove("open", "sharing");
  $("#player").classList.remove("lyrics-open");
  $("#p-lyrics").classList.remove("on");
  aml.stop();
};
const setOff = (d) => {
  lyr.off = Math.round((lyr.off + d) * 10) / 10;
  aml.setOffset(lyr.off); if (pcAml) pcAml.setOffset(lyr.off);
  const offStr = (lyr.off > 0 ? "+" : "") + lyr.off.toFixed(1) + "s";
  $("#l-offv").textContent = offStr;
  if ($("#pc-l-offv")) $("#pc-l-offv").textContent = offStr;
  if (meta && vid(meta.url)) {
    try {
      const allOff = JSON.parse(localStorage.getItem("sv-lyr-offsets") || "{}");
      allOff[vid(meta.url)] = lyr.off;
      localStorage.setItem("sv-lyr-offsets", JSON.stringify(allOff));
    } catch (e) {}
  }
};
function pickLyricSource() {
  openModal(`<h3>Lyrics source</h3>${[{ id: "auto", name: "Auto", kind: "", note: "Tries every source and uses the best match", available: true }, ...SRCS].map((s) => `<button class="opt" data-lsrc="${s.id}"${s.available === false ? " disabled" : ""}><div><b>${esc(s.name)}${s.kind ? " · " + (s.kind === "word" ? "word sync" : "line sync") : ""}</b><span style="color:var(--mut);font-size:.85rem;display:block">${esc(s.note || "")}${s.available === false ? " (not available)" : ""}</span></div></button>`).join("")}`);
}
$("#l-badge").onclick = pickLyricSource;
if ($("#pc-l-badge")) $("#pc-l-badge").onclick = pickLyricSource;
$("#l-minus").onclick = () => setOff(-0.1); $("#l-plus").onclick = () => setOff(0.1);
if ($("#pc-l-minus")) $("#pc-l-minus").onclick = () => setOff(-0.1);
if ($("#pc-l-plus")) $("#pc-l-plus").onclick = () => setOff(0.1);
$("#l-share").onclick = () => { if (!lyr.lines.length) return toast("Synced lyrics are needed to make a card"); $("#lyrics").classList.toggle("sharing"); lyr.sel.clear(); $$(".am-line").forEach((l) => l.classList.remove("sel")); $("#l-selcount").textContent = "Tap lines to select"; };
$("#l-cancel").onclick = () => $("#lyrics").classList.remove("sharing");
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
const wrapText = (x, text, maxW) => { const out = []; let line = ""; text.split(" ").forEach((w) => { const t = line ? line + " " + w : w; if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }); if (line) out.push(line); return out; };
const loadImg = (u) => new Promise((res, rej) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => res(im); im.onerror = rej; im.src = /^https?:\/\//.test(u) ? `/api/art?u=${encodeURIComponent(u)}` : u; });
$("#l-make").onclick = async () => {
  const text = [...lyr.sel].sort((a, b) => a - b).map((i) => lyr.lines[i].text);
  if (!text.length) return toast("Select some lines first");
  const W = 1080, H = 1350, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d"), plEl = $("#player"), cs = getComputedStyle(plEl && plEl.style.getPropertyValue("--c1") ? plEl : root);

  const FONT = '"SF Pro Display", -apple-system, BlinkMacSystemFont, "SF Pro", "SF Pro Text", "Noto Sans Devanagari", system-ui, sans-serif';
  let im = null; const pu = poster(meta); if (pu) { try { im = await loadImg(pu); } catch (e) {} }

  // 1. Soft blurred backdrop from the artwork's colours (warm top -> cool middle -> dark bottom)
  const c1 = (cs.getPropertyValue("--c1") || "#8a4a32").trim(), c2 = (cs.getPropertyValue("--c2") || "#2a4a63").trim(), c3 = (cs.getPropertyValue("--c3") || "#0b0e14").trim();
  const bg = x.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, c1); bg.addColorStop(0.5, c2); bg.addColorStop(1, c3);
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  if (im && "filter" in x) {
    x.save(); x.filter = "blur(90px) saturate(1.5)"; x.globalAlpha = 0.75;
    const sc = Math.max(W, H) * 1.25; x.drawImage(im, (W - sc) / 2, (H - sc) / 2 - 120, sc, sc); x.restore();
  }
  const shade = x.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, "rgba(0,0,0,0.10)"); shade.addColorStop(0.55, "rgba(0,0,0,0.30)"); shade.addColorStop(1, "rgba(0,0,0,0.88)");
  x.fillStyle = shade; x.fillRect(0, 0, W, H);

  // 2. Lyrics: big, bold, left aligned, tight line spacing
  const padX = 80, maxTextW = W - padX * 2, barH = 190, barY = H - barH - 70;
  const topPad = 150, bottomLimit = barY - 70, availH = bottomLimit - topPad;
  let size = 96, lines = [], totalH = 0;
  for (; size >= 36; size -= 2) {
    x.font = `800 ${size}px ${FONT}`;
    lines = text.flatMap((t) => wrapText(x, t, maxTextW));
    totalH = lines.length * size * 1.36;
    if (totalH <= availH) break;
  }
  const lineH = size * 1.36;
  let curY = topPad + Math.max(0, (availH - totalH) / 2);
  x.fillStyle = "#ffffff"; x.textBaseline = "top"; x.shadowColor = "rgba(0,0,0,0.25)"; x.shadowBlur = 18;
  lines.forEach((l) => { x.fillText(l, padX, curY); curY += lineH; });
  x.shadowBlur = 0; x.shadowColor = "transparent";

  // 3. Bottom frosted bar: cover, title, artist, "Mixtape"
  const barX = padX - 16, barW = W - barX * 2;
  x.save(); rr(x, barX, barY, barW, barH, 54); x.fillStyle = "rgba(255,255,255,0.15)"; x.fill();
  x.lineWidth = 2.5; x.strokeStyle = "rgba(255,255,255,0.34)"; x.stroke(); x.restore();
  const artSize = 144, artX = barX + 36, artY = barY + (barH - artSize) / 2;
  x.save(); rr(x, artX, artY, artSize, artSize, 24); x.clip();
  if (im) {
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, side = Math.min(iw, ih);
    const sx = (iw - side) / 2, sy = (ih - side) / 2;
    x.drawImage(im, sx, sy, side, side, artX, artY, artSize, artSize);
  } else { x.fillStyle = "rgba(255,255,255,0.12)"; x.fillRect(artX, artY, artSize, artSize); }
  x.restore();

  x.font = `500 38px ${FONT}`; const tagW = x.measureText("Mixtape").width;
  const metaX = artX + artSize + 34, maxMetaW = barX + barW - 40 - tagW - 30 - metaX;
  const fit = (str, font) => { x.font = font; if (x.measureText(str).width <= maxMetaW) return str; let t = str; while (t.length > 1 && x.measureText(t + "…").width > maxMetaW) t = t.slice(0, -1); return t + "…"; };
  x.textBaseline = "alphabetic"; x.fillStyle = "#ffffff";
  const title = meta.title || "Unknown Title", artistName = (first(meta.uploader) || "Unknown Artist").toUpperCase();
  x.fillText(fit(title, `700 46px ${FONT}`), metaX, barY + barH / 2 - 8);
  x.fillStyle = "rgba(255,255,255,0.55)"; x.fillText(fit(artistName, `700 34px ${FONT}`), metaX, barY + barH / 2 + 46);
  x.font = `500 38px ${FONT}`; x.fillStyle = "rgba(255,255,255,0.92)"; x.textAlign = "right"; x.fillText("Mixtape", barX + barW - 40, barY + barH / 2 + 12); x.textAlign = "left";

  lastCard = c;
  $("#lyrics").classList.remove("sharing");
  openModal(`<h3>Lyrics card</h3><img class="card" src="${c.toDataURL("image/png")}" alt="Lyrics card"/><button class="pill pill-acc" data-cardshare>${icon("share")}Share</button> <button class="pill" data-carddl>Download</button> <button class="pill" data-cardlink>Copy link</button>`);
};

/* ---------------- Add Song Modal (Search, Link, Local Audio) + Rename Playlist ---------------- */
let addSongCtx = { target: "", tab: "search", results: [], resolved: null };
function renderAddSongModal() {
  playlists = getPlaylists();
  const targetPl = playlists.find((p) => p.id === addSongCtx.target);
  const titleText = addSongCtx.target === "queue"
    ? "Add song to queue"
    : addSongCtx.target === "liked"
      ? "Add to liked songs"
      : targetPl
        ? `Add songs to “${targetPl.name}”`
        : "Add song";

  const tabBtn = (id, label) => `<button type="button" class="${addSongCtx.tab === id ? "on" : ""}" data-addtab="${id}">${label}</button>`;
  let body = "";
  if (addSongCtx.tab === "search") {
    body = `<div class="imp"><input id="add-q-inp" type="text" placeholder="Search song or artist to add…" autocomplete="off" /><button class="pill pill-acc sm" type="button" data-addsearchgo>Search</button></div>
      <div class="add-list" id="add-search-res"><p class="empty" style="padding:10px 4px">Type a song or artist name above to add it immediately.</p></div>`;
  } else if (addSongCtx.tab === "link") {
    body = `<p style="color:var(--mut);font-size:.86rem;line-height:1.45;margin-bottom:10px">Paste a YouTube, YouTube Music, or Spotify track / playlist link.</p>
      <div class="imp"><input id="add-link-inp" type="text" placeholder="https://open.spotify.com/track/… or YouTube link" /><button class="pill pill-acc sm" type="button" data-addlinkgo>Add</button></div>
      <div class="add-list" id="add-link-res"></div>`;
  } else {
    body = `<label class="dropzone" for="add-local-inp">
        ${icon("upload")}
        <b>Choose audio files from your PC</b>
        <span>Supports MP3, WAV, M4A, FLAC, OGG (plays directly in this session)</span>
      </label>
      <input id="add-local-inp" type="file" accept="audio/*" multiple class="hidden" />
      <div class="add-list" id="add-local-res"></div>`;
  }

  openModal(`<h3>${esc(titleText)}</h3>
    <div class="add-tabs">${tabBtn("search", "Search")}${tabBtn("link", "Paste link")}${tabBtn("local", "Local audio")}</div>
    ${body}`);

  if (addSongCtx.tab === "search") setTimeout(() => $("#add-q-inp") && $("#add-q-inp").focus(), 180);
  if (addSongCtx.tab === "link") setTimeout(() => $("#add-link-inp") && $("#add-link-inp").focus(), 180);
}
function openAddSongModal(target = "") {
  addSongCtx = { target, tab: "search", results: [], resolved: null };
  renderAddSongModal();
}
function applyTrackToTarget(t) {
  if (!t) return;
  if (addSongCtx.target === "queue") { addToQueue(t); return; }
  if (addSongCtx.target === "liked") {
    saved = getSaved();
    if (!saved.some((x) => vid(x.url) === vid(t.url))) { saved.unshift(slim(t)); setSaved(saved); loadSaved(); toast("Added to liked songs"); }
    else toast("Already in liked songs");
    return;
  }
  if (addSongCtx.target) {
    playlists = getPlaylists();
    const pl = playlists.find((p) => p.id === addSongCtx.target);
    if (pl) {
      if (!pl.tracks.some((x) => vid(x.url) === vid(t.url))) { pl.tracks.push(slim(t)); setPlaylists(playlists); loadPlaylists(); toast(`Added to “${pl.name}”`); }
      else toast("Already in playlist");
      return;
    }
  }
  pickPlaylist(t);
}
function renderAddResultsList(el, tracks) {
  if (!el) return;
  addSongCtx.results = tracks || [];
  if (!tracks.length) { el.innerHTML = `<p class="empty">No matching tracks found.</p>`; return; }
  const targetPl = playlists.find((p) => p.id === addSongCtx.target);
  const addLabel = addSongCtx.target === "queue" ? "+ Queue" : addSongCtx.target === "liked" ? "+ Like" : targetPl ? "+ Playlist" : "+ Add";
  el.innerHTML = tracks.map((t, i) => `<div class="add-item">
    <div class="art" style="${art(t)}"></div>
    <div class="meta"><b>${esc(t.title)}</b><span>${esc(t.uploader || "")}${t.duration ? " • " + fmt(t.duration) : ""}</span></div>
    <div class="acts">
      <button type="button" class="add-mini-btn" data-additemplay="${i}">Play</button>
      <button type="button" class="add-mini-btn" data-additemtarget="${i}">${addLabel}</button>
    </div>
  </div>`).join("");
}
async function runAddSearch() {
  const q = ($("#add-q-inp") && $("#add-q-inp").value || "").trim();
  const box = $("#add-search-res");
  if (!q || !box) return;
  box.innerHTML = `<p class="empty">Searching…</p>`;
  try {
    const d = await api(`/api/search?q=${encodeURIComponent(q)}&n=10`);
    renderAddResultsList(box, d.tracks || []);
  } catch (e) { box.innerHTML = `<p class="empty">Search failed.</p>`; }
}
async function runAddLink() {
  const url = ($("#add-link-inp") && $("#add-link-inp").value || "").trim();
  const box = $("#add-link-res");
  if (!url || !box) return toast("Paste a song or playlist link first");
  const isPlaylist = /[?&]list=|open\.spotify\.com\/(playlist|album)\//i.test(url);
  box.innerHTML = `<p class="empty">${isPlaylist ? "Importing playlist…" : "Resolving track…"}</p>`;
  try {
    if (isPlaylist) {
      const d = await api("/api/import", { method: "POST", headers: JSON_H, body: JSON.stringify({ url }) });
      const tracks = (d.playlist && d.playlist.tracks) || d.tracks || [];
      const name = (d.playlist && d.playlist.name) || d.name || "Imported playlist";
      if (!tracks.length) throw new Error("No songs found in that playlist.");
      playlists = getPlaylists();
      const newPl = { id: "pl_" + Date.now().toString(36), name, tracks: tracks.map(slim).filter((t) => t.url) };
      playlists.unshift(newPl); setPlaylists(playlists); loadPlaylists();
      closeModal();
      toast(`Imported ${newPl.tracks.length} songs into “${newPl.name}”`);
      return;
    }
    const d = await api(`/api/resolve?url=${encodeURIComponent(url)}`);
    if (!d.track) throw new Error("Couldn't resolve that track.");
    renderAddResultsList(box, [d.track]);
  } catch (e) { box.innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
}
$("#modal").addEventListener("change", async (e) => {
  if (e.target.id !== "add-local-inp") return;
  const files = [...(e.target.files || [])];
  if (!files.length) return;
  const box = $("#add-local-res");
  if (box) box.innerHTML = `<p class="empty">Reading audio files…</p>`;
  const tracks = [];
  for (const f of files) {
    const blobUrl = URL.createObjectURL(f);
    const id = "local_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
    localTrackUrls.set(id, blobUrl);
    localTrackUrls.set(blobUrl, blobUrl);
    const base = f.name.replace(/\.[^/.]+$/, "");
    const parts = base.split(/\s+-\s+/);
    const uploader = parts.length >= 2 ? parts[0].trim() : "Local Audio";
    const title = parts.length >= 2 ? parts.slice(1).join(" - ").trim() : base;
    let duration = 0;
    try {
      duration = await new Promise((res) => {
        const a = new Audio();
        a.preload = "metadata";
        a.onloadedmetadata = () => res(Number.isFinite(a.duration) ? Math.round(a.duration) : 0);
        a.onerror = () => res(0);
        a.src = blobUrl;
      });
    } catch (er) {}
    tracks.push({ id, url: blobUrl, title, uploader, duration, thumbnail: "", isLocal: true });
  }
  renderAddResultsList(box, tracks);
});
$("#modal").addEventListener("click", (e) => {
  const tab = e.target.closest("[data-addtab]");
  if (tab) { addSongCtx.tab = tab.dataset.addtab; renderAddSongModal(); return; }
  if (e.target.closest("[data-addsearchgo]")) return runAddSearch();
  if (e.target.closest("[data-addlinkgo]")) return runAddLink();
  const pi = e.target.closest("[data-additemplay]");
  if (pi) {
    const t = addSongCtx.results[+pi.dataset.additemplay];
    if (t) { closeModal(); playList([t], 0, "Added song"); }
    return;
  }
  const ti = e.target.closest("[data-additemtarget]");
  if (ti) {
    const t = addSongCtx.results[+ti.dataset.additemtarget];
    if (t) applyTrackToTarget(t);
    return;
  }
  if (e.target.closest("[data-plrenamesave]")) {
    const name = ($("#pl-rename-inp") && $("#pl-rename-inp").value || "").trim();
    if (!name) return;
    playlists = getPlaylists();
    const pl = playlists.find((p) => p.id === curPl);
    if (pl) { pl.name = name; setPlaylists(playlists); loadPlaylists(); toast("Playlist renamed"); }
    closeModal();
  }
});
$("#modal").addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  if (e.target.id === "add-q-inp") runAddSearch();
  if (e.target.id === "add-link-inp") runAddLink();
  if (e.target.id === "pl-rename-inp") $("#modal [data-plrenamesave]") && $("#modal [data-plrenamesave]").click();
});

/* ---------------- 2026 Wrapped (Spotify-style interactive year in review) ---------------- */
function getWrapped2026Data() {
  const y = ensure2026();
  const hasY26 = (y.sec || 0) >= 20 || Object.keys(y.plays || {}).length > 0;
  const playsSrc = Object.keys(y.plays || {}).length ? y.plays : (ST.plays || {});
  const totalSec = Math.max(y.sec || 0, ST.sec || 0);

  // Build songs ranking (merge plays + liked/recent fallback if new user)
  let topSongs = Object.values(playsSrc)
    .filter((t) => t && t.title)
    .sort((a, b) => (b.c || 0) - (a.c || 0) || (b.sec || 0) - (a.sec || 0))
    .slice(0, 5);
  if (!topSongs.length) {
    topSongs = [...saved, ...getRecent()].slice(0, 5).map((t) => ({ ...t, c: 1 }));
  }

  // Build artists ranking
  const artEntries = Object.keys(y.artists || {}).length
    ? Object.entries(y.artists).map(([name, d]) => ({ name, sec: d.sec || 0, c: d.c || 0 }))
    : Object.entries(ST.artists || {}).map(([name, sec]) => ({ name, sec: sec || 0, c: 1 }));
  let topArtists = artEntries
    .filter((a) => a.name && a.name !== "Unknown")
    .sort((a, b) => b.sec - a.sec || b.c - a.c)
    .slice(0, 5);
  if (!topArtists.length && topSongs.length) {
    const seenA = new Set();
    topSongs.forEach((t) => {
      const a = first(t.uploader);
      if (a && !seenA.has(a)) { seenA.add(a); topArtists.push({ name: a, sec: 180, c: 1 }); }
    });
  }
  topArtists = topArtists.map((a) => {
    const matchTrack = topSongs.find((t) => first(t.uploader).toLowerCase() === a.name.toLowerCase())
      || saved.find((t) => first(t.uploader).toLowerCase() === a.name.toLowerCase())
      || getRecent().find((t) => first(t.uploader).toLowerCase() === a.name.toLowerCase());
    return { ...a, thumbnail: matchTrack ? poster(matchTrack) : "" };
  });

  // Top genres
  const gEntries = Object.entries(Object.keys(y.genres || {}).length ? y.genres : (TASTE.genres || {}))
    .sort((a, b) => b[1] - a[1])
    .map(([g]) => g);
  const topGenres = gEntries.length ? gEntries.slice(0, 4) : ["Pop", "Chill", "Electronic", "Lo-fi"];

  // Peak hour
  let peakH = new Date().getHours(), peakVal = -1;
  (y.hours || []).forEach((v, h) => { if (v > peakVal) { peakVal = v; peakH = h; } });
  const peakTimeLabel = peakH >= 5 && peakH < 12
    ? "Morning Starter (5 AM – 12 PM)"
    : peakH >= 12 && peakH < 17
      ? "Daytime Energizer (12 PM – 5 PM)"
      : peakH >= 17 && peakH < 22
        ? "Golden Hour Listener (5 PM – 10 PM)"
        : "After Hours Night Owl (10 PM – 5 AM)";

  const uniqueSongs = Math.max(Object.keys(playsSrc).length, topSongs.length);
  const uniqueArtists = Math.max(artEntries.length, topArtists.length);
  const totalPlays = Object.values(playsSrc).reduce((n, t) => n + (t.c || 0), 0) || topSongs.length;
  const activeDays = Math.max((y.days || []).length, totalSec > 0 ? 1 : 0);
  const totalMin = Math.round(totalSec / 60);

  // Personality archetype
  let personality = {
    title: "The Sonic Explorer",
    badge: "EXPLORER",
    desc: "You love chasing fresh tracks, genre hops, and building your own musical universe.",
  };
  if (peakH >= 22 || peakH < 5) {
    personality = {
      title: "The Midnight Curator",
      badge: "AFTER HOURS",
      desc: "Your best listening happens after dark — deep cuts, atmospheric vibes, and late-night sessions.",
    };
  } else if (topArtists[0] && totalSec > 600 && topArtists[0].sec / Math.max(1, totalSec) > 0.35) {
    personality = {
      title: "The Devoted Loyalist",
      badge: "SUPERFAN",
      desc: `When you find an artist you love like ${topArtists[0].name}, you go all in and replay every era.`,
    };
  } else if (playlists.length >= 3 || saved.length >= 15) {
    personality = {
      title: "The Mixtape Architect",
      badge: "CURATOR",
      desc: "Every mood deserves its own soundtrack — you craft playlists like an art form.",
    };
  }

  // Aura colors based on top genre
  const g0 = (topGenres[0] || "").toLowerCase();
  const auraColors = /rock|metal/.test(g0)
    ? ["#ef4444", "#7c2d12"]
    : /chill|lo-fi|jazz|sleep/.test(g0)
      ? ["#38bdf8", "#4338ca"]
      : /hip|rap|punjabi/.test(g0)
        ? ["#f59e0b", "#be123c"]
        : ["#a855f7", "#ec4899"];

  return {
    name: getName() || "You",
    hasY26,
    totalMin,
    totalHours: (totalSec / 3600).toFixed(1),
    totalPlays,
    activeDays,
    uniqueSongs,
    uniqueArtists,
    topSongs,
    topArtists,
    topGenres,
    peakTimeLabel,
    personality,
    auraColors,
  };
}

let wrapState = { idx: 0, total: 6, data: null, cardCanvas: null, paused: false, timer: 0, wheelAt: 0, artDone: false };
const WRAP_BGS = [
  "linear-gradient(145deg,#1e1b4b 0%,#6d28d9 48%,#db2777 100%)",
  "linear-gradient(145deg,#0f172a 0%,#0284c7 48%,#7c3aed 100%)",
  "linear-gradient(145deg,#3b0764 0%,#be185d 52%,#f59e0b 100%)",
  "linear-gradient(145deg,#064e3b 0%,#0d9488 48%,#2563eb 100%)",
  "linear-gradient(145deg,#18181b 0%,#7e22ce 50%,#ec4899 100%)",
  "linear-gradient(145deg,#090b16 0%,#4f46e5 48%,#0ea5e9 100%)",
];
const WRAP_DUR_MS = 7000;

function stopWrapAuto() {
  clearTimeout(wrapState.timer);
  wrapState.timer = 0;
}
function startWrapAuto() {
  stopWrapAuto();
  if (wrapState.paused || wrapState.idx >= wrapState.total - 1) return;
  const ov = $("#wrapped-overlay");
  if (!ov || !ov.classList.contains("open")) return;
  wrapState.timer = setTimeout(() => {
    if (!ov.classList.contains("open") || wrapState.paused) return;
    if (wrapState.idx < wrapState.total - 1) {
      wrapState.idx++;
      renderWrappedSlide();
      startWrapAuto();
    }
  }, WRAP_DUR_MS);
}

async function hydrateWrappedArtwork(d) {
  if (!d || wrapState.artDone) return;
  wrapState.artDone = true;
  let changed = false;
  // Upgrade Top 5 Songs artwork to HQ via /api/art/hq
  await Promise.all((d.topSongs || []).slice(0, 5).map(async (t) => {
    if (!t || t.isLocal) return;
    const cur = poster(t);
    if (cur && /mzstatic\.com.*1200x1200|w900-h900/.test(cur)) return;
    try {
      const r = await api(`/api/art/hq?title=${encodeURIComponent(t.title)}&artist=${encodeURIComponent(first(t.uploader))}&thumb=${encodeURIComponent(cur)}`);
      if (r && r.artworkUrl) {
        const hq = hqArtUrl(r.artworkUrl);
        if (hq && hq !== cur) {
          t.thumbnail = hq;
          const k = vid(t.url);
          if (k) { artCache[k] = hq; store("sv-art", artCache); }
          changed = true;
        }
      }
    } catch (e) {}
  }));
  // Upgrade Top 5 Artists portraits
  await Promise.all((d.topArtists || []).slice(0, 5).map(async (a) => {
    if (!a || !a.name) return;
    if (a.thumbnail && /w900-h900|1200x1200/.test(a.thumbnail)) return;
    try {
      const res = await api(`/api/search?q=${encodeURIComponent(a.name)}&n=1`);
      const hit = res && res.tracks && res.tracks[0];
      if (hit && hit.thumbnail) {
        const hq = hqArtUrl(hit.thumbnail);
        if (hq && hq !== a.thumbnail) { a.thumbnail = hq; changed = true; }
      }
    } catch (e) {}
  }));
  if (changed && $("#wrapped-overlay") && $("#wrapped-overlay").classList.contains("open")) {
    renderWrappedSlide(false);
  }
}

function animateWrapCount(el, target) {
  if (!el || !Number.isFinite(target) || target <= 0) return;
  const start = performance.now(), durMs = 750;
  const tick = (now) => {
    const p = Math.min(1, (now - start) / durMs);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(target * eased).toLocaleString();
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

if (typeof customElements !== "undefined" && !customElements.get("mixtape-aura")) {
  customElements.define("mixtape-aura", class extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const c1 = this.getAttribute("c1") || "#a855f7";
      const c2 = this.getAttribute("c2") || "#ec4899";
      const rootEl = this.attachShadow({ mode: "open" });
      rootEl.innerHTML = `<style>
        :host{display:block;width:210px;height:210px}
        svg{width:100%;height:100%;overflow:visible}
        .spin1{transform-origin:110px 110px;animation:sp 18s linear infinite}
        .spin2{transform-origin:110px 110px;animation:sp 26s linear infinite reverse}
        .pulse{transform-origin:110px 110px;animation:pl 3.6s ease-in-out infinite alternate}
        @keyframes sp{to{transform:rotate(360deg)}}
        @keyframes pl{0%{transform:scale(.96)}100%{transform:scale(1.04)}}
      </style>
      <svg viewBox="0 0 220 220" aria-hidden="true">
        <defs>
          <radialGradient id="auraGrad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="${esc(c1)}"/>
            <stop offset="65%" stop-color="${esc(c2)}"/>
            <stop offset="100%" stop-color="#1e1b4b"/>
          </radialGradient>
          <filter id="auraGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="10" result="b"/>
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        <circle class="spin1" cx="110" cy="110" r="98" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1.5" stroke-dasharray="14 10 4 10"/>
        <circle class="spin2" cx="110" cy="110" r="86" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.5" stroke-dasharray="28 14"/>
        <g class="pulse" filter="url(#auraGlow)">
          <circle cx="110" cy="110" r="72" fill="url(#auraGrad)"/>
          <circle cx="110" cy="110" r="64" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.2"/>
        </g>
        <path d="M110 74a34 34 0 00-34 34v22c0 6.2 5 11.2 11.2 11.2h9.4V112H83.5v-4a26.5 26.5 0 0153 0v4h-13.1v29.2h9.4c6.2 0 11.2-5 11.2-11.2v-22a34 34 0 00-34-34z" fill="rgba(255,255,255,.95)"/>
        <path d="M174 44l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fff" opacity=".9"/>
        <path d="M42 164l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff" opacity=".8"/>
      </svg>`;
    }
  });
}

function renderWrappedSlide(animate = true) {
  const ov = $("#wrapped-overlay");
  if (!ov || !wrapState.data) return;
  const d = wrapState.data, i = wrapState.idx;
  const y = ensure2026();
  const bars = Array.from({ length: wrapState.total }, (_, k) =>
    `<div class="wrap-bar${k < i ? " done" : k === i ? " active" : ""}" data-wrapjump="${k}"><i></i></div>`
  ).join("");

  const activeSong = meta || d.topSongs[0];
  const bgArtUrl = (i === 3 && d.topArtists[0] && d.topArtists[0].thumbnail)
    ? hqArtUrl(d.topArtists[0].thumbnail)
    : (activeSong ? poster(activeSong) : "");

  let slideHtml = "";
  if (i === 0) {
    const pct = d.totalMin >= 600 ? "Top 1% Listener" : d.totalMin >= 120 ? "Top 5% Listener" : "2026 Music Passport";
    const collageSongs = d.topSongs.slice(0, 3);
    const collageHtml = collageSongs.length
      ? `<div class="wrap-collage">${collageSongs.map((t) => `<div class="art" style="${art(t)}"></div>`).join("")}</div>`
      : "";
    slideHtml = `<div class="wrap-kicker">${icon("sparkles", "s")} MIXTAPE • 2026 WRAPPED</div>
      ${collageHtml}
      <div class="wrap-hero-num" id="wrap-hero-count">${d.totalMin > 0 ? d.totalMin.toLocaleString() : d.totalPlays}</div>
      <h2 class="wrap-title">${d.totalMin > 0 ? "minutes listened in 2026" : "tracks ready to spin"}</h2>
      <p class="wrap-sub">${esc(d.name)}, you played <b>${d.totalPlays}</b> tracks across <b>${d.uniqueArtists}</b> artists${d.activeDays ? ` over <b>${d.activeDays}</b> active days` : ""}.</p>
      <div class="wrap-chips"><span class="wrap-chip">${icon("award", "s")} ${pct}</span><span class="wrap-chip">${icon("music", "s")} ${d.uniqueSongs} Unique Songs</span></div>`;
  } else if (i === 1) {
    const hrs = y.hours || Array(24).fill(0);
    const maxH = Math.max(1, ...hrs);
    const hourBars = hrs.map((v, hi) => `<i title="${hi}:00" style="height:${Math.max(12, Math.round((v / maxH) * 100))}%"></i>`).join("");
    slideHtml = `<div class="wrap-kicker">${icon("flame", "s")} YOUR 2026 SOUND AURA</div>
      <mixtape-aura c1="${esc(d.auraColors[0])}" c2="${esc(d.auraColors[1])}"></mixtape-aura>
      <h2 class="wrap-title">${esc(d.topGenres.slice(0, 2).join(" × "))}</h2>
      <p class="wrap-sub">Your peak vibe: <b>${esc(d.peakTimeLabel)}</b></p>
      <div class="wrap-chips">${d.topGenres.map((g, gi) => `<span class="wrap-chip">${icon("music", "s")} #${gi + 1} ${esc(g)}</span>`).join("")}</div>
      <div class="wrap-hours" title="Your 24-hour listening rhythm">${hourBars}</div>`;
  } else if (i === 2) {
    const top1 = d.topSongs[0];
    slideHtml = `<div class="wrap-kicker">${icon("music", "s")} YOUR TOP SONGS OF 2026</div>
      ${top1 ? `<div class="wrap-hero-cover" data-wrapsong="0" role="button"><div class="art" style="${art(top1)}"></div><div><b>${esc(top1.title)}</b><span>${esc(first(top1.uploader))} • ${top1.c || 1} plays</span><em>#1 Most Played</em></div></div>` : `<p class="wrap-sub">Play a few songs to unlock your #1 track of 2026!</p>`}
      <div class="wrap-rank">${d.topSongs.map((t, ti) => `<button type="button" class="wrap-rank-row" data-wrapsong="${ti}"><em>${ti + 1}</em><div class="art" style="${art(t)}"></div><div><b>${esc(t.title)}</b><small>${esc(first(t.uploader))} • ${t.c || 1} plays</small></div></button>`).join("")}</div>`;
  } else if (i === 3) {
    const a1 = d.topArtists[0];
    slideHtml = `<div class="wrap-kicker">${icon("crown", "s")} YOUR TOP ARTISTS OF 2026</div>
      ${a1 ? `<div class="wrap-hero-cover artist" data-wrapartist="${esc(a1.name)}" role="button"><div class="art" style="${a1.thumbnail ? `background-image:url('${safeUrl(a1.thumbnail)}')` : art({ title: a1.name })}"></div><div><b>${esc(a1.name)}</b><span>${a1.sec ? dur(a1.sec) + " listened" : a1.c + " plays"}</span><em>#1 Artist of 2026</em></div></div>` : `<p class="wrap-sub">Play more artists to reveal your 2026 #1!</p>`}
      <div class="wrap-rank">${d.topArtists.map((a, ai) => `<button type="button" class="wrap-rank-row artist" data-wrapartist="${esc(a.name)}"><em>${ai + 1}</em><div class="art" style="${a.thumbnail ? `background-image:url('${safeUrl(a.thumbnail)}')` : art({ title: a.name })}"></div><div><b>${esc(a.name)}</b><small>${a.sec ? dur(a.sec) : a.c + " plays"}</small></div></button>`).join("")}</div>`;
  } else if (i === 4) {
    slideHtml = `<div class="wrap-kicker">${icon("sparkles", "s")} LISTENING PERSONALITY</div>
      <div class="wrap-card-tilt">
        <div class="wrap-chips" style="margin:0 0 12px"><span class="wrap-chip" style="background:#1ed760;color:#08160d;border:0">${icon("award", "s")} ${esc(d.personality.badge)}</span></div>
        <h2 class="wrap-title">${esc(d.personality.title)}</h2>
        <p class="wrap-sub">${esc(d.personality.desc)}</p>
        <div class="wrap-sum-grid" style="margin-top:18px">
          <div><span>Top Genre</span><b>${esc(d.topGenres[0] || "Pop")}</b></div>
          <div><span>Artists Explored</span><b>${d.uniqueArtists}</b></div>
          <div><span>Unique Tracks</span><b>${d.uniqueSongs}</b></div>
          <div><span>Minutes</span><b>${d.totalMin}</b></div>
        </div>
      </div>`;
  } else {
    slideHtml = `<div class="wrap-kicker">SHARE YOUR 2026 WRAPPED</div>
      <h2 class="wrap-title">${esc(d.name)}'s 2026 Card</h2>
      <div class="wrap-sum-card">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">
          ${d.topSongs[0] ? `<div class="art" style="width:62px;height:62px;border-radius:12px;${art(d.topSongs[0])}"></div>` : ""}
          <div style="min-width:0">
            <b style="display:block;font-size:1.1rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(d.personality.title)}</b>
            <span style="font-size:.82rem;opacity:.8">${d.totalMin} min • ${d.uniqueArtists} artists</span>
          </div>
        </div>
        <div class="wrap-sum-grid">
          <div><span>Top Artist</span><b>${esc(d.topArtists[0] ? d.topArtists[0].name : "MixTape")}</b></div>
          <div><span>Top Song</span><b>${esc(d.topSongs[0] ? d.topSongs[0].title : "Discovering")}</b></div>
          <div><span>Top Genre</span><b>${esc(d.topGenres[0] || "Pop")}</b></div>
          <div><span>Peak Vibe</span><b>${esc(d.peakTimeLabel.split(" (")[0])}</b></div>
        </div>
      </div>
      <div class="qbar" style="margin-top:8px">
        <button type="button" class="wrap-nav-btn primary" data-wrapdl>Download Card</button>
        <button type="button" class="wrap-nav-btn" data-wrapmakepl>${icon("plus", "s")} Save Top Songs 2026</button>
      </div>`;
  }

  const stageCls = `wrap-stage${wrapState.paused ? " paused" : ""}${i === wrapState.total - 1 ? " done-slide" : ""}`;
  const isPlaying = !engine.paused && !!engine.src;
  const trackText = activeSong ? `${activeSong.title}` : "2026 Soundtrack";

  ov.innerHTML = `<div class="${stageCls}" style="--wrap-dur:${WRAP_DUR_MS / 1000}s">
    <div class="wrap-bg" style="background:${WRAP_BGS[i % WRAP_BGS.length]}"></div>
    <div class="wrap-art-bg" style="${bgArtUrl ? `background-image:url('${safeUrl(bgArtUrl)}')` : ""}"></div>
    <div class="wrap-ribbons" aria-hidden="true"></div>
    <div class="wrap-top">
      <div class="wrap-bars">${bars}</div>
      <div class="wrap-head">
        <div class="wrap-brand">${icon("sparkles", "s")} 2026 WRAPPED</div>
        <div class="wrap-head-acts">
          ${activeSong ? `<button type="button" class="wrap-now-pill" data-wrapplay title="Play / Pause Wrapped soundtrack"><span class="wrap-eq${isPlaying ? "" : " off"}"><i></i><i></i><i></i><i></i></span><span>${esc(trackText)}</span></button>` : ""}
          <button type="button" class="wrap-icon-btn" data-wrappause title="${wrapState.paused ? "Resume story" : "Pause story"}">${icon(wrapState.paused ? "play" : "pause", "s")}</button>
          <button type="button" class="wrap-icon-btn" data-wrapclose title="Close">${icon("close", "s")}</button>
        </div>
      </div>
    </div>
    <div class="wrap-body${animate ? " wrap-slide-anim" : ""}">${slideHtml}</div>
    <div class="wrap-foot">
      <button type="button" class="wrap-nav-btn" data-wrapprev ${i === 0 ? "disabled style='opacity:.35'" : ""}>Back</button>
      <span class="wrap-scroll-hint">${i + 1} / ${wrapState.total} • Scroll or tap</span>
      <button type="button" class="wrap-nav-btn primary" data-wrapnext>${i === wrapState.total - 1 ? "Done" : "Next"}</button>
    </div>
  </div>`;

  if (animate && i === 0) {
    animateWrapCount($("#wrap-hero-count"), d.totalMin > 0 ? d.totalMin : d.totalPlays);
  }
}

async function buildWrappedCardCanvas(d) {
  const W = 1080, H = 1350, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  const FONT = '"SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#1e1b4b"); g.addColorStop(0.5, d.auraColors[0]); g.addColorStop(1, d.auraColors[1]);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = "rgba(0,0,0,0.34)"; x.fillRect(0, 0, W, H);

  let im = null;
  if (d.topSongs[0] && poster(d.topSongs[0])) {
    try { im = await loadImg(poster(d.topSongs[0])); } catch (e) {}
  }
  x.fillStyle = "rgba(255,255,255,0.85)"; x.font = `800 34px ${FONT}`;
  x.fillText("MIXTAPE • 2026 WRAPPED", 80, 110);
  x.fillStyle = "#ffffff"; x.font = `900 72px ${FONT}`;
  x.fillText(`${d.name}'s 2026`, 80, 195);

  if (im) {
    x.save(); rr(x, 80, 245, 320, 320, 32); x.clip();
    x.drawImage(im, 80, 245, 320, 320); x.restore();
  }
  x.fillStyle = "rgba(255,255,255,0.75)"; x.font = `700 30px ${FONT}`;
  x.fillText("MINUTES LISTENED", 440, 320);
  x.fillStyle = "#ffffff"; x.font = `900 96px ${FONT}`;
  x.fillText(String(d.totalMin || d.totalPlays), 440, 420);
  x.fillStyle = "rgba(255,255,255,0.88)"; x.font = `700 34px ${FONT}`;
  x.fillText(d.personality.title, 440, 495);

  const drawCol = (title, items, sx, sy) => {
    x.fillStyle = "rgba(255,255,255,0.72)"; x.font = `800 28px ${FONT}`;
    x.fillText(title, sx, sy);
    x.fillStyle = "#ffffff"; x.font = `700 34px ${FONT}`;
    items.slice(0, 5).forEach((item, idx) => {
      const txt = `${idx + 1}. ${item}`.slice(0, 24);
      x.fillText(txt, sx, sy + 56 + idx * 54);
    });
  };
  drawCol("TOP ARTISTS", d.topArtists.map((a) => a.name), 80, 660);
  drawCol("TOP SONGS", d.topSongs.map((s) => s.title), 560, 660);

  x.fillStyle = "rgba(255,255,255,0.16)";
  rr(x, 80, 1080, W - 160, 170, 36); x.fill();
  x.fillStyle = "rgba(255,255,255,0.78)"; x.font = `700 28px ${FONT}`;
  x.fillText("TOP GENRES", 120, 1142);
  x.fillStyle = "#ffffff"; x.font = `800 40px ${FONT}`;
  x.fillText(d.topGenres.slice(0, 3).join("  •  "), 120, 1202);
  return c;
}

function closeWrapped2026() {
  stopWrapAuto();
  const ov = $("#wrapped-overlay");
  if (!ov) return;
  ov.classList.remove("open");
  ov.setAttribute("aria-hidden", "true");
}
async function openWrapped2026() {
  const ov = $("#wrapped-overlay");
  if (!ov) return;
  const data = getWrapped2026Data();
  wrapState = { idx: 0, total: 6, data, cardCanvas: null, paused: false, timer: 0, wheelAt: 0, artDone: false };
  ov.classList.add("open");
  ov.setAttribute("aria-hidden", "false");
  renderWrappedSlide();
  startWrapAuto();

  // Autoplay user's top song (or fallback to recommended/home tracks) when Wrapped opens
  let soundtrack = (data.topSongs || []).filter((t) => t && t.url);
  if (!soundtrack.length) {
    soundtrack = (lists.all || []).slice(0, 5);
  }
  if (!soundtrack.length) {
    try {
      const d = await api("/api/search?q=top+hits+2026&n=5");
      soundtrack = d.tracks || [];
    } catch (e) {}
  }
  if (soundtrack.length && ov.classList.contains("open")) {
    if (!data.topSongs.length) data.topSongs = soundtrack.slice(0, 5);
    const alreadyPlaying = meta && soundtrack.some((t) => vid(t.url) === vid(meta.url)) && !engine.paused;
    if (!alreadyPlaying) {
      playList(soundtrack, 0, "2026 Wrapped");
    }
  }
  hydrateWrappedArtwork(data);
}
if ($("#wrapped-overlay")) {
  const ov = $("#wrapped-overlay");
  ov.addEventListener("wheel", (e) => {
    if (!ov.classList.contains("open")) return;
    const body = ov.querySelector(".wrap-body");
    const dy = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(dy) < 18) return;
    if (body && body.scrollHeight > body.clientHeight + 6) {
      const atTop = body.scrollTop <= 2;
      const atBot = body.scrollTop + body.clientHeight >= body.scrollHeight - 2;
      if ((dy > 0 && !atBot) || (dy < 0 && !atTop)) return;
    }
    e.preventDefault();
    const now = Date.now();
    if (now - wrapState.wheelAt < 520) return;
    wrapState.wheelAt = now;
    if (dy > 0 && wrapState.idx < wrapState.total - 1) {
      wrapState.idx++; renderWrappedSlide(); startWrapAuto();
    } else if (dy < 0 && wrapState.idx > 0) {
      wrapState.idx--; renderWrappedSlide(); startWrapAuto();
    }
  }, { passive: false });

  ov.addEventListener("click", async (e) => {
    if (e.target.closest("[data-wrapclose]")) return closeWrapped2026();
    const jmp = e.target.closest("[data-wrapjump]");
    if (jmp) { wrapState.idx = +jmp.dataset.wrapjump; renderWrappedSlide(); startWrapAuto(); return; }
    if (e.target.closest("[data-wrapprev]")) {
      if (wrapState.idx > 0) { wrapState.idx--; renderWrappedSlide(); startWrapAuto(); }
      return;
    }
    if (e.target.closest("[data-wrapnext]")) {
      if (wrapState.idx < wrapState.total - 1) { wrapState.idx++; renderWrappedSlide(); startWrapAuto(); }
      else closeWrapped2026();
      return;
    }
    if (e.target.closest("[data-wrappause]")) {
      wrapState.paused = !wrapState.paused;
      if (wrapState.paused) stopWrapAuto(); else startWrapAuto();
      renderWrappedSlide(false);
      return;
    }
    if (e.target.closest("[data-wrapplay]")) {
      const t = wrapState.data && wrapState.data.topSongs[0];
      if (engine.src) toggle();
      else if (t) playList(wrapState.data.topSongs, 0, "2026 Wrapped");
      setTimeout(() => renderWrappedSlide(false), 150);
      return;
    }
    const ws = e.target.closest("[data-wrapsong]");
    if (ws) {
      const idx = +ws.dataset.wrapsong;
      if (wrapState.data && wrapState.data.topSongs[idx]) {
        playList(wrapState.data.topSongs, idx, "2026 Wrapped");
        toast(`Playing #${idx + 1} song of 2026`);
        setTimeout(() => renderWrappedSlide(false), 150);
      }
      return;
    }
    const wa = e.target.closest("[data-wrapartist]");
    if (wa) {
      closeWrapped2026();
      openArtistView(wa.dataset.wrapartist);
      return;
    }
    if (e.target.closest("[data-wrapmakepl]")) {
      const songs = (wrapState.data && wrapState.data.topSongs || []).filter((t) => !t.isLocal);
      if (!songs.length) return toast("Play a few songs first to build your 2026 playlist!");
      playlists = getPlaylists();
      const pl = { id: "pl_wrap26_" + Date.now().toString(36), name: "My Top Songs 2026", tracks: songs.map(slim) };
      playlists.unshift(pl); setPlaylists(playlists); loadPlaylists();
      toast("Saved “My Top Songs 2026” to Library");
      return;
    }
    if (e.target.closest("[data-wrapdl]")) {
      toast("Generating 2026 Wrapped card…");
      const c = await buildWrappedCardCanvas(wrapState.data);
      const a = document.createElement("a");
      a.href = c.toDataURL("image/png");
      a.download = "mixtape-2026-wrapped.png";
      a.click();
      return;
    }
  });
}
engine.on("play", () => { if ($("#wrapped-overlay") && $("#wrapped-overlay").classList.contains("open")) { const eq = $("#wrapped-overlay .wrap-eq"); if (eq) eq.classList.remove("off"); } });
engine.on("pause", () => { if ($("#wrapped-overlay") && $("#wrapped-overlay").classList.contains("open")) { const eq = $("#wrapped-overlay .wrap-eq"); if (eq) eq.classList.add("off"); } });
document.addEventListener("keydown", (e) => {
  const ov = $("#wrapped-overlay");
  if (!ov || !ov.classList.contains("open")) return;
  if (e.key === "Escape") { e.stopImmediatePropagation(); closeWrapped2026(); }
  else if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); if (wrapState.idx < wrapState.total - 1) { wrapState.idx++; renderWrappedSlide(); startWrapAuto(); } }
  else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); if (wrapState.idx > 0) { wrapState.idx--; renderWrappedSlide(); startWrapAuto(); } }
});

/* ---------------- init ---------------- */
applySettings(); renderGenres(); restoreSession(); renderQueue();
const d0 = new Date(), h0 = d0.getHours();
$("#greet").textContent = h0 < 5 ? "Good night" : h0 < 12 ? "Good morning" : h0 < 17 ? "Good afternoon" : h0 < 21 ? "Good evening" : "Good night";
$("#date").textContent = d0.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
/* ---------------- user name (saved in this browser) ---------------- */
const getName = () => { const n = store("sv-name"); return typeof n === "string" ? n.trim() : ""; };
const showName = () => { const n = getName() || "MixTape"; $("#brand-text").textContent = n; if ($("#pc-brand-name")) $("#pc-brand-name").textContent = n; };
function nameModal() {
  openModal(`<h3>What's your name?</h3><p style="color:var(--mut);line-height:1.5;margin-bottom:12px">It's saved only in this browser and shown at the top of your home screen.</p><input class="txt" id="user-name" placeholder="Your name" maxlength="30" autocomplete="off" value="${esc(getName())}" /><button class="pill pill-acc" data-namesave>Save</button> <button class="pill" data-nameskip>${getName() ? "Reset" : "Skip"}</button>`);
  setTimeout(() => { const i = $("#user-name"); if (i) { i.focus(); i.select(); } }, 300);
}
$("#brand-name").onclick = nameModal;
$("#modal").addEventListener("click", (e) => {
  if (e.target.closest("[data-namesave]")) {
    const v = $("#user-name").value.trim().slice(0, 30);
    if (v) { store("sv-name", v); toast("Saved"); } else { localStorage.removeItem("sv-name"); }
    viewDirty.settings = true;
    showName(); if (curView === "settings") renderSettings(); closeModal();
  } else if (e.target.closest("[data-nameskip]")) {
    localStorage.removeItem("sv-name"); store("sv-name-asked", 1); viewDirty.settings = true; showName(); if (curView === "settings") renderSettings(); closeModal();
  }
});
$("#modal").addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "user-name") $("#modal [data-namesave]").click(); });
showName();

document.fonts && document.fonts.ready.then(placeLens);
requestAnimationFrame(() => { lensLoop(); placePcLens(false); });
loadSaved();
loadHome();
loadPlaylists();
// Perf: keep initial page load AND early taps free of 3rd-party embeds/fonts until idle or explicitly opened.
let assetsWarmed = false, ytWarmScheduled = false;
const ric = (fn, timeout = 3000) => (typeof requestIdleCallback === "function" ? requestIdleCallback(fn, { timeout }) : setTimeout(fn, Math.min(timeout, 1200)));
const ensureLyricsCss = () => {
  if (document.getElementById("amlyrics-css")) return;
  const styleLink = document.querySelector('link[href^="/style.css"]');
  const ver = styleLink ? (styleLink.href.split("?v=")[1] || "dev") : "dev";
  const l = document.createElement("link");
  l.id = "amlyrics-css"; l.rel = "stylesheet"; l.href = `/amlyrics.css?v=${ver}`;
  document.head.appendChild(l);
};
const ensureSfFont = () => {
  const isApple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  if (!isApple && !document.getElementById("sf-font")) {
    const f = document.createElement("link");
    f.id = "sf-font"; f.rel = "stylesheet"; f.href = "https://fonts.cdnfonts.com/css/sf-pro-display";
    document.head.appendChild(f);
  }
};
const scheduleYtPreload = () => {
  if (ytWarmScheduled || S.lite || S.engine !== "youtube" || ytEngine._boot || ytEngine.failed) return;
  ytWarmScheduled = true;
  setTimeout(() => {
    const waitIdle = () => {
      if (root.classList.contains("is-scrolling") || document.hidden) { setTimeout(waitIdle, 1000); return; }
      ric(() => {
        if (!S.lite && S.engine === "youtube" && !ytEngine._boot && !ytEngine.failed) ytEngine.preload();
      }, 5000);
    };
    waitIdle();
  }, 5500);
};
const warmOnInteract = () => {
  if (assetsWarmed) return;
  assetsWarmed = true;
  root.classList.add("amb-live");
  ensureLyricsCss();
  initLyricsEngines();
  ric(() => loadSources(), 3000);
  ric(() => fixPosters(), 5000);
  scheduleYtPreload();
};
(() => {
  const evs = ["pointerdown", "keydown", "touchstart", "wheel", "scroll"];
  const go = () => { evs.forEach((e) => removeEventListener(e, go)); warmOnInteract(); };
  evs.forEach((e) => addEventListener(e, go, { passive: true }));
})();
// Performance: pause ambient blob animations while actively scrolling + RAF-throttled resize
(() => {
  let scrollT = 0, resizeRaf = 0;
  addEventListener("scroll", () => {
    if (!root.classList.contains("is-scrolling")) root.classList.add("is-scrolling");
    clearTimeout(scrollT);
    scrollT = setTimeout(() => root.classList.remove("is-scrolling"), 140);
  }, { passive: true });
  addEventListener("resize", () => {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; placePcLens(false); });
  }, { passive: true });
})();
if ("serviceWorker" in navigator) {
  addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").then((reg) => {
      swReg = reg;
      reg.update().catch(() => {});
    }).catch(() => {});
  });
}
addEventListener("pagehide", saveSession);
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  pwaPrompt = e;
  $("#pwa-install-btn") && $("#pwa-install-btn").classList.remove("hidden");
  const curIc = root.dataset.icon || getSeasonalKey();
  const prevIc = store("sv-installed-icon");
  if (prevIc && prevIc !== curIc) {
    toast("New MixTape icon ready — tap Install in Settings to re-add");
  }
  viewDirty.settings = true;
  if (curView === "settings") renderSettings();
});
addEventListener("appinstalled", () => {
  store("sv-installed-icon", root.dataset.icon || getSeasonalKey());
  pwaPrompt = null;
  $("#pwa-install-btn") && $("#pwa-install-btn").classList.add("hidden");
  viewDirty.settings = true;
  if (curView === "settings") renderSettings();
  toast("MixTape installed");
});
