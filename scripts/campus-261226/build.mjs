import {storybook} from './storybook.mjs'
import {atlasApp,atlasData,atlasScene} from './campus-map.mjs'
import {cleanupUI} from './cleanup.mjs'
import {sheets} from './sheets.mjs'
import {recordings} from './recordings.mjs'
import {playground} from "./playground.mjs"
import {mascot97} from './mascot.mjs'
import {sky96} from './sky.mjs'
import {shelf} from './shelf.mjs'
import {council} from './council.mjs'
import {starlight} from './starlight.mjs'
import {edition} from './edition.mjs'
import {navigation} from './navigation.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {redesign} from './portal.mjs'

const [input,output]=process.argv.slice(2)
if(!input||!output||resolve(input)===resolve(output)) throw Error('Usage: node build.mjs journal-f24133-v3 council-guide-118')
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex')
function source(file,digest){
  const buf=readFileSync(join(input,file))
  if(sha256(buf)!==digest)throw Error('Unexpected input '+file)
  return buf.toString('utf8')
}
const js=source('app.js','a11d68f18b24fba60be728bfd6caa7c16bc5331aeca29a196bc9689029fe8095')
const css=source('app.css','f2e27d2fa20e2a33f801b7eeb036ce2b8d7270d8d58ec4d98d7bc5d2686e9afe')
const styles=['portal','navigation','edition','starlight','council','shelf','sky','mascot','playground','campus-light','room','tour','polish','storybook']
const assets={
  ...Object.fromEntries(['academy118.webp','atlas118.webp'].map(f=>[f,readFileSync(new URL('./art/'+f,import.meta.url))])),
  'bundle-HALLDATA117.js':atlasData(source("bundle-HALLDATA72.js","a48e63a7fa77bcae3968bfb33a8741e9497785ea62341275ffeab950212ad2ee")),
  'bundle-HALL3D117.js':atlasScene(source("bundle-HALL3D72.js","011bed0a967a7f04f7c84ba350e6347426545e77a37570f3368ea51b32733998")),
  'app.js':storybook(atlasApp(cleanupUI(sheets(playground(mascot97(sky96(shelf(council(starlight(edition(navigation(redesign(js))))))),recordings()))))),js),
  'app.css':[css,...styles.map(name=>readFileSync(new URL('./'+name+'.css',import.meta.url),'utf8'))].join('\n')
}
mkdirSync(output,{recursive:true})
for(const [file,content] of Object.entries(assets)){
  writeFileSync(join(output,file),content)
  console.log(file,sha256(content))
}
