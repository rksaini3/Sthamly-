// Sthamly web: login ke upar ka animated न्यूरॉन. Cell ka body dhadakta hai, dendrites aur axon par signal chalte hain.
// Sirf SVG (SMIL animateMotion) aur CSS. Reduced-motion par signal rukte hain.
import "./NeuronHero.css";

const DENDRITES = [
  "M160 110 C140 80 128 62 112 44",
  "M168 96 C166 70 170 50 178 30",
  "M176 104 C196 84 214 72 236 66",
  "M150 124 C124 132 108 150 92 170",
  "M156 136 C140 160 136 178 130 202",
];
const AXON = "M190 128 C214 136 226 150 250 150 C270 150 276 132 300 132 C318 132 324 146 340 150";

export function NeuronHero() {
  return (
    <div className="nh-wrap" aria-hidden="true">
      <svg viewBox="0 0 400 240" className="nh-svg" focusable="false">
        <g className="nh-dendrites" fill="none" strokeLinecap="round">
          {DENDRITES.map((d) => (
            <path key={d} d={d} />
          ))}
          <path d="M112 44 l-16 -6 M112 44 l-4 -16 M236 66 l16 -6 M236 66 l6 14 M92 170 l-14 6 M130 202 l-6 14" />
        </g>
        <g className="nh-terminals">
          {[[112, 44], [178, 30], [236, 66], [92, 170], [130, 202]].map(([x, y], i) => (
            <circle key={`t${i}`} className="nh-tip" cx={x} cy={y} r="5" style={{ animationDelay: `${i * 0.35}s` }} />
          ))}
        </g>
        <path className="nh-axon" d={AXON} fill="none" strokeLinecap="round" />
        <g className="nh-segments">
          <rect x="262" y="138" width="14" height="18" rx="5" />
          <rect x="284" y="124" width="14" height="18" rx="5" />
        </g>
        <circle className="nh-end" cx="340" cy="150" r="6" />

        {/* Signal: chamakti goli soma se terminal tak chalti hai */}
        <circle className="nh-pulse" r="6">
          <animateMotion dur="2.6s" repeatCount="indefinite" path={DENDRITES[0]} keyPoints="1;0" keyTimes="0;1" calcMode="linear" />
        </circle>
        <circle className="nh-pulse" r="6">
          <animateMotion dur="2.6s" begin="1.3s" repeatCount="indefinite" path={AXON} />
        </circle>
        <circle className="nh-pulse nh-pulse-slow" r="5">
          <animateMotion dur="3.4s" begin="0.7s" repeatCount="indefinite" path={DENDRITES[3]} />
        </circle>

        <g className="nh-soma">
          <circle className="nh-body" cx="168" cy="120" r="34" />
          <circle className="nh-ring" cx="168" cy="120" r="14" fill="none" />
          <circle className="nh-nucleus" cx="168" cy="120" r="6" />
        </g>
      </svg>
    </div>
  );
}
