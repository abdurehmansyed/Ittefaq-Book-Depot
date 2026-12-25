# Ittefaq Book Depot

[Explore the store](https://ittefaqbook.shop/)

Ittefaq Book Depot is an in-store bookshop on King Road near GHSS, Sohawa, Mandi Bahauddin. The shop is open daily from **6 AM to 9 PM** Pakistan time. Call **0321 7727200** for availability.

![Ittefaq Book Depot website](docs/assets/shop-preview.jpg)

## Website

The site is static and runs without a backend or sign-in. It supports scrolling, touch gestures, keyboard navigation and reduced motion. Static artwork and a CSS clothes rail are available on devices without WebGL.

GitHub Pages serves the `docs` folder on the `main` branch. The compiled JavaScript, images and four silent video loops are included. The site uses relative links so the same folder can also be uploaded to a custom web host.

## Maintenance

Edit shop information and links in `docs/index.html` and visual styles in `docs/style.css` and `docs/storefront.css`. The open sign in `src/storefront.js` uses Asia/Karachi time. Update it along with the displayed hours and structured data when opening times change. To change the 3D scenes, edit `src` and rebuild the browser script.

```sh
npm ci
npm run build
```

Serve `docs` with a local HTTP server to check changes. Push the updated files to the main branch to refresh the website. Run `npm run standalone` to export a single offline HTML copy to the parent directory.

The optional `npm run films` script recreates the videos. It uses Chrome and FFmpeg, configured through the `CHROME_PATH` and `FFMPEG` environment variables.

The 3D animations use [Three.js](docs/assets/three-license.txt). The typeface is [Inter Tight](docs/assets/inter-tight-license.txt). Product illustrations are representative. The GS Tournament box photo is from [Muslim Sports](https://muslimsports.pk/products/gs-tournament-nylon-badminton-shuttlecock-white).

## Book displays

Use the search button or press `/` to find a section. Choose a class or swipe the shelf horizontally. Select the centre book for a larger view. The catalogue illustrates the range in store. Call to check exact editions and subjects.

[BS books](https://ittefaqbook.shop/#bs-books) opens on Functional English. [Novels](https://ittefaqbook.shop/#novels) has Urdu and English shelves. The book shelves advance every 2.5 seconds unless the device requests reduced motion. Visitors can use the arrows, tap a spine, swipe or switch between perspective and straight views. Search accepts author names, Roman Urdu and Urdu script.

The book records in `docs/index.html` are grouped by `data-list` (`bs`, `ur`, `en`). Each row contains the title, byline, optional short spine title or Urdu title, binding colour and local image path. Update [cover sources](COVERS.md) with each change. The shelf animations are in `src/library.js`, with styles in `docs/library.css`. Urdu titles use [Noto Naskh Arabic](docs/assets/naskh-license.txt).

Run `npm run spines` after adding or reordering covers and commit the regenerated `docs/assets/spines.webp`. The shelves load this small sheet of thumbnails along with the selected book and its two neighbours. Offscreen scenes wait until the visitor approaches them. On sustained slow frames the 3D renderer steps down its resolution while keeping type and covers sharp.

## Bags and badminton

The [bag rail](https://ittefaqbook.shop/#bags) shows three school bags and three college backpacks. The [badminton court](https://ittefaqbook.shop/#badminton) displays four styles of racket followed by the nylon shuttle collection. The bag and racket pictures are AI-generated illustrations of the range. Check colours and models with the shop. The shuttle is rendered from the Three.js model with `node src/render.cjs --birdie`.

The interactive displays use `src/gear.js` and `docs/gear.css`. Left and right arrow keys and horizontal swipes change the item. With reduced motion enabled, the shot control opens a racket preview.

## Search visibility

The canonical page is [ittefaqbook.shop](https://ittefaqbook.shop/). The URLs with fragments lead to chapters within this page. The [sitemap](https://ittefaqbook.shop/sitemap.xml) lists the canonical page, and [robots.txt](https://ittefaqbook.shop/robots.txt) links to it. Keep the domain verification TXT record at the DNS provider. The shop information and website name are in the JSON-LD blocks in `docs/index.html`.

The school book display features a [Class 10 English textbook](https://mkg.com.pk/products/english-text-book-class-10th). Classes 4–8 use original Ittefaq class markers. The exam shelf shows examples from Hamdard Scholar for [Class 9](https://mkg.com.pk/products/hamdard-scholar-physics-9th-class-up-to-date-papers-exam-practice-2025) and [Class 10](https://mkg.com.pk/products/hamdard-scholar-english-10th-class-up-to-date-papers-exam-2025), and Scholar Easy Exam for [Class 11](https://scholarpublications.pk/shop/products/chemistry-11-easy-exam-up-to-date-solved-papers-2025-26) and [Class 12](https://scholarpublications.pk/shop/products/biology-12-easy-exam-up-to-date-solved-papers-2018-2025).

Scholar Publications supplied the catalogue imagery on these product pages for the featured 2026 Punjab series.

| Class | Subjects |
| --- | --- |
| 11 | [Chemistry](https://scholarpublications.pk/shop/products/chemistry-11-subjective-punjab-board), [Physics](https://scholarpublications.pk/shop/products/physics-11-subjective-punjab-board), [Mathematics](https://scholarpublications.pk/shop/products/mathematics-11-subjective-punjab-board), [Biology](https://scholarpublications.pk/shop/products/biology-11-subjective-punjab-board) |
| 12 | [Chemistry](https://scholarpublications.pk/shop/products/chemistry-12-subjective-punjab-board), [Physics](https://scholarpublications.pk/shop/products/physics-12-subjective-punjab-board), [Mathematics](https://scholarpublications.pk/shop/products/mathematics-12-subjective-punjab-board), [Biology](https://scholarpublications.pk/shop/products/biology-12-subjective-punjab-board) |
