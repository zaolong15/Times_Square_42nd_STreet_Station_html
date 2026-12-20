# Third-party notices

`index.html` bundles the following components. Their original licenses apply to
those parts.

## Three.js r170

- Project: https://threejs.org · https://github.com/mrdoob/three.js
- License: MIT — Copyright © 2010–2024 three.js authors
- Usage: 3D renderer, post-processing passes (`EffectComposer`, `UnrealBloomPass`,
  `BokehPass`, `AfterimagePass`, `ShaderPass`, `OutputPass`), `Reflector` and
  `BufferGeometryUtils`. Installed as a dev dependency (`three@0.170.0`) and
  minified into `index.html` by the build script.

## Fonts (embedded as WOFF2 in `src/fonts/embedded.css`)

All three families were downloaded from Google Fonts (Latin subset) and are
distributed under the **SIL Open Font License, Version 1.1**
(https://openfontlicense.org).

| Family | Styles used | Copyright |
| --- | --- | --- |
| Barlow Condensed | 400, 500, 600, 700 + italic 500, 600 | © 2017 The Barlow Project Authors (Jeremy Tribby) |
| IBM Plex Mono | 400, 500, 600 | © 2017 IBM Corp. |
| Playfair Display | 600, 700 + italic 500, 600 | © 2017 The Playfair Project Authors (Claus Eggers Sørensen) |

## esbuild

- Project: https://esbuild.github.io — MIT License, © 2020 Evan Wallace
- Usage: build-time bundler only (not included in the shipped HTML).

## Notice

This is an unofficial, non-commercial fan project. It is not affiliated with,
endorsed by, or sponsored by the Metropolitan Transportation Authority (MTA),
NYC Transit, the City of New York, or any transit agency. Station names, route
bullets, and public-art titles are referenced for identification and tribute;
all mosaics, posters, signage artwork, and 3D geometry in the scene are
original procedural illustrations inspired by the real station, not copies of
the originals.
