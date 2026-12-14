import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const assets = {};
for (const file of await readdir("frontend"))
  assets["/" + file] = await readFile("frontend/" + file, "utf8");
const worker = (await readFile("backend/worker.js", "utf8")).replace(
  "export default {",
  "const backend={",
);
const serve = `
export default {async fetch(req,env,ctx){
 const path=new URL(req.url).pathname;
 if(path.startsWith('/api/')||path.startsWith('/media/'))return backend.fetch(req,env,ctx);
 const file=path==='/'?'/index.html':path,content=assets[file];
 if(typeof content!=='string'||!['GET','HEAD'].includes(req.method))return new Response('Not found',{status:404});
 const type=file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html';
 return new Response(req.method==='HEAD'?null:content,{headers:{
 'Content-Type':type+'; charset=utf-8','Cache-Control':'public,max-age=0,must-revalidate',
 'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: blob:; connect-src 'self' "+(env.SUPABASE_URL||"") + "; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
 'Referrer-Policy':'strict-origin-when-cross-origin','X-Content-Type-Options':'nosniff','Permissions-Policy':'camera=(), microphone=(), geolocation=()'
 }})
}};`;
await mkdir("dist", { recursive: true });
await writeFile(
  "dist/worker.mjs",
  worker + "\nconst assets=" + JSON.stringify(assets) + ";\n" + serve,
);
