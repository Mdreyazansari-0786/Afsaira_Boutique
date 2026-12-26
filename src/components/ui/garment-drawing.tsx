import type { GarmentId } from "@/content/garments";

/**
 * Tailor's line drawings, 300 x 400. `half` holds the left side only and is
 * mirrored, so both sides always match. `whole` is drawn once, `fine` as dashed
 * stitching, and `over` hides what lies beneath it, like a dupatta.
 */
type Drawing = { half: string[]; whole?: string[]; over?: string[]; fine?: string[]; fineHalf?: string[] };

const drawings: Record<GarmentId, Drawing> = {
  kurti: {
    half: [
      "M126 40 L88 54 L46 150 L74 161 L103 108",
      "M88 54 C97 72 101 90 103 108 C107 142 106 158 102 178 C95 214 90 262 86 340 C108 347 130 349 150 349",
      "M126 40 C129 64 138 80 150 86",
      "M133 38 C136 56 142 68 150 73",
      "M50 141 L78 152",
    ],
    whole: ["M150 86 V136"],
    fineHalf: ["M94 332 C112 338 132 340 150 340", "M97 230 L93 330"],
  },
  suit: {
    half: [
      "M130 24 L98 35 L60 118 L84 128 L110 82",
      "M98 35 C106 50 109 66 110 82 C113 108 112 122 109 138 C103 168 99 204 96 250 C114 255 132 257 150 257",
      "M130 24 C132 44 140 56 150 60",
      "M104 253 L108 378 L138 378 L148 257",
      "M107 366 L139 366",
    ],
    whole: ["M150 60 V104"],
    fineHalf: ["M102 243 C118 247 134 249 150 249", "M64 110 L87 119"],
  },
  "salwar-suit": {
    half: [
      "M130 22 L98 33 L62 112 L86 122 L110 80",
      "M98 33 C106 48 109 64 110 80 C113 104 112 118 109 132 C103 158 99 186 96 222 C114 227 132 229 150 229",
      "M130 22 C133 40 140 50 150 53",
      "M97 224 C74 262 76 316 104 352 L104 372 L132 372 L132 352 C142 318 148 276 150 229",
      "M104 352 H132",
    ],
    fineHalf: ["M106 230 C92 270 96 316 112 350", "M122 230 C116 272 116 318 120 350", "M102 214 C118 218 134 220 150 220"],
    over: ["M174 24 C180 110 178 200 170 300 L208 304 C214 206 214 112 200 34 Z", "M171 286 L209 290"],
    fine: ["M183 40 C190 118 188 204 182 284", "M193 44 C201 120 200 206 196 285"],
  },
  palazzo: {
    half: [
      "M106 46 H150",
      "M106 46 L105 64 H150",
      "M105 64 C96 130 74 250 52 352 C78 362 108 364 134 358 C142 270 148 190 150 132",
      "M55 340 C80 349 108 351 135 346",
    ],
    whole: ["M150 64 V132"],
    fineHalf: ["M118 66 C112 150 98 260 82 352", "M132 66 C130 160 122 260 110 354"],
  },
  lehenga: {
    half: [
      "M124 24 L98 34 L80 78 L103 87 L112 66",
      "M98 34 C107 46 111 56 112 66 C114 82 114 94 112 106 C126 110 138 111 150 111",
      "M124 24 C126 46 138 56 150 58",
      "M114 142 H150",
      "M114 142 L112 154 C96 220 58 306 28 356 C66 376 108 382 150 382",
      "M112 154 H150",
      "M35 344 C70 362 110 368 150 368",
      "M44 328 C76 345 112 351 150 351",
    ],
    fineHalf: ["M122 155 C112 226 88 306 68 344", "M136 155 C132 230 122 306 108 352", "M84 69 L106 78"],
    whole: ["M150 154 V351"],
  },
  blouse: {
    half: [
      "M112 84 L70 104 L30 208 L76 226 L100 176",
      "M70 104 C86 126 97 150 100 176 C105 210 106 236 102 276 C118 283 134 286 150 286",
      "M112 84 C112 150 126 196 150 206",
      "M35 195 L81 213",
      "M102 262 C118 269 134 272 150 272",
      "M112 98 C126 104 138 105 150 104",
      "M150 104 C140 90 126 94 132 104 C138 112 146 108 150 104",
      "M150 104 C146 124 142 140 138 156",
    ],
    fineHalf: ["M104 88 C105 158 121 208 150 219", "M124 212 C120 234 120 250 122 266"],
    whole: ["M138 156 l-5 14 h10 z", "M162 156 l-5 14 h10 z"],
  },
  gown: {
    half: [
      "M124 22 L100 33 L70 142 L88 147 L112 76",
      "M100 33 C108 48 111 62 112 76 C116 102 117 116 116 132 C128 138 140 140 150 141",
      "M124 22 C126 42 138 54 150 62",
      "M116 132 C104 216 72 310 46 362 C78 378 114 384 150 384",
      "M52 350 C82 365 116 371 150 371",
    ],
    fineHalf: ["M128 139 C120 220 100 312 84 366", "M140 141 C138 226 128 316 118 376", "M128 60 C126 88 128 112 132 136"],
    whole: ["M150 141 V371"],
  },
};

type Props = { id: GarmentId; className?: string };

export function GarmentDrawing({ id, className = "" }: Props) {
  const { half, whole = [], over = [], fine = [], fineHalf = [] } = drawings[id];
  const mirror = "translate(300 0) scale(-1 1)";
  const solid = (d: string) => <path key={d} d={d} pathLength={1} strokeDasharray={1} data-draw="" />;
  const dashed = (d: string) => <path key={d} d={d} />;

  return (
    <svg
      viewBox="0 0 300 400" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"
      className={className} aria-hidden="true"
    >
      <g strokeWidth="1.75">
        <g>{half.map(solid)}</g>
        <g transform={mirror}>{half.map(solid)}</g>
        {whole.map(solid)}
      </g>
      <g strokeWidth="1" strokeDasharray="5 4" opacity="0.7">
        <g>{fineHalf.map(dashed)}</g>
        <g transform={mirror}>{fineHalf.map(dashed)}</g>
      </g>
      <g strokeWidth="1.75" fill="var(--page)">{over.map(solid)}</g>
      <g strokeWidth="1" strokeDasharray="5 4" opacity="0.7">{fine.map(dashed)}</g>
    </svg>
  );
}
