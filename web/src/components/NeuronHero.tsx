// Sthamly web: login ke upar chalta hua न्यूरॉन. Logo jaisi ek hi ink ki shape, us par signal chalte hain.
// Sirf SVG (SMIL) aur CSS. Reduced-motion par signal ruk jaate hain.
import "./NeuronHero.css";

const DENDRITES = [
  "M150 104 C134 84 122 66 108 48",
  "M164 92 C162 72 166 54 176 36",
  "M180 102 C200 88 216 78 236 70",
  "M146 130 C124 136 108 152 94 172",
  "M154 142 C142 164 138 182 132 204",
];
const AXON = "M204 130 C226 136 236 150 258 150 C276 150 282 134 302 134 C318 134 324 148 340 152";

export function NeuronHero() {
  return (
    <div className="nh-wrap" aria-hidden="true">
      <svg viewBox="0 0 400 240" className="nh-svg" focusable="false">
        <g className="nh-shape" fill="none" strokeLinecap="round">
          {DENDRITES.map((d) => (
            <path key={d} d={d} className="nh-dendrite" />
          ))}
          <path d={AXON} className="nh-axon" />
          <path d="M108 48 l-16 -6 M108 48 l-4 -16 M236 70 l16 -6 M236 70 l6 14 M94 172 l-14 6 M132 204 l-6 14" className="nh-twig" />
        </g>
        <g className="nh-segments">
          <rect x="250" y="142" width="16" height="16" rx="6" />
          <rect x="286" y="126" width="16" height="16" rx="6" />
        </g>
        <g className="nh-terminals">
          {[[108, 48], [176, 36], [236, 70], [94, 172], [132, 204], [340, 152]].map(([x, y], i) => (
            <circle key={`t${i}`} cx={x} cy={y} r="7" />
          ))}
        </g>

        {/* Signal: ek chamakti goli soma se axon aur dendrites par chalti hai */}
        <circle className="nh-signal" r="5">
          <animateMotion dur="2.8s" repeatCount="indefinite" path={AXON} />
        </circle>
        <circle className="nh-signal" r="5">
          <animateMotion dur="2.8s" begin="1.4s" repeatCount="indefinite" path={DENDRITES[0]} />
        </circle>
        <circle className="nh-signal nh-signal-soft" r="4">
          <animateMotion dur="3.6s" begin="0.7s" repeatCount="indefinite" path={DENDRITES[3]} />
        </circle>

        <g className="nh-soma">
          <ellipse className="nh-body" cx="168" cy="120" rx="44" ry="38" />
          <circle className="nh-ring" cx="168" cy="120" r="14" fill="none" />
          <circle className="nh-nucleus" cx="168" cy="120" r="6" />
        </g>
      </svg>
    </div>
  );
}
