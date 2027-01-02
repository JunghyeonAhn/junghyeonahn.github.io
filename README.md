# Junghyeon Ahn portfolio

Static portfolio site. Content lives in `data.js`; `scripts/build.js` prerenders every page so search engines and AI crawlers can read it without JavaScript.

## Edit content
- Projects, numbers, order, flows, design diagrams (`DIAGRAMS`): `data.js`
- Page order and layout (what comes first, what sits inside what): `scripts/render.js`
- Interactions (process diagram, filters, mockup on phones, language memory): `site.js`
- Styles: `styles.css`
- Site address and contact links: `site.config.json`

## Build locally
```bash
node scripts/build.js      # writes _site/
```

## Deploy
- GitHub Pages: `.github/workflows/pages.yml` builds and publishes on every push to `main`, daily, and on demand.
- Vercel: `vercel.json` runs the same build with `basePath "/"`.

## Custom domain later
1. Set `siteUrl` to `https://your-domain` and `basePath` to `/` in `site.config.json`.
2. Add the domain in Settings → Pages and point DNS at GitHub Pages.
