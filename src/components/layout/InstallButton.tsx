import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void> };

// The browser can fire this before React mounts, so it is caught at module level
let saved: InstallEvent | null = null;
const changed = () => window.dispatchEvent(new Event("xyron-install"));
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  saved = e as InstallEvent;
  changed();
});
window.addEventListener("appinstalled", () => {
  saved = null;
  changed();
});

export default function InstallButton() {
  const [event, setEvent] = useState(saved);
  useEffect(() => {
    const update = () => setEvent(saved);
    update();
    window.addEventListener("xyron-install", update);
    return () => window.removeEventListener("xyron-install", update);
  }, []);
  if (!event) return null;
  return (
    <button
      type="button"
      onClick={async () => {
        await event.prompt();
        saved = null;
        changed();
      }}
    >
      Download app
    </button>
  );
}
