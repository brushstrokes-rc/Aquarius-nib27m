// To add a theme: add an entry here and a matching [data-theme="id"] block in styles/themes.css.
type Theme = { id: string; name: string; shape: string; enter: gsap.TweenVars; idle?: gsap.TweenVars };
const loop = { repeat: -1, yoyo: true, transformOrigin: "50% 50%" };
export const THEMES: Theme[] = [
  { id: "neon", name: "Neon", shape: "M50 6L84 50L50 94L16 50Z", enter: { y: 16, ease: "power2.out" } },
  { id: "minimal", name: "Minimal", shape: "M50 8a42 42 0 1 0 .1 0Z", enter: { y: 24, ease: "power3.out" } },
  { id: "night", name: "Night", shape: "M62 10a42 42 0 1 0 28 62a36 36 0 0 1-28-62Z", enter: { y: 16, ease: "power2.out" },
    idle: { ...loop, rotation: 8, duration: 3 } },
  { id: "futuristic", name: "Futuristic", shape: "M50 6L88 28V72L50 94L12 72V28Z", enter: { x: 60, skewX: -6, ease: "expo.out" },
    idle: { rotation: 360, duration: 18, repeat: -1, ease: "none", transformOrigin: "50% 50%" } },
];
export const getTheme = (id: string) => THEMES.find(t => t.id === id) ?? THEMES[0];
