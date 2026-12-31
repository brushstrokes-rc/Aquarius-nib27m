// Start sound with the logo screen, and a click sound on buttons (not on buttons that add or save data)
const ctx = new AudioContext();
const load = (name: string) => fetch(`${import.meta.env.BASE_URL}sounds/${name}`)
  .then(r => r.arrayBuffer()).then(data => ctx.decodeAudioData(data)).catch(() => null);
const startSound = load("start.wav");
const clickSound = load("click.wav");

export const isMuted = () => { try { return localStorage.getItem("xyron-mute") === "1"; } catch { return false; } };
export const setMuted = (muted: boolean) => { try { localStorage.setItem("xyron-mute", muted ? "1" : "0"); } catch { /* storage blocked */ } };

function play(buffer: AudioBuffer | null) {
  if (!buffer || isMuted()) return;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start();
}

const BUTTONS = "button, summary, .page-btn, .tiles a, .pending a, .bottom-nav a, .sidebar a";
document.addEventListener("click", async e => {
  // This click sound belongs to the Futuristic theme; other themes get their own later
  if (document.documentElement.dataset.theme !== "futuristic") return;
  const el = (e.target as Element).closest(BUTTONS);
  if (!el || (el instanceof HTMLButtonElement && el.type === "submit" && el.form)) return;
  await ctx.resume();
  play(await clickSound);
}, true);

async function splashScreen() {
  const splash = document.getElementById("splash");
  if (!splash) return;
  // the logo zooms to fill the screen and opens the app
  const hide = () => { splash.classList.add("zoom"); setTimeout(() => { splash.remove(); window.dispatchEvent(new Event("splash-done")); }, 850); };
  // Start timing only when the logo is really on screen (after the phone's own start screen)
  await splash.querySelector("img")!.decode().catch(() => {});
  if (document.visibilityState !== "visible") await new Promise(done => document.addEventListener("visibilitychange", done, { once: true }));
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  await new Promise(done => setTimeout(done, 500));
  if (isMuted()) { setTimeout(hide, 1200); return; }
  const begin = async () => {
    const sound = await startSound;
    play(sound);
    setTimeout(hide, sound ? sound.duration * 1000 : 800);
  };
  // An installed app may play at once; a browser tab needs one tap first
  await Promise.race([ctx.resume(), new Promise(done => setTimeout(done, 300))]);
  if (ctx.state === "running") return begin();
  splash.querySelector("small")!.hidden = false;
  const skip = setTimeout(hide, 4000);
  splash.addEventListener("pointerdown", () => { clearTimeout(skip); ctx.resume().then(begin); }, { once: true });
}
splashScreen();
