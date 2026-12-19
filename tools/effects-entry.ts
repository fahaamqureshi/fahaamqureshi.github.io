// Bundled into ../effects.js by build-effects.sh. Exposes the five canvasui components used on the site.
import { createHeatmapReveal } from "./canvas-ui/src/lib/HeatmapReveal/HeatmapRevealVanilla";
import { createChromeObject } from "./canvas-ui/src/lib/ChromeObject/ChromeObjectVanilla";
import { createLiquid } from "./canvas-ui/src/lib/Liquid/LiquidVanilla";
import { createGlass } from "./canvas-ui/src/lib/Glass/GlassVanilla";
import { createBubble } from "./canvas-ui/src/lib/Bubble/BubbleVanilla";
(window as any).CUI = { createHeatmapReveal, createChromeObject, createLiquid, createGlass, createBubble };
