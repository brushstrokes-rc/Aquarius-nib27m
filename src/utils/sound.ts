// Start sound with the logo screen, and a click sound on buttons (not on buttons that add or save data)
const ctx = new AudioContext();
const load = (name: string) => fetch(`${import.meta.env.BASE_URL}sounds/${name}`)
  .then(r => r.arrayBuffer()).then(data => ctx.decodeAudioData(data)).catch(() => null);
const startSound = load("start.wav");
const clickSound = load("click.wav");

function play(buffer: AudioBuffer | null) {
  if (!buffer) return;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start();
}

const BUTTONS = "button, summary, .page-btn, .tiles a, .pending a, .bottom-nav a, .sidebar a";
document.addEventListener("click", async e => {
  const el = (e.target as Element).closest(BUTTONS);
  if (!el || (el instanceof HTMLButtonElement && el.type === "submit" && el.form)) return;
  await ctx.resume();
  play(await clickSound);
}, true);

async function splashScreen() {
  const splash = document.getElementById("splash");
  if (!splash) return;
  const hide = () => splash.remove();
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
