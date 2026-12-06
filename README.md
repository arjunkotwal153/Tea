<div align="center">

# 🍂 EMBERLEAF
### **TASTE AUTUMN**

**A small, cinematic journey from hillside harvest to tea tin.**

<a href="#experience"><img alt="Scroll-driven story" src="https://img.shields.io/badge/EXPERIENCE-Scroll--driven-c8653f?style=for-the-badge&labelColor=5a2e1f"></a>
<a href="#technology"><img alt="Built with" src="https://img.shields.io/badge/BUILT_WITH-Vanilla_HTML_%2B_CSS_%2B_JS-e9a17c?style=for-the-badge&labelColor=5a2e1f"></a>
<a href="#accessibility"><img alt="Accessibility" src="https://img.shields.io/badge/MOTION-Reduced--motion_ready-f4d2bb?style=for-the-badge&labelColor=5a2e1f"></a>

<br>

### ✨ 𝑴𝒂𝒅𝒆 𝒃𝒚 **Kamlesh Singh Kotwal**

</div>

---

<div align="center">
<h3>✦ A harvest, pressed into a story ✦</h3>

<img src="./assets/emberleaf-showcase.svg" alt="An animated, dimensional Emberleaf tea-tin illustration against warm autumn hills" width="100%">

| 🌄 **THE HILLS** | 🌿 **THE BLEND** | 🫖 **THE COLLECTION** |
|:---:|:---:|:---:|
| <code>01 — AUTUMN</code> | <code>02 — INGREDIENTS</code> | <code>03 — EMBERLEAF</code> |
| Amber tea-garden dunes | Six botanicals gather and fall | A sculptural three-tin reveal |

</div>

## Experience

Emberleaf is an editorial product story built as one fixed, full-screen stage. Scroll to move through eight connected compositions:

1. **Taste autumn** — warm tea hills and marigold corners introduce the harvest.
2. **Meet the ingredients** — rose, black tea, peel, cassia, resins, and cardamom settle into a labeled grid.
3. **Gather and blend** — the ingredients converge in a transparent glass funnel over **BLENDS**.
4. **The finishing drop** — a drop falls into the hero tin; the lid completes the product.
5. **The collection** — three tins rise onto travertine-inspired plinths beneath the Emberleaf wordmark.

> **Depth without the clutter:** layered cut-out artwork, carefully staged perspective, soft dimensional shadows, warm color fields, and smooth state-to-state motion create the tactile, 3D-inspired look.

## Motion & controls

- Scroll or swipe to scrub the story continuously; the scene follows your progress in both directions.
- Wheel input glides gently, then settles to a nearby story beat after a short pause.
- Use **↑ / ↓**, **Page Up / Page Down**, **Space**, **Home**, or **End** to navigate between beats.
- Every scene is composed together—no staggered transitions or surprise cuts.
- If your device prefers reduced motion, the story stays scrollable and state changes snap without the extra smoothing.

## Run locally

No build step, framework, or package installation is required.

1. Download or clone this repository.
2. Open `index.html` in a modern browser.
3. For the most reliable image loading, serve the folder from a local web server (for example, VS Code Live Server).

The artwork is loaded from the image URLs in the brief through the Higgsfield image proxy. An internet connection is needed for the artwork and Marcellus typeface.

## Project files

| File | Purpose |
|---|---|
| [`index.html`](./index.html) | Scroll-driven home story |
| [`blends.html`](./blends.html) | Blend collection page |
| [`harvests.html`](./harvests.html) | Ingredient guide |
| [`shopping.html`](./shopping.html) | Product cards with a working demo bag counter |
| [`stores.html`](./stores.html) | Searchable sample tasting-room directory |
| [`styles.css`](./styles.css) | Responsive editorial styling, depth, typography, and reduced-motion rules |
| [`script.js`](./script.js) | Image preparation, canvas keys, responsive scene states, and scroll interaction |
| [`pages.css`](./pages.css) / [`pages.js`](./pages.js) | Shared content-page styling and page interactions |

## Technology

**HTML5** · **CSS3** · **Vanilla JavaScript** · **Canvas 2D** · **Marcellus**

The cut-out artwork stays in its original image sheets. JavaScript draws the photo assets to canvas, removes their flat backgrounds at runtime, and positions ingredient/product sprites as the story progresses. Scene geometry adapts between a landscape design frame and a portrait frame.

## Accessibility

- Semantic landmarks, descriptive page title, and a screen-reader story description.
- Keyboard navigation for all eight story states.
- Focus-visible navigation links.
- `prefers-reduced-motion` support, including instant state changes and no entrance fade.
- Helpful on-page notice if one or more remote artwork assets fail to load.

The shopping bag is a front-end demonstration only; checkout and payment are not connected. Store listings are fictional examples, not real addresses.

## Credits

**Designed and built by Kamlesh Singh Kotwal.**  
Emberleaf and its tea collection are fictional; the supplied artwork is loaded from the original Higgsfield result URLs and is not re-hosted.

<div align="center">

### 🍁 Made with warmth, motion, and a little autumn magic. 🍁

</div>
