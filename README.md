# Synaptro.AI company website

The public website lives in `static-site/`. Each route has its own HTML document and search metadata. The previous React implementation remains in `src/`.

## Development and deployment

Run `npm install` and `npm run dev` for the local preview. Run `npm run build` to produce the static site in `dist/`. The existing `npm run deploy` command builds and publishes that directory to GitHub Pages.

Edit shared styles in `static-site/css/styles.css` and homepage layouts in `static-site/css/landing.css`. Form handling lives in `static-site/js/main.js` and uses Formspree. Interactive examples live in `static-site/js/demos.js`. Update the sitemap when adding a public page.
