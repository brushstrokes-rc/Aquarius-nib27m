import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

function App() {
  const container = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    gsap.from(".box", {
      y: 100,
      opacity: 0,
      duration: 1.5,
      ease: "power3.out",
    });
  }, { scope: container });

  return (
    <div ref={container}>
      <div className="box">AHSP GSAP</div>
    </div>
  );
}

export default App;


