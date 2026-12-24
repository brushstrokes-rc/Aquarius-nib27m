// To add a theme: add an entry here and a matching [data-theme="id"] block in styles/themes.css.
type Theme = { id: string; name: string; shape: string; enter: gsap.TweenVars; idle?: gsap.TweenVars };
const loop = { repeat: -1, yoyo: true, transformOrigin: "50% 50%" };
export const THEMES: Theme[] = [
  { id: "minimal", name: "Minimal", shape: "M50 8a42 42 0 1 0 .1 0Z", enter: { y: 24, ease: "power3.out" } },
  { id: "night", name: "Night", shape: "M62 10a42 42 0 1 0 28 62a36 36 0 0 1-28-62Z", enter: { y: 16, ease: "power2.out" },
    idle: { ...loop, rotation: 8, duration: 3 } },
  { id: "futuristic", name: "Futuristic", shape: "M50 6L88 28V72L50 94L12 72V28Z", enter: { x: 60, skewX: -6, ease: "expo.out" },
    idle: { rotation: 360, duration: 18, repeat: -1, ease: "none", transformOrigin: "50% 50%" } },
  { id: "fantasy", name: "Fantasy", shape: "M50 6L88 18V50C88 74 70 88 50 96C30 88 12 74 12 50V18Z", enter: { scale: 0.96, ease: "sine.out" },
    idle: { ...loop, scale: 1.07, duration: 1.8, ease: "sine.inOut" } },
  { id: "retro", name: "Retro", shape: "M38 8h24v24h24v36H62v24H38V68H14V32h24Z", enter: { y: -24, ease: "steps(5)" },
    idle: { ...loop, y: -6, duration: 0.6, ease: "steps(2)" } },
  { id: "nature", name: "Nature", shape: "M50 6C92 30 90 74 50 94C10 74 8 30 50 6Z", enter: { y: 30, rotation: 0.6, ease: "back.out(1.4)" },
    idle: { ...loop, rotation: 7, duration: 2.6, ease: "sine.inOut" } },
];
export const getTheme = (id: string) => THEMES.find(t => t.id === id) ?? THEMES[0];
