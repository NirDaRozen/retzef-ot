import {build} from 'esbuild'
import {copyFileSync,mkdirSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
for(const w of [400,500,700])copyFileSync('node_modules/@fontsource/heebo/files/heebo-hebrew-'+w+'-normal.woff2','dist/'+w+'.woff2')
for(const f of ['index.html','style.css'])copyFileSync(f,'dist/'+f)
await build({entryPoints:['app.js'],bundle:true,minify:true,outfile:'dist/app.js'})
