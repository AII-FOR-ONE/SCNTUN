// Upgrade the published 111 assets on Worker 113. Keep previous JS module
// URLs available to tabs that already loaded the older client.
export function mapRelease(source){
 if(source.split('council-guide-111').length!==7)throw Error('Expected Worker 113')
 return source.replaceAll('council-guide-111','council-guide-114')
   .replaceAll("111.js","114.js")
   .replace('"/bundle-HALLDATA72.js":','"/bundle-HALLDATA111.js":"scntun-site/council-guide-111/bundle-HALLDATA111.js","/bundle-HALL3D111.js":"scntun-site/council-guide-111/bundle-HALL3D111.js","/bundle-HALLDATA72.js":')
}
