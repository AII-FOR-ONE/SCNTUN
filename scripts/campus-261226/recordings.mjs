import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {tour} from './guide.mjs'
export function recordings(){
 const root=new URL('./voice/th/',import.meta.url)
 const manifest=JSON.parse(readFileSync(new URL('lines.json',root)))
 const used=new Set([...Object.values(tour()).flatMap(row=>row.slice(1)),"ready","perfect","done","great","amazing","wow"])
 const embed=new Set(["guest","home","ready","perfect","done","great","amazing","wow"])
 const prefix="https://pub-cf2942af0b924250bed0728cf15c4623.r2.dev/scntun-site/council-guide-110/voice/"
 return Object.fromEntries([...used].map(id=>{
   const {text,sha256}=manifest[id]
   const data=readFileSync(new URL(id+'.mp3',root))
   if(!text.trim()||sha256!==createHash('sha256').update(text).update('\0').update(data).digest('hex'))throw Error('Voice/caption mismatch '+id)
   return [id,{text,src:embed.has(id)?'data:audio/mpeg;base64,'+data.toString('base64'):prefix+id+'.mp3'}]
 }))
}
