# Ittefaq Book Depot

[Explore the store](https://abdurehmansyed.github.io/Ittefaq-Book-Depot/)

Ittefaq Book Depot is an in-store bookshop on King Road near GHSS, Sohawa, Mandi Bahauddin. Browse school and university books, stationery, uniforms, sports gear and printing services. Call **0321 7727200** for availability.

![Ittefaq Book Depot website](docs/assets/shop-preview.jpg)

## Website

The site is static and runs without a backend or sign-in. It supports scrolling, touch gestures, keyboard navigation and reduced motion. Static artwork and a CSS clothes rail are available on devices without WebGL.

GitHub Pages serves the `docs` folder on the `main` branch. The compiled JavaScript, images and four silent video loops are included. The site uses relative links so the same folder can also be uploaded to a custom web host.

## Maintenance

Edit shop information and links in `docs/index.html` and visual styles in `docs/style.css`. To change the 3D scenes, edit `src` and rebuild the browser script.

```sh
npm ci
npm run build
```

Serve `docs` with a local HTTP server to check changes. Push the updated files to the main branch to refresh the website. Run `npm run standalone` to export a single offline HTML copy to the parent directory.

The optional `npm run films` script recreates the videos. It uses Chrome and FFmpeg, configured through the `CHROME_PATH` and `FFMPEG` environment variables.

The 3D animations use [Three.js](docs/assets/three-license.txt). The typeface is [Inter Tight](docs/assets/inter-tight-license.txt). Product illustrations are representative. The GS Tournament box photo is from [Muslim Sports](https://muslimsports.pk/products/gs-tournament-nylon-badminton-shuttlecock-white).
