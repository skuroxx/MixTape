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
      { url: '/icons/winter/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/winter/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/winter/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#060c18',
};

const BOOT_THEME_JS = `(function(){try{var d=document.documentElement,n=new Date(),seas=(n.getMonth()===11&&n.getDate()===25)?'christmas':'winter',s=JSON.parse(localStorage.getItem('sv-settings')||'{}'),t=s.theme||'season',ic=s.appIcon||'season';if(t==='season')t=seas;if(t==='system')t=matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';if(ic==='season')ic=seas;d.dataset.theme=t;d.dataset.icon=ic;if(s.bold)d.classList.add('bold');if(s.lite)d.classList.add('lite');}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="winter" data-icon="winter" suppressHydrationWarning>
      <head>
        <meta name="referrer" content="same-origin" />
        <meta name="mobile-web-app-capable" content="yes" />
        <script dangerouslySetInnerHTML={{ __html: BOOT_THEME_JS }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
