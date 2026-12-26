/** Line drawing of a kurta with the measurements a tailor takes. */
const half = [
  "M300 158 C276 150 258 124 252 92 L176 120",
  "M176 120 L74 330 L132 356 L197 232",
  "M176 120 C184 158 190 196 197 232",
  "M197 232 C206 286 208 322 203 362 C192 430 178 478 172 526",
  "M172 526 L148 700 C196 712 248 716 300 716",
  "M80 318 L138 344",
  "M264 86 C270 120 284 142 300 146",
];

const measures = [
  { y: 246, x1: 201, x2: 399, label: "Chest" },
  { y: 362, x1: 203, x2: 397, label: "Waist" },
  { y: 526, x1: 172, x2: 428, label: "Hip" },
];

export function PatternDrawing({ className = "" }: { className?: string }) {
  const outline = {
    pathLength: 1,
    strokeDasharray: 1,
    "data-draw": "",
  } as const;

  return (
    <svg
      viewBox="40 60 560 690"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role="img"
      aria-label="Drawing of a kurta marked with chest, waist, hip and length measurements"
      data-draw-area
    >
      <g strokeWidth="1.75">
        {[undefined, "translate(600 0) scale(-1 1)"].map((transform, side) => (
          <g key={side} transform={transform}>
            {half.map((d) => (
              <path key={d} d={d} {...outline} />
            ))}
          </g>
        ))}
        <path d="M300 158 V286" {...outline} />
      </g>

      {/* Seam allowance and centre line, as on a paper pattern */}
      <g data-ink strokeWidth="1" strokeDasharray="6 5" className="text-champagne">
        <path d="M300 300 V704" />
        <path d="M185 528 L162 688 C206 698 250 702 300 702" />
        <path d="M415 528 L438 688 C394 698 350 702 300 702" />
      </g>
      <g data-ink fill="currentColor" stroke="none">
        {[180, 206, 232, 258].map((y) => (
          <circle key={y} cx="300" cy={y} r="3.5" />
        ))}
      </g>

      <g className="text-champagne" strokeWidth="1.25">
        {measures.map((m) => (
          <g key={m.label}>
            <path d={`M${m.x1} ${m.y} H${m.x2}`} {...outline} />
            <path data-ink d={`M${m.x1} ${m.y - 7} v14 M${m.x2} ${m.y - 7} v14`} />
            <text data-ink x="316" y={m.y - 9} fill="currentColor" stroke="none" fontSize="18" fontFamily="var(--font-instrument)">
              {m.label}
            </text>
          </g>
        ))}
        <path d="M556 92 V716" {...outline} />
        <path data-ink d="M548 92 h16 M548 716 h16" />
        <text
          data-ink x="0" y="0" transform="translate(580 440) rotate(-90)" fill="currentColor" stroke="none"
          fontSize="18" fontFamily="var(--font-instrument)"
        >
          Length
        </text>
      </g>
    </svg>
  );
}
