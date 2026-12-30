# Yabets Kifle, portfolio

A building in Addis Ababa that is still going up. Each floor is a live product; the unfinished roof is the contact section.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

Any static host works. Vercel and Netlify detect Vite by themselves.

| File | What it holds |
|---|---|
| `index.html` | All the words and links. Edit text here. |
| `src/style.css` | Colours, type, layout |
| `src/main.js` | Lift buttons, copy button, gates, clock, decides whether 3D loads |
| `src/toys.js` | The three floors you can use: wish wall, site builder, kitfo poll. Nothing typed leaves the page |
| `src/building.js` | Camera stops, light, scroll and pointer |
| `src/model.js` | The building itself, drawn in code (no model files) |
| `src/assets/*.webp` | Product screenshots, used on the screens in each room and as stills without 3D |
| `scripts/work.mjs` | Words and pictures for the project detail pages (`/work/...`) |
| `cv/cv.html` | Source of the CV. Print it to PDF from Chrome and save as `public/Yabets-Kifle-CV.pdf` |

The page is complete without 3D. The building is skipped on data-saver, 2G or no WebGL 2, jumps between still pictures under reduced motion, and draws nothing while the page is still.

Font: Archivo, SIL Open Font License (`src/assets/archivo-LICENSE.txt`).
