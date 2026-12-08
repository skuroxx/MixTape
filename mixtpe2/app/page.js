import Script from 'next/script';

export default function Home() {
  const v = process.env.ASSET_V || 'dev';
  return (
    <>
      <link rel="stylesheet" href={`/style.css?v=${v}`} precedence="default" />
      <link rel="stylesheet" href={`/amlyrics.css?v=${v}`} precedence="default" />

      <svg aria-hidden="true" style={{position:'absolute',width:0,height:0,overflow:'hidden'}} dangerouslySetInnerHTML={{__html: `<defs>
  <filter id="refract-lens" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
    <feImage href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cdefs%3E%3CradialGradient id='g' cx='50%25' cy='50%25' r='50%25'%3E%3Cstop offset='0%25' stop-color='rgb(128,128,128)'/%3E%3Cstop offset='58%25' stop-color='rgb(128,128,128)'/%3E%3Cstop offset='82%25' stop-color='rgb(205,78,128)'/%3E%3Cstop offset='100%25' stop-color='rgb(255,20,128)'/%3E%3C/radialGradient%3E%3C/defs%3E%3Crect width='200' height='200' rx='100' fill='url(%23g)'/%3E%3C/svg%3E" result="dispMap" preserveAspectRatio="none"/>
    <feDisplacementMap in="SourceGraphic" in2="dispMap" scale="22" xChannelSelector="R" yChannelSelector="G" result="warped"/>
    <feOffset in="warped" dx="-1.2" dy="0" result="rOff"/>
    <feOffset in="warped" dx="1.2" dy="0" result="bOff"/>
    <feColorMatrix in="rOff" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="rChan"/>
    <feColorMatrix in="warped" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="gChan"/>
    <feColorMatrix in="bOff" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="bChan"/>
    <feBlend in="rChan" in2="gChan" mode="screen" result="rg"/>
    <feBlend in="rg" in2="bChan" mode="screen" result="rgb"/>
    <feGaussianBlur in="rgb" stdDeviation="1.4" result="softRefract"/>
  </filter>
  <filter id="refract-pill" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
    <feImage href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='100' preserveAspectRatio='none'%3E%3Cdefs%3E%3CradialGradient id='p' cx='50%25' cy='50%25' r='50%25'%3E%3Cstop offset='0%25' stop-color='rgb(128,128,128)'/%3E%3Cstop offset='68%25' stop-color='rgb(128,128,128)'/%3E%3Cstop offset='89%25' stop-color='rgb(190,75,128)'/%3E%3Cstop offset='100%25' stop-color='rgb(250,25,128)'/%3E%3C/radialGradient%3E%3C/defs%3E%3Crect width='300' height='100' rx='50' fill='url(%23p)'/%3E%3C/svg%3E" result="pillMap" preserveAspectRatio="none"/>
    <feDisplacementMap in="SourceGraphic" in2="pillMap" scale="16" xChannelSelector="R" yChannelSelector="G" result="warpedPill"/>
    <feGaussianBlur in="warpedPill" stdDeviation="5" result="blurredPill"/>
  </filter>
  <symbol id="i-search" viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></symbol>
  <symbol id="i-person" viewBox="0 0 24 24"><path d="M12 12a4 4 0 100-8 4 4 0 000 8zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></symbol>
  <symbol id="i-play" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></symbol>
  <symbol id="i-pause" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></symbol>
  <symbol id="i-next" viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></symbol>
  <symbol id="i-prev" viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></symbol>
  <symbol id="i-heart" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></symbol>
  <symbol id="i-shuffle" viewBox="0 0 24 24"><path d="M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z"/></symbol>
  <symbol id="i-repeat" viewBox="0 0 24 24"><path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/></symbol>
  <symbol id="i-volume" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0014 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/></symbol>
  <symbol id="i-down" viewBox="0 0 24 24"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"/></symbol>
  <symbol id="i-home" viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></symbol>
  <symbol id="i-bars" viewBox="0 0 24 24"><path d="M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z"/></symbol>
  <symbol id="i-lib" viewBox="0 0 24 24"><path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-1 9h-4v4a2 2 0 11-2-2c.37 0 .7.1 1 .27V6h5v5z"/></symbol>
  <symbol id="i-queue" viewBox="0 0 24 24"><path d="M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z"/></symbol>
  <symbol id="i-close" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></symbol>
  <symbol id="i-plus" viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></symbol>
  <symbol id="i-more" viewBox="0 0 24 24"><path d="M12 8a2 2 0 100-4 2 2 0 000 4zm0 2a2 2 0 100 4 2 2 0 000-4zm0 6a2 2 0 100 4 2 2 0 000-4z"/></symbol>
  <symbol id="i-mic" viewBox="0 0 24 24"><path d="M6 17h3l2-4V7H5v6h3l-2 4zm8 0h3l2-4V7h-6v6h3l-2 4z"/></symbol>
  <symbol id="i-back" viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></symbol>
  <symbol id="i-share" viewBox="0 0 24 24"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z"/></symbol>
  <symbol id="i-grip" viewBox="0 0 24 24"><path d="M3 15h18v-2H3v2zm0 4h18v-2H3v2zm0-8h18V9H3v2zm0-6v2h18V5H3z"/></symbol>
  <symbol id="i-playnext" viewBox="0 0 24 24"><path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z"/></symbol>
  <symbol id="i-plist" viewBox="0 0 24 24"><path d="M14 10H3v2h11v-2zm0-4H3v2h11V6zM3 16h7v-2H3v2zm11-1v3h-3v2h3v3h2v-3h3v-2h-3v-3h-2z"/></symbol>
  <symbol id="i-trash" viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></symbol>
  <symbol id="i-edit" viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></symbol>
  <symbol id="i-chev" viewBox="0 0 24 24"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></symbol>
  <symbol id="i-install" viewBox="0 0 24 24"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></symbol>
  <symbol id="i-settings" viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.49.49 0 00-.59-.22l-2.39.96a7.02 7.02 0 00-1.62-.94l-.36-2.54a.48.48 0 00-.48-.41h-3.84a.48.48 0 00-.48.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 00-.59.22L2.74 8.87a.48.48 0 00.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 00-.12-.61l-2.03-1.58zM12 15.6A3.6 3.6 0 1115.6 12 3.6 3.6 0 0112 15.6z"/></symbol>
  <symbol id="i-expand" viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></symbol>
  <symbol id="i-panel" viewBox="0 0 24 24"><path d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zm-5 16H5V5h9v14zm5 0h-3V5h3v14z"/></symbol>
  <symbol id="i-sparkles" viewBox="0 0 24 24"><path d="M12 2l2.09 6.26L20 10l-5.91 1.74L12 18l-2.09-6.26L4 10l5.91-1.74L12 2zm6.5 13l1.05 3.15L22.5 19l-2.95.85L18.5 23l-1.05-3.15L14.5 19l2.95-.85L18.5 15zM5.5 14l.8 2.4L8.7 17l-2.4.6-.8 2.4-.8-2.4L2.3 17l2.4-.6.8-2.4z"/></symbol>
  <symbol id="i-upload" viewBox="0 0 24 24"><path d="M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z"/></symbol>
  <symbol id="i-music" viewBox="0 0 24 24"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></symbol>
  <symbol id="i-snowflake" viewBox="0 0 24 24"><path d="M22 11h-4.17l3.24-3.24-1.41-1.42L15 11h-2V9l4.66-4.66-1.42-1.41L13 6.17V2h-2v4.17L7.76 2.93 6.34 4.34 11 9v2H9L4.34 6.34 2.93 7.76 6.17 11H2v2h4.17l-3.24 3.24 1.41 1.42L9 13h2v2l-4.66 4.66 1.42 1.41L11 17.83V22h2v-4.17l3.24 3.24 1.42-1.41L13 15v-2h2l4.66 4.66 1.41-1.42L17.83 13H22v-2z"/></symbol>
  <symbol id="i-award" viewBox="0 0 24 24"><path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z"/></symbol>
  <symbol id="i-flame" viewBox="0 0 24 24"><path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.14 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.82-4.8 4.82z"/></symbol>
  <symbol id="i-headphones" viewBox="0 0 24 24"><path d="M12 1a9 9 0 00-9 9v7c0 1.66 1.34 3 3 3h3v-8H5v-2c0-3.87 3.13-7 7-7s7 3.13 7 7v2h-4v8h3c1.66 0 3-1.34 3-3v-7a9 9 0 00-9-9z"/></symbol>
  <symbol id="i-crown" viewBox="0 0 24 24"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z"/></symbol>
</defs>`}} />

      <div className="yt-host" id="yt-host" aria-hidden="true"></div>

      <div className="ambient" id="ambient"><i className="b b1"></i><i className="b b2"></i><i className="b b3"></i></div>
      <div className="snow-layer" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div className="app" id="app">
        <aside className="pc-sidebar glass" id="pc-sidebar" aria-label="Desktop navigation">
          <button className="pc-brand" id="pc-brand-btn" type="button" title="Change your name">
            <div className="pc-logo" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i>
              <svg className="pc-logo-hat" viewBox="0 0 32 26" aria-hidden="true">
                <path d="M5 18 C7 8, 16 3, 25 8 C22 10, 22 14, 24 18 Z" fill="#dc2626"/>
                <rect x="3" y="16" width="23" height="5" rx="2.5" fill="#fff"/>
                <circle cx="26" cy="8.5" r="3" fill="#fff"/>
              </svg>
              <svg className="i s pc-logo-snow"><use href="#i-snowflake"/></svg>
            </div>
            <div className="pc-brand-txt"><b id="pc-brand-name">MixTape</b><span>PC STUDIO</span></div>
            <svg className="i s pc-brand-edit"><use href="#i-edit"/></svg>
          </button>
          <div className="pc-nav-sec" id="pc-nav-sec">
            <i className="pc-nav-lens" id="pc-nav-lens" aria-hidden="true"></i>
            <button className="pc-nav-item active" data-pcnav="home"><svg className="i"><use href="#i-home"/></svg><span>Home</span></button>
            <button className="pc-nav-item" data-pcnav="stats"><svg className="i"><use href="#i-bars"/></svg><span>Stats</span></button>
            <button className="pc-nav-item" data-pcnav="library"><svg className="i"><use href="#i-lib"/></svg><span>Library</span></button>
            <button className="pc-nav-item" data-pcnav="queue"><svg className="i"><use href="#i-queue"/></svg><span>Queue</span></button>
            <button className="pc-nav-item" data-pcnav="settings"><svg className="i"><use href="#i-settings"/></svg><span>Settings</span></button>
          </div>
          <div className="pc-quick-actions">
            <button className="pc-wrapped-pill" id="pc-wrapped-btn" data-wrapped type="button">
              <svg className="i s"><use href="#i-sparkles"/></svg>
              <span>2026 Wrapped</span>
              <em>NEW</em>
            </button>
            <button className="pc-add-pill" id="pc-add-song-btn" data-addsong="" type="button">
              <svg className="i s"><use href="#i-plus"/></svg>
              <span>Add song / Link / File</span>
            </button>
          </div>
          <div className="pc-lib-sec">
            <div className="pc-lib-head">
              <span>YOUR LIBRARY</span>
              <button className="pc-mini-add" data-newpl title="New playlist"><svg className="i s"><use href="#i-plus"/></svg></button>
            </div>
            <button className="pc-nav-item" data-pclib="liked"><svg className="i"><use href="#i-heart"/></svg><span>Liked Songs</span><em id="pc-liked-cnt">0</em></button>
            <div className="pc-pl-list" id="pc-pl-list"></div>
          </div>
        </aside>
        <header className="topbar glass" id="topbar">
          <div className="tb-left">
            <button className="cbtn glass hidden" id="back-btn" title="Back"><svg className="i "><use href="#i-back"/></svg></button>
            <h1 id="view-title">Home</h1>
          </div>
          <div className="pc-top-search">
            <svg className="i s"><use href="#i-search"/></svg>
            <input id="pc-top-input" type="text" placeholder="Search songs, albums, artists, or paste a link…" autoComplete="off" spellCheck="false" />
            <button id="pc-top-clear" className="x hidden" type="button" title="Clear"><svg className="i s"><use href="#i-close"/></svg></button>
            <kbd className="pc-kbd">Ctrl K</kbd>
          </div>
          <div className="top-actions">
            <button className="pill sm glass pc-top-add" id="top-add-song-btn" data-addsong="" title="Add song, link, or local file"><svg className="i s"><use href="#i-plus"/></svg><span>Add song</span></button>
            <button className="cbtn glass hidden" id="pwa-install-btn" title="Install MixTape App"><svg className="i "><use href="#i-install"/></svg></button>
            <button className="cbtn glass pc-only-btn" id="pc-panel-btn" title="Toggle Up Next / Lyrics panel"><svg className="i "><use href="#i-panel"/></svg></button>
            <button className="cbtn glass" id="search-btn" title="Search"><svg className="i "><use href="#i-search"/></svg></button>
            <button className="avatar" id="account-btn" title="Settings"><svg className="i "><use href="#i-person"/></svg></button>
          </div>
        </header>

        <main>
          <section className="view active" id="v-home">
            <nav className="chips glass" id="chips">
              <button className="chip active" data-q="">All</button>
              <button className="chip" data-q="podcast">Podcasts</button>
              <button className="chip" data-q="feel good songs">Feel good</button>
              <button className="chip" data-q="workout songs">Workout</button>
              <button className="chip" data-q="energize songs">Energize</button>
              <button className="chip" data-q="relax songs">Relax</button>
              <button className="chip" data-q="romance songs">Romance</button>
              <button className="chip" data-q="commute songs">Commute</button>
              <button className="chip" data-q="party songs">Party</button>
              <button className="chip" data-q="focus songs">Focus</button>
              <button className="chip" data-q="sleep songs">Sleep</button>
              <button className="chip" data-q="sad songs">Sad</button>
            </nav>
            <div className="greet"><button className="brandline" id="brand-name" title="Change your name" type="button"><span id="brand-text">MixTape</span><svg className="i "><use href="#i-edit"/></svg></button><h2 id="greet">Good morning</h2><p id="date">Your personal music studio</p></div>
            <div id="wrapped-banner">
              <div className="wrap-banner" data-wrapped role="button" tabIndex={0}>
                <div className="wrap-banner-txt">
                  <div className="wrap-banner-kicker"><svg className="i s"><use href="#i-sparkles"/></svg> 2026 WRAPPED</div>
                  <h3>Your 2026 in Music is ready</h3>
                  <p id="wrap-banner-sub">See your top songs, artists, aura &amp; listening personality for 2026</p>
                </div>
                <span className="wrap-banner-cta"><svg className="i s"><use href="#i-play"/></svg> Open Wrapped</span>
              </div>
            </div>
            <div className="card-sec glass">
              <div className="sec-head"><div><h4>My genres</h4><p>Tap a vibe to start instant radio</p></div></div>
              <div className="hscroll genres" id="genres">
                {["Pop","Rock","Hip Hop","Indie","Electronic","R&B","Metal","Jazz","Classical","Country","K-pop","Punjabi","Bollywood","Lo-fi"].map((g) => (
                  <button key={g} className="gchip" data-genre={g}>{g}</button>
                ))}
              </div>
            </div>
            <div className="tiles" id="tiles"></div>
            <div id="mood-shelf"></div>
            <div id="home-sections"><div className="skel-block glass"></div><div className="skel-block glass"></div></div>
          </section>

          <section className="view" id="v-search">
            <div className="searchbox glass">
              <svg className="i "><use href="#i-search"/></svg>
              <input id="query-input" type="text" placeholder="Songs, artists, or paste a link" autoComplete="off" autoCapitalize="off" spellCheck="false" />
              <button id="clear-btn" className="x hidden" title="Clear"><svg className="i "><use href="#i-close"/></svg></button>
            </div>
            <div className="suggest glass hidden" id="suggest"></div>
            <div className="browse" id="browse"></div>
            <div id="search-top-result"></div>
            <div id="search-albums"></div>
            <div className="rows glass-list" id="results"></div>
          </section>

          <section className="view" id="v-stats"><div id="stats-body"></div></section>

          <section className="view" id="v-library">
            <div className="seg lib-seg" id="lib-seg"><button className="on" data-lib="liked">Liked songs</button><button data-lib="playlists">Playlists</button></div>
            <div id="lib-body"></div>
          </section>

          <section className="view" id="v-playlist"><div id="pl-body"></div></section>

          <section className="view" id="v-queue">
            <div className="q-head"><h2>Queue</h2><p id="q-count">0 songs</p>
              <div className="qbar"><button className="pill pill-acc sm" data-addsong="queue"><svg className="i s"><use href="#i-plus"/></svg>Add song</button><button className="pill sm glass" id="auto-btn" title="Keep adding similar songs">&infin; Autoplay</button><button className="pill sm glass" id="q-clear">Clear queue</button></div></div>
            <div id="queue-body"></div>
            <div id="queue-recs"></div>
          </section>

          <section className="view" id="v-settings"><div id="settings-body"></div></section>
        </main>

        <div className="toast glass" id="status-msg" role="status"></div>

        <div className="mini glass hidden" id="mini">
          <div className="art" id="mini-art"></div>
          <div className="mini-txt"><b id="mini-title">Nothing playing</b><span id="mini-artist"></span></div>
          <button className="round acc" id="mini-play"><svg className="i "><use href="#i-play"/></svg></button>
          <button className="round" id="mini-next"><svg className="i "><use href="#i-next"/></svg></button>
          <i className="mini-prog" id="mini-prog"></i>
        </div>

        <nav className="nav glass" id="nav">
          <i className="nav-rim" aria-hidden="true"></i>
          <i className="lens" id="lens"></i>
          <button className="active" data-view="home"><svg className="i "><use href="#i-home"/></svg><span>Feed</span></button>
          <button data-view="stats"><svg className="i "><use href="#i-bars"/></svg><span>Stats</span></button>
          <button data-view="library"><svg className="i "><use href="#i-lib"/></svg><span>Library</span></button>
        </nav>

        <aside className="pc-panel glass" id="pc-panel" aria-label="Now playing panel">
          <div className="pc-panel-head">
            <div className="seg pc-pseg" id="pc-pseg">
              <button className="on" data-pcp="queue">Up Next</button>
              <button data-pcp="lyrics">Lyrics</button>
            </div>
            <button className="cbtn sm" id="pc-panel-close" title="Close panel"><svg className="i s"><use href="#i-close"/></svg></button>
          </div>
          <div className="pc-panel-body" id="pc-panel-queue">
            <p className="empty">Play a song to see your queue here.</p>
          </div>
          <div className="pc-panel-lyr-wrap hidden" id="pc-panel-lyr-wrap">
            <div className="pc-lyr-tools">
              <button className="l-badge glass" id="pc-l-badge" title="Change lyrics source">LYRICS</button>
              <span className="l-off glass"><button id="pc-l-minus" title="Lyrics earlier">&minus;</button><em id="pc-l-offv">0.0s</em><button id="pc-l-plus" title="Lyrics later">+</button></span>
            </div>
            <div className="pc-panel-body pc-lyrics-scroll" id="pc-panel-lyrics">
              <p className="empty">Play a song to view animated lyrics here.</p>
            </div>
          </div>
        </aside>

        <footer className="pc-dock glass" id="pc-dock" aria-label="Desktop player controls">
          <div className="pc-dock-left">
            <div className="art pc-dock-art" id="pc-art" title="Open full player"></div>
            <div className="pc-dock-meta">
              <div className="pc-dock-title-row">
                <b id="pc-title">Nothing playing</b>
                <span className="fmt-tag" id="pc-fmt" hidden></span>
              </div>
              <button className="pc-dock-artist" id="pc-artist" type="button"></button>
            </div>
            <button className="sv pc-dock-like" id="pc-like" title="Like"><svg className="i"><use href="#i-heart"/></svg></button>
          </div>

          <div className="pc-dock-center">
            <div className="pc-dock-btns">
              <button className="pc-icon-btn" id="pc-shuffle" title="Shuffle"><svg className="i s"><use href="#i-shuffle"/></svg></button>
              <button className="pc-icon-btn" id="pc-prev" title="Previous (Shift+←)"><svg className="i"><use href="#i-prev"/></svg></button>
              <button className="pc-play-btn" id="pc-play" title="Play / Pause (Space)"><svg className="i"><use href="#i-play"/></svg></button>
              <button className="pc-icon-btn" id="pc-next" title="Next (Shift+→)"><svg className="i"><use href="#i-next"/></svg></button>
              <button className="pc-icon-btn" id="pc-repeat" title="Repeat"><svg className="i s"><use href="#i-repeat"/></svg><em></em></button>
            </div>
            <div className="pc-dock-seek">
              <span id="pc-cur">0:00</span>
              <div className="seek" id="pc-seek" style={{"--p":"0"}}><i className="fill"></i><i className="bead"></i></div>
              <span id="pc-left">-0:00</span>
            </div>
          </div>

          <div className="pc-dock-right">
            <button className="pc-icon-btn" id="pc-btn-lyrics" title="Side Lyrics"><svg className="i"><use href="#i-mic"/></svg></button>
            <button className="pc-icon-btn" id="pc-btn-queue" title="Side Queue"><svg className="i"><use href="#i-queue"/></svg></button>
            <button className="pc-icon-btn" id="pc-mute" title="Mute (M)"><svg className="i"><use href="#i-volume"/></svg></button>
            <input type="range" id="pc-vol" className="pc-vol-slider" min="0" max="1" step="0.02" defaultValue="0.85" aria-label="Volume" />
            <button className="pc-icon-btn" id="pc-btn-expand" title="Expand Full Player"><svg className="i"><use href="#i-expand"/></svg></button>
          </div>
        </footer>
      </div>

      <div className="sheet-back" id="sheet-back"></div>
      <div className="sheet glass" id="sheet"></div>
      <div className="modal-back" id="modal-back"><div className="modal glass" id="modal"></div></div>

      <section className="player" id="player" aria-hidden="true">
        <div className="p-fluid-bg" id="p-fluid-bg"></div><div className="p-bg" id="p-bg"></div><div className="p-poster" id="p-poster"></div><div className="p-shade"></div>
        <header className="p-top">
          <button className="cbtn pbtn" id="p-close" title="Close"><svg className="i "><use href="#i-down"/></svg></button>
          <div className="p-ctx"><b>NOW PLAYING</b><span id="p-src">Queue</span></div>
          <div className="p-top-r">
            <button className="p-fs-btn pbtn" id="p-fs-btn" type="button" title="Full screen mode"><svg className="i s"><use href="#i-expand"/></svg><span>Full screen</span></button>
            <button className="cbtn pbtn" id="p-more" title="More"><svg className="i "><use href="#i-more"/></svg></button>
          </div>
        </header>
        <div className="cf" id="cf" aria-hidden="true">
          <div className="cf-stage" id="cf-stage"></div>
          <button className="cf-nav prev" id="cf-prev" type="button" title="Previous in queue"><svg className="i"><use href="#i-prev"/></svg></button>
          <button className="cf-nav next" id="cf-next" type="button" title="Next in queue"><svg className="i"><use href="#i-next"/></svg></button>
        </div>
        <div className="p-fs-controls" id="p-fs-controls">
          <button className="cbtn pbtn sv" id="fs-like" type="button" title="Like"><svg className="i s"><use href="#i-heart"/></svg></button>
          <button className="cbtn pbtn" id="fs-prev" type="button" title="Previous"><svg className="i s"><use href="#i-prev"/></svg></button>
          <button className="cbtn pbtn fs-play" id="fs-play" type="button" title="Play / Pause"><svg className="i"><use href="#i-play"/></svg></button>
          <button className="cbtn pbtn" id="fs-next" type="button" title="Next"><svg className="i s"><use href="#i-next"/></svg></button>
          <button className="cbtn pbtn" id="fs-queue" type="button" title="Open queue"><svg className="i s"><use href="#i-queue"/></svg></button>
        </div>
        <div className="p-bottom">
          <div className="p-info">
            <div className="p-text"><div className="p-title-wrap"><h2 id="p-title">Nothing playing</h2></div><div className="p-sub"><p id="p-artist"></p><span className="fmt-tag" id="fmt-tag" hidden></span></div></div>
            <div className="p-act">
              <button className="cbtn round-l dk sv" id="p-like" title="Like"><svg className="i "><use href="#i-heart"/></svg></button>
              <button className="cbtn round-l dk" id="p-lyrics" title="Lyrics"><svg className="i "><use href="#i-mic"/></svg></button>
            </div>
          </div>
          <div className="seek" id="seek" style={{"--p":"0"}}><i className="fill"></i><i className="bead"></i></div>
          <div className="times"><span id="current-time">0:00</span><span id="duration-time">-0:00</span></div>
          <div className="p-ctrl">
            <button className="ring" id="prev-btn" title="Previous"><svg className="i "><use href="#i-prev"/></svg></button>
            <button className="ring main" id="play-pause-btn" title="Play / pause"><svg className="i "><use href="#i-play"/></svg></button>
            <button className="ring" id="next-btn" title="Next"><svg className="i "><use href="#i-next"/></svg></button>
          </div>
          <div className="p-row">
            <button className="ring" id="shuffle-btn" title="Shuffle"><svg className="i "><use href="#i-shuffle"/></svg></button>
            <div className="ring split">
              <button id="mute-btn" title="Mute"><svg className="i "><use href="#i-volume"/></svg></button>
              <input type="range" id="volume-bar" className="vol-desk" min="0" max="1" step="0.02" defaultValue="0.85" />
              <i className="sep"></i>
              <button id="queue-btn" title="Queue"><svg className="i "><use href="#i-queue"/></svg></button>
            </div>
            <button className="ring" id="repeat-btn" title="Repeat"><svg className="i "><use href="#i-repeat"/></svg><em></em></button>
          </div>
        </div>

        <div className="lyrics" id="lyrics">
          <div className="l-bg" id="l-bg"></div>
          <header className="p-top">
            <button className="cbtn pbtn" id="l-back" title="Back"><svg className="i "><use href="#i-back"/></svg></button>
            <div className="p-ctx"><b>LYRICS</b><span id="l-title"></span></div>
            <button className="cbtn pbtn" id="l-share" title="Share lyrics"><svg className="i "><use href="#i-share"/></svg></button>
          </header>
          <div className="l-tools">
            <button className="l-badge glass" id="l-badge" title="Change lyrics source">LINE SYNC</button>
            <span className="l-off glass"><button id="l-minus" title="Lyrics earlier">&minus;</button><em id="l-offv">0.0s</em><button id="l-plus" title="Lyrics later">+</button></span>
          </div>
          <div className="l-scroll" id="l-scroll"></div>
          <div className="l-sharebar glass" id="l-sharebar"><span id="l-selcount">Tap lines to select</span><button className="pill pill-acc sm" id="l-make">Create card</button><button className="pill sm" id="l-cancel">Cancel</button></div>
          <div className="l-bottom">
            <div className="seek" id="l-seek" style={{"--p":"0"}}><i className="fill"></i><i className="bead"></i></div>
            <div className="l-ctrl">
              <span id="l-cur">0:00</span>
              <div className="p-ctrl"><button className="ring" id="l-prev"><svg className="i "><use href="#i-prev"/></svg></button><button className="ring main" id="l-play"><svg className="i "><use href="#i-play"/></svg></button><button className="ring" id="l-next"><svg className="i "><use href="#i-next"/></svg></button></div>
              <span id="l-left">-0:00</span>
            </div>
          </div>
        </div>
      </section>

      <div className="wrap-overlay" id="wrapped-overlay" aria-hidden="true"></div>

      <Script src={`/amlyrics.js?v=${v}`} strategy="afterInteractive" />
      <Script src={`/app.js?v=${v}`} strategy="afterInteractive" />
    </>
  );
}
