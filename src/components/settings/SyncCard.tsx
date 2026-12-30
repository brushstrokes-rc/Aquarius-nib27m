import { useState, useSyncExternalStore } from "react";
import Card from "../common/Card";
import { getInfo, subscribe } from "../../sync/track";

export default function SyncCard() {
  const { code, text } = useSyncExternalStore(subscribe, getInfo);
  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");
  const shown = code.match(/.{4}/g)?.join("-") ?? "";
  const connect = async () => {
    if (!window.confirm("This device's current data will be REPLACED by the other device's data. Continue?")) return;
    setMessage("Connecting…");
    try { await (await import("../../sync/cloud")).join(input); }
    catch (e) { setMessage(e instanceof Error ? e.message : "Could not connect."); }
  };
  return (
    <Card title="Device sync">
      <p role="status">{text}</p>
      {code && <>
        <p>This device's code. Keep it private and save it somewhere.</p>
        <p style={{ wordBreak: "break-all", userSelect: "all" }}><strong>{shown}</strong></p>
        <button type="button" onClick={() => navigator.clipboard.writeText(shown).then(() => setMessage("Code copied"), () => setMessage("Select and copy the code."))}>Copy code</button>
        <label>Code from your other device<input value={input} onChange={e => setInput(e.target.value)} /></label>
        <button type="button" disabled={!input.trim()} onClick={connect}>Connect this device</button>
      </>}
      <p role="status">{message}</p>
    </Card>
  );
}
