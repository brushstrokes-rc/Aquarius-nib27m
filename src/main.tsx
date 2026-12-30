import React from "react";
import ReactDOM from "react-dom/client";
import App from "./app";
import "./sync/track";
import "./utils/sound";
import "./styles/globals.css";
import "./styles/themes.css";
import "./styles/neon.css";
import "./styles/future.css";
import "./styles/home.css";

if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);

// Cloud code loads separately so the app still opens fast
import("./sync/cloud").then(c => c.start()).catch(() => { /* offline: local data still works */ });

ReactDOM.createRoot(
  document.getElementById("root")!
).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
