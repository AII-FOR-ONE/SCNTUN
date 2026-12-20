import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
process.loadEnvFile(".env.local");
const release = "v" + Date.now();
const opts = {
  bundle: true,
  minify: true,
  target: "es2022",
  format: "esm",
  jsx: "automatic",
  legalComments: "none",
};
const out = "scripts/edge/";
fs.mkdirSync(out + "static/_next/static/media", { recursive: true });
for (const f of fs.readdirSync(".next/static/media"))
  if (f.endsWith(".woff2"))
    fs.copyFileSync(
      ".next/static/media/" + f,
      out + "static/_next/static/media/" + f,
    );
fs.writeFileSync(
  out + "static/app.css",
  fs
    .readdirSync(".next/static/css")
    .filter((f) => f.endsWith(".css"))
    .map((f) => fs.readFileSync(".next/static/css/" + f, "utf8"))
    .join("\n"),
);
for (const f of [
  ...fs.readdirSync("public").filter((f) => /^floor-\d\d\.png$/.test(f)),
  "campus-wide.jpg",
  "campus-tall.jpg",
  "campus-access-wide.jpg",
  "campus-access-tall.jpg",
  "ntun-2565.pdf",
  "school.png",
  "scntun-home.jpg",
  "school-crest.png",
  "phra-kiao.jpg",
  "pdf.min.mjs",
  "pdf.worker.min.mjs",
])
  fs.copyFileSync("public/" + f, out + "static/" + f);
for (const f of fs.readdirSync(out + "static"))
  if (/^bundle-[A-Z0-9]+\.js$/.test(f)) fs.unlinkSync(out + "static/" + f);
await build({
  ...opts,
  entryPoints: { app: out + "browser.jsx" },
  outdir: out + "static",
  splitting: true,
  chunkNames: "bundle-[hash]",
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_SUPABASE_URL": JSON.stringify(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
    ),
    "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": JSON.stringify(
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ),
  },
  plugins: [
    {
      name: "links",
      setup(b) {
        b.onResolve({ filter: /^next\/navigation$/ }, () => ({
          path: "router",
          namespace: "router",
        }));
        b.onLoad({ filter: /.*/, namespace: "router" }, () => ({
          contents:
            'const router={refresh:()=>window.dispatchEvent(new Event("scntun:refresh"))};export const useRouter=()=>router;',
        }));
        b.onResolve({ filter: /^next\/link$/ }, () => ({
          path: "link",
          namespace: "html",
        }));
        b.onLoad({ filter: /.*/, namespace: "html" }, () => ({
          contents: 'export default "a"',
        }));
      },
    },
  ],
});
await build({
  ...opts,
  entryPoints: [out + "entry.mjs"],
  outfile: out + "worker.mjs",
  define: { release: JSON.stringify(release) },
  external: ["node:*"],
  loader: { ".sql": "text" },
  plugins: [
    {
      name: "edge",
      setup(b) {
        b.onResolve({ filter: /\/server$/ }, () => ({
          path: path.resolve(out + "server.mjs"),
        }));
        b.onLoad({ filter: /manage\/route\.ts$/ }, (a) => ({
          loader: "ts",
          contents: fs
            .readFileSync(a.path, "utf8")
            .replace('import { revalidatePath } from "next/cache";', "")
            .replace('revalidatePath("/", "layout");', ""),
        }));
        b.onLoad({ filter: /presign\/route\.ts$/ }, (a) => ({
          loader: "ts",
          contents: fs
            .readFileSync(a.path, "utf8")
            .replace(/^import .*@aws-sdk.*$/gm, "")
            .replace(
              "import { identity }",
              'import {AwsV4Signer} from "' +
                path.resolve(
                  out + "node_modules/aws4fetch/dist/aws4fetch.esm.js",
                ) +
                '"; import { identity }',
            )
            .replace(
              /const s3 =[\s\S]*?return Response.json/,
              `const signer=new AwsV4Signer({url:e.R2_ENDPOINT+'/'+e.R2_BUCKET_NAME+'/'+Key+'?X-Amz-Expires=300',method:'PUT',region:'auto',service:'s3',accessKeyId:e.R2_ACCESS_KEY_ID,secretAccessKey:e.R2_SECRET_ACCESS_KEY,headers:{'Content-Type':type,'Content-Length':String(size)},signQuery:true,allHeaders:true}); const signed=(await signer.sign()).url.toString();return Response.json`,
            ),
        }));
      },
    },
  ],
});
fs.writeFileSync(out + "release", release);
