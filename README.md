# HealHome

Home-cooked meals for diabetes, kidney, heart and post-surgery diets, delivered in a steel tiffin.

**Live site:** https://mokaseshu.github.io/healhome/
**Ordering app:** https://mokaseshu.github.io/healhome/app/

![HealHome](docs/assets/img/share.jpg)

## What is inside

- A home page where a real photo of a tiffin opens in depth as you scroll, with steam and flying ingredients, four rooms that share one table, and a plate builder that adds up nutrition for each diet
- On phones, one bar at the bottom holds the menu and the order button, the four rooms are photos you swipe, and the tray has its own screen
- An ordering app with 22 dishes, diet checks, a tray, live order tracking, messages and notifications

HealHome is a concept. Cooks, distances, prices and nutrition numbers are samples, and orders are simulated in the browser. Nobody is charged and no food is sent. Meal limits are general guides and do not replace advice from a doctor or dietitian.

## Run it

```
npm install
npm run build
```

The finished site is in `docs/`. Open it with any static server.

| Folder | What it holds |
| --- | --- |
| `src/` | Page, styles, motion, photo tiffin (`rig.js`, `hero.js`) and plate builder |
| `src/app/` | Ordering app |
| `docs/` | Built site that GitHub Pages serves |

## Credits

Built with [GSAP](https://gsap.com) and [Lenis](https://lenis.dev). The tiffin photo was sharpened with [4xNomosWebPhoto](https://github.com/Phhofm/models) by Philip Hofmann and given depth with [Depth Anything V2 Small](https://github.com/DepthAnything/Depth-Anything-V2). Set in [Anek](https://github.com/EkType/Anek) by Ek Type under the SIL Open Font License. The people, rooms and food in the photos were made with AI in Canva, Figma and Adobe, and do not show real patients or cooks.
