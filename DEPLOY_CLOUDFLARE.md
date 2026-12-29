# Hosting on Cloudflare Pages (30-Second Setup)

This repository builds into a pure static bundle (`dist/`) with zero backend dependencies, preconfigured with [`wrangler.jsonc`](./wrangler.jsonc) and [`public/_headers`](./public/_headers) for Cloudflare Pages.

## Option A: Cloudflare Dashboard (Auto-Deploys on Every Push)

1. Log in to the **Cloudflare Dashboard** → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select `NandoTheessen/local-ai-hardware-matrix`.
3. Configure build settings:
   - **Framework preset:** `Vite`
   - **Build command:** `bun run build` *(or `npm run build`)*
   - **Build output directory:** `dist`
4. Click **Save and Deploy**. Cloudflare assigns `https://local-ai-hardware-matrix.pages.dev` automatically.
5. *(Optional)* Under **Custom domains**, attach a memorable subdomain such as `hardware.nandoonai.com` or `stack.nandoonki.de`.

## Option B: Direct CLI Deploy via Wrangler

```bash
bun install
bun run build
npx wrangler pages deploy dist --project-name local-ai-hardware-matrix
```

## GitHub Pages Mirror (Live Out of the Box)

Because [`vite.config.ts`](./vite.config.ts) uses relative asset paths (`base: './'`), the exact same `dist/` build works identically on GitHub Pages (`gh-pages` branch) and Cloudflare Pages (root `/` or custom domain).

To republish the GitHub Pages mirror locally after editing `src/`:

```bash
bun run build
touch dist/.nojekyll
git subtree push --prefix dist origin gh-pages   # or push dist/ to the gh-pages branch
```
