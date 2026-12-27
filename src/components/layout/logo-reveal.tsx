import { Emblem } from "@/components/three-d/emblem";

/** Styled and timed in globals.css; switched on by the script in lib/head-script.ts. Its pictures load only when it plays. */
export function LogoReveal() {
  return (
    <div className="intro on-photo" aria-hidden="true">
      <div className="intro-veil" />
      <div className="intro-mark">
        <Emblem width={340} sizes="(width < 40rem) 208px, 340px" />
        <svg viewBox="0 0 100 100" fill="none">
          <mask id="intro-mask">
            <circle cx="50" cy="50" r="49" stroke="#fff" strokeWidth="2" pathLength="100" strokeDasharray="100" />
          </mask>
          <circle
            cx="50" cy="50" r="49" stroke="var(--color-gold)" strokeWidth="0.5"
            strokeDasharray="2.4 1.4" mask="url(#intro-mask)" style={{ animation: "none" }}
          />
        </svg>
      </div>
    </div>
  );
}
