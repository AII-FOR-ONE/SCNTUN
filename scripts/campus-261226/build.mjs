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
if(!input||!output||resolve(input)===resolve(output)) throw Error('Usage: node build.mjs journal-f24133-v3 council-guide-109')
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex')
function source(file,digest){
  const buf=readFileSync(join(input,file))
  if(sha256(buf)!==digest)throw Error('Unexpected input '+file)
  return buf.toString('utf8')
}
const js=source('app.js','a11d68f18b24fba60be728bfd6caa7c16bc5331aeca29a196bc9689029fe8095')
const css=source('app.css','f2e27d2fa20e2a33f801b7eeb036ce2b8d7270d8d58ec4d98d7bc5d2686e9afe')
const recordings=JSON.parse(readFileSync(new URL('./voices.json',import.meta.url),'utf8'))
const cues=JSON.parse(readFileSync(new URL('./voice/cues.json',import.meta.url),'utf8'))
const clips=Object.fromEntries(Object.entries(cues).map(([name,{audioId}])=>{
  if(!Number.isSafeInteger(audioId))throw Error('Invalid audio ID for '+name)
  const mp3=readFileSync(new URL('./voice/'+audioId+'.mp3',import.meta.url))
  return [name,mp3.toString('base64')]
}))
const styles=['portal','navigation','edition','starlight','council','shelf','sky','mascot','playground','campus-light','room']
const assets={
  'app.js':playground(mascot97(sky96(shelf(council(starlight(edition(navigation(redesign(js))))))),recordings,clips)),
  'app.css':[css,...styles.map(name=>readFileSync(new URL('./'+name+'.css',import.meta.url),'utf8'))].join('\n')
}
mkdirSync(output,{recursive:true})
for(const [file,content] of Object.entries(assets)){
  writeFileSync(join(output,file),content)
  console.log(file,sha256(content))
}
