export const dynamic = 'force-static';

export const metadata = {
  title: 'MixTape',
  description: 'Your personal zero-storage music player with Material 3 Haze Glass & synced lyrics',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'MixTape',
  },
  icons: {
    icon: [
      { url: '/icons/winter/icon-192.png?v=210', sizes: '192x192', type: 'image/png' },
      { url: '/icons/winter/icon-512.png?v=210', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/winter/icon-maskable-512.png?v=210', sizes: '512x512', type: 'image/png' },
    ],
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#060c18',
};

const BOOT_THEME_JS = `(function(){try{var d=document.documentElement,n=new Date(),seas=(n.getMonth()===11&&n.getDate()===25)?'christmas':'winter',s=JSON.parse(localStorage.getItem('sv-settings')||'{}'),t=s.theme||'season',rawIc=s.appIcon||'season',ic=rawIc;if(t==='season')t=seas;if(t==='system')t=matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';if(ic==='season')ic=seas;d.dataset.theme=t;d.dataset.icon=ic;if(s.bold)d.classList.add('bold');if(s.lite)d.classList.add('lite');if(localStorage.getItem('sv-seen-themes'))d.classList.add('seen-themes');var liked=JSON.parse(localStorage.getItem('sv-liked')||'[]'),rec=JSON.parse(localStorage.getItem('sv-recent')||'[]'),tc=Math.min(6,(Array.isArray(liked)&&liked.length)?liked.length:(Array.isArray(rec)?rec.length:0));if(tc>0){d.classList.add('has-tiles');d.style.setProperty('--tile-rows-m',Math.ceil(tc/2));d.style.setProperty('--tile-rows-t',Math.ceil(tc/3));d.style.setProperty('--tile-rows-d',Math.ceil(tc/6));}document.cookie='mixtape-icon='+encodeURIComponent(rawIc)+';path=/;max-age=31536000;SameSite=Lax';if(ic!=='winter'){var base='/icons/'+ic,ls=document.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]');for(var i=0;i<ls.length;i++){var l=ls[i],rel=l.getAttribute('rel')||'';l.setAttribute('href',rel==='apple-touch-icon'?base+'/icon-maskable-512.png?v=210':base+'/icon-'+(/(512)/.test(l.getAttribute('sizes')||'')?'512':'192')+'.png?v=210');}var man=document.querySelector('link[rel="manifest"]');if(man)man.setAttribute('href','/manifest.json?icon='+encodeURIComponent(ic)+'&v=210');}}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="winter" data-icon="winter" suppressHydrationWarning>
      <head>
        <meta name="referrer" content="same-origin" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: BOOT_THEME_JS }} />
        {children}
      </body>
    </html>
  );
}
