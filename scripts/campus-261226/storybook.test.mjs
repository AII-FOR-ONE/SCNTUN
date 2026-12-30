import test from 'node:test'
import assert from 'node:assert/strict'
import {keys, pictures, counts, validStory, sections, services, workerPatch, cloudPatch} from './story-fields.mjs'
const validate=data=>validStory(data,keys,pictures,counts)
test('all editorial fields have a single tab, count and media policies do not overlap',()=>{
  const all=Object.values(sections).flatMap(fields=>Object.keys(fields))
  assert.deepEqual(all,keys)
  for(const field of counts)assert(keys.includes(field)&&!pictures.includes(field))
  for(const field of ['mobileArt','heroArt','footerArt','sceneArt',...services.map((_,i)=>'art'+i)])assert(pictures.includes(field))
})
test('keep automatic totals for blank fields and allow explicit zero',()=>{
  for(const peopleCount of [undefined,'','0','123456789012'])assert(validate({peopleCount}))
  for(const totalCount of [false,0,{},'1,234','-1','3e3','1.5','1234567890123'])assert(!validate({totalCount}))
})
test('accept HTTPS images and plain text. Reject credentials, malformed image URLs and overlong copy',()=>{
  assert(validate({heroArt:'https://example.org/path.webp?size=640&label=ไทย',newsTitle:'สภา & เพื่อน'}))
  for(const mobileArt of ['data:image/svg+xml,a','javascript:alert(1)','https://','https://a b','https://user:pass@host/a.jpg','https://test.com/x")'])assert(!validate({mobileArt}))
  assert(!validate({storyBody:'a'.repeat(501)}))
})
test('published module uses the same schema and leaves the map version pinned',()=>{
  const src=['contactHref scheduleUrl privacy hero','function ke(t,e){','function Ke(t,e){','contact url schoolLabel schoolPhone theme start end"',
    ...['.js','.css'].flatMap(ext=>['/app'+ext+'?v=council-guide-117','scntun-site/council-guide-117/app'+ext]),
    ...['3D','DATA'].map(id=>'scntun-site/council-guide-117/bundle-HALL'+id+'117.js')].join('\n')
  const output=workerPatch(src,keys,pictures,counts,validStory)
  assert.equal(Function('src','return '+cloudPatch())(src),output)
  assert.equal(output.match(/council-guide-118/g).length,4)
  assert.equal(output.match(/council-guide-117\/bundle/g).length,2)
  assert.throws(()=>workerPatch(output,keys,pictures,counts,validStory))
})
