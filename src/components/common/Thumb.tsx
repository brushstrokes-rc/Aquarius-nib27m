import { useEffect, useState } from "react";
export default function Thumb({ blob }: { blob: Blob }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url ? <a href={url} target="_blank" rel="noreferrer"><img className="thumb" src={url} alt="Saved upload, open full size" /></a> : null;
}
