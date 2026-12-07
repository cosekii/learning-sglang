<script lang="ts">
  // A step animation's progress, in the stage's top right corner: it fills once per lap and restarts with the next.
  // `lap` changes when a lap starts; `ms` is one lap's length; `label` says whether it loops. Drawn inside the stage's SVG.
  // The badge is UI chrome, so keep its on-screen size fixed: the SVG's viewBox "meet" scale shrinks on a narrow desktop
  // (and changes per step), so compute the user-unit size from the live CTM instead of a fixed SVG size.
  import { onMount } from 'svelte';
  import { lang } from '../i18n';
  let { ms, lap, x = 640, y = 20, label = 'loops', minPx = 0 }: { ms: number; lap: number; x?: number; y?: number; label?: string; minPx?: number } = $props();
  const TARGET_CSS = 11;
  let textEl = $state<SVGTextElement>();
  function fitLabel() {
    if (!textEl) return;
    const ctm = textEl.getScreenCTM();
    if (!ctm) return;
    const scale = Math.hypot(ctm.b, ctm.d);
    // 11 CSS px on screen; a chapter can also floor the SVG user-unit font-size (the unit some audits read).
    if (scale > 0) textEl.style.fontSize = `${Math.max(TARGET_CSS / scale, minPx)}px`;
  }
  onMount(() => {
    fitLabel();
    const svg = textEl?.ownerSVGElement ?? null;
    const ro = svg ? new ResizeObserver(fitLabel) : null;
    if (svg && ro) ro.observe(svg);
    // a step change swaps the viewBox (and so the "meet" scale) without resizing the <svg> element itself.
    const mo = svg ? new MutationObserver(fitLabel) : null;
    if (svg && mo) mo.observe(svg, { attributes: true, attributeFilter: ['viewBox'] });
    window.addEventListener('resize', fitLabel);
    return () => { ro?.disconnect(); mo?.disconnect(); window.removeEventListener('resize', fitLabel); };
  });
</script>

<g aria-hidden="true">
  <text bind:this={textEl} x={x - 6} y={y + 5} text-anchor="end" class="tag loops">{label === 'loops' && $lang === 'zh' ? '循环' : label}</text>
  <rect {x} {y} width="64" height="5" rx="2.5" fill="var(--line)" />
  {#key lap}
    <rect {x} {y} width="64" height="5" rx="2.5" fill="var(--muted)" class="lp-fill" style="animation-duration: {ms}ms;" />
  {/key}
</g>

<style>
  /* Pre-hydration fallback (the JS above sets the exact size): large enough to clear 10 CSS px at the narrowest
     desktop width, where the SVG is height-limited and shrinks the most. */
  text.loops { font-size: 13px; }
  @media (max-width: 1080px) and (min-width: 900px) { text.loops { font-size: 18px; } }
  .lp-fill { transform-box: fill-box; transform-origin: left; animation-name: lp-fill; animation-timing-function: linear; animation-fill-mode: forwards; }
  @keyframes lp-fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
</style>
