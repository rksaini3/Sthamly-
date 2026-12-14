// Sthamly web: login ke upar ka animated न्यूरॉन. Cell ka body, dendrites, axon aur us par chalte signal.
// Sirf SVG aur CSS: koi image nahi, koi library nahi. Reduced-motion par sirf ek sthir chitra.
import "./NeuronHero.css";

export function NeuronHero() {
  return (
    <div className="nh-wrap" aria-hidden="true">
      <svg viewBox="0 0 400 240" className="nh-svg" focusable="false">
        <g className="nh-dendrites" fill="none" strokeLinecap="round">
          <path d="M160 110 C140 80 128 62 112 44" />
          <path d="M168 96 C166 70 170 50 178 30" />
          <path d="M176 104 C196 84 214 72 236 66" />
          <path d="M150 124 C124 132 108 150 92 170" />
          <path d="M156 136 C140 160 136 178 130 202" />
          <path d="M112 44 l-16 -6 M112 44 l-4 -16 M236 66 l16 -6 M236 66 l6 14 M92 170 l-14 6 M130 202 l-6 14" />
        </g>
        <g className="nh-terminals">
          <circle cx="112" cy="44" r="5" />
          <circle cx="178" cy="30" r="5" />
          <circle cx="236" cy="66" r="5" />
          <circle cx="92" cy="170" r="5" />
          <circle cx="130" cy="202" r="5" />
        </g>
        <path className="nh-axon" d="M190 128 C214 136 226 150 250 150 C270 150 276 132 300 132 C318 132 324 146 340 150" fill="none" strokeLinecap="round" />
        <path className="nh-flow nh-flow-a" d="M160 110 C140 80 128 62 112 44" fill="none" strokeLinecap="round" />
        <path className="nh-flow nh-flow-b" d="M190 128 C214 136 226 150 250 150 C270 150 276 132 300 132 C318 132 324 146 340 150" fill="none" strokeLinecap="round" />
        <g className="nh-segments">
          <rect x="262" y="138" width="14" height="18" rx="5" />
          <rect x="284" y="124" width="14" height="18" rx="5" />
        </g>
        <circle className="nh-end" cx="340" cy="150" r="6" />
        <g className="nh-soma">
          <circle className="nh-body" cx="168" cy="120" r="34" />
          <circle className="nh-ring" cx="168" cy="120" r="14" fill="none" />
          <circle className="nh-nucleus" cx="168" cy="120" r="6" />
        </g>
      </svg>
    </div>
  );
}
