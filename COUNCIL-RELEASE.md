# SCNTUN council release

The production site at https://scntun.pages.dev/council-policies uses the scntun Worker and R2, with the Pages deployment 2bad7fa1-2afd-4e84-87fa-ec248187c2a8. The main branch is an older Next.js application. Its automatic deployment can overwrite the production Worker. Reconcile the deployments before merging this branch into main.

## Restore the previous version

In Cloudflare Workers & Pages, open scntun (Worker) → Deployments. Roll back to version 58 (89e0e1fb-ac71-4145-adef-e78bc039c82d) at 100% traffic. The original asset scntun-site/v1797750934830/app.js remains in R2. The GitHub backup branch backup/pre-council-policies-98b362d preserves the pre-change Next.js source. No changes to Supabase schema or existing content are required. Rolling back hides new pledge records but leaves them intact.

## Published version

Worker version 59 (e5c6f48f-c321-4255-98c4-55e697ffa5a0), deployment 0fbe6e57-19c3-4cbb-9c96-07ba45846591. R2 object scntun-site/council-89e0e1fb-v1/app.js has SHA-256 0cb185897f04b1e2e2b4029d205950188a481db7e23b08dd9c8cb8778b339d28.

The production bundle has no matching source in main. Run `node scripts/council-release.mjs --check /path/to/original/worker.mjs /path/to/original/app.js` with the original version's module and asset to reproduce the two patched files locally. This adapter depends on the specific compiled bundle. Use the original Worker bindings and runtime. Do not commit the downloaded bundles or any credentials.

The live editor is at https://scntun.pages.dev/admin#pledge for president and super_admin. New content uses kind pledge with id pledge-{year}-{number}. Selecting a year and number already in use requires editing the existing entry.
