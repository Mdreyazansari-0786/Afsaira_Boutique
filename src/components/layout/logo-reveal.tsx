import Image from "next/image";
import logo from "@/assets/logo.webp";

/** Styled and timed in globals.css; switched on by the script in lib/head-script.ts. */
export function LogoReveal() {
  return (
    <div className="intro" aria-hidden="true">
      <div className="intro-mark">
        <Image src={logo} alt="" sizes="340px" loading="eager" />
        <svg viewBox="0 0 100 100" fill="none">
          <mask id="intro-mask">
            <circle cx="50" cy="50" r="49" stroke="#fff" strokeWidth="2" pathLength="100" strokeDasharray="100" />
          </mask>
          <circle
            cx="50" cy="50" r="49" stroke="#b99a64" strokeWidth="0.5"
            strokeDasharray="2.4 1.4" mask="url(#intro-mask)" style={{ animation: "none" }}
          />
        </svg>
      </div>
    </div>
  );
}
