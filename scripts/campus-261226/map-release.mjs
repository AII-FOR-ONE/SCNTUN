// Upgrade the published 111 assets on Worker 113. Keep previous JS module
// URLs available to tabs that already loaded the older client.
export function mapRelease(source){
 if(source.split('council-guide-111').length!==7)throw Error('Expected Worker 113')
 return source.replaceAll('council-guide-111','council-guide-114')
   .replaceAll("111.js","114.js")
   .replace('"/bundle-HALLDATA72.js":','"/bundle-HALLDATA111.js":"scntun-site/council-guide-111/bundle-HALLDATA111.js","/bundle-HALL3D111.js":"scntun-site/council-guide-111/bundle-HALL3D111.js","/bundle-HALLDATA72.js":')
}

export function groundsRelease(source){
 if(source.split('council-guide-114').length!==7)throw Error('Expected Worker 114')
 return source.replaceAll('council-guide-114','council-guide-115')
   .replaceAll("114.js","115.js")
   .replace('"/bundle-HALLDATA111.js":','"/bundle-HALLDATA114.js":"scntun-site/council-guide-114/bundle-HALLDATA114.js","/bundle-HALL3D114.js":"scntun-site/council-guide-114/bundle-HALL3D114.js","/bundle-HALLDATA111.js":')
}

export function shoreRelease(source){
 if(source.split('council-guide-115').length!==7)throw Error('Expected Worker 115')
 return source.replaceAll('council-guide-115','council-guide-116')
   .replaceAll("115.js","116.js")
   .replace('"/bundle-HALLDATA114.js":','"/bundle-HALLDATA115.js":"scntun-site/council-guide-115/bundle-HALLDATA115.js","/bundle-HALL3D115.js":"scntun-site/council-guide-115/bundle-HALL3D115.js","/bundle-HALLDATA114.js":')
}

export function frontageRelease(source){
 if(source.split('council-guide-116').length!==7)throw Error('Expected Worker 116')
 return source.replaceAll('council-guide-116','council-guide-117')
   .replaceAll("116.js","117.js")
   .replace('"/bundle-HALLDATA115.js":','"/bundle-HALLDATA116.js":"scntun-site/council-guide-116/bundle-HALLDATA116.js","/bundle-HALL3D116.js":"scntun-site/council-guide-116/bundle-HALL3D116.js","/bundle-HALLDATA115.js":')
}
