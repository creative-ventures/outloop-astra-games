// Only browser assets belong in the static build and the local HTTP routes.
const localeFiles=['en','ru','zh-Hans','ar'].flatMap(lang=>['locales/'+lang+'.js','locales/details-'+lang+'.js'])
const fonts=['onest','sciencegothic'].flatMap(face=>['-latin.woff2','-cyrillic.woff2','-OFL.txt'].map(ext=>'fonts/'+face+ext))
export const viewerFiles=[
  'favicon.ico','favicon.svg','favicon-16x16.png','favicon-32x32.png','apple-touch-icon.png',
  'site.webmanifest','android-chrome-192x192.png','android-chrome-512x512.png','posters/outloop.png',
  ...localeFiles,...fonts,'fonts/faces.css','dial.css','mark.svg','github.svg','locale.js','index.html','game.js',
  'dist/scene.js','dist/worker.js','dist/anatomy.bin','dist/coasts.json','dial.js','CREDITS.md','LICENSE',
  'camera.js','diagram.js','branches.js','narrative.js','scenarios.js','style.css'
]
