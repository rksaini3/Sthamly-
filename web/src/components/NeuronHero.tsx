// Sthamly web: login ka सिनेमैटिक न्यूरॉन. Sirf सादा सफ़ेद-स्लेटी रंग, गहराई के लिए धुंधली परत, और सिग्नल जो चलते दिखते हैं।
// Sirf SVG (SMIL + gradient) aur CSS. Reduced-motion par sab sthir.
import "./NeuronHero.css";

const DENDRITES = [
  "M150 104 C134 84 122 66 108 48",
  "M164 92 C162 72 166 54 176 36",
  "M180 102 C200 88 216 78 236 70",
  "M146 130 C124 136 108 152 94 172",
  "M154 142 C142 164 138 182 132 204",
];
const AXON = "M204 130 C226 136 236 150 258 150 C276 150 282 134 302 134 C318 134 324 148 340 152";

function Neuron({ className }: { className: string }) {
  return (
    <g className={className}>
      <g fill="none" strokeLinecap="round">
        {DENDRITES.map((d) => (
          <path key={d} d={d} className="nh-dendrite" />
        ))}
        <path d={AXON} className="nh-axon" />
      </g>
      <g className="nh-beads">
        {[{ x: 250, y: 150 }, { x: 288, y: 134 }].map((b, i) => (
          <rect key={`b${i}`} x={b.x} y={b.y - 8} width="16" height="16" rx="6" />
        ))}
      </g>
      <g className="nh-soma-group">
        <ellipse cx="168" cy="120" rx="44" ry="38" fill="url(#nh-soma-grad)" />
        <circle cx="168" cy="120" r="14" fill="none" stroke="url(#nh-ring-grad)" strokeWidth="4" />
        <circle cx="168" cy="120" r="5" fill="#0d0d0d" />
      </g>
    </g>
  );
}

export function NeuronHero() {
  return (
    <div className="nh-wrap" aria-hidden="true">
      <svg viewBox="0 0 400 240" className="nh-svg" focusable="false">
        <defs>
          <radialGradient id="nh-soma-grad" cx="38%" cy="32%" r="75%">
            <stop offset="0%" stopColor="#f5f5f3" />
            <stop offset="55%" stopColor="#9a9a98" />
            <stop offset="100%" stopColor="#3a3a39" />
          </radialGradient>
          <linearGradient id="nh-ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#d8d8d6" />
            <stop offset="100%" stopColor="#505050" />
          </linearGradient>
          <filter id="nh-blur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.6" />
          </filter>
          <filter id="nh-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Peeche ki dhundhli (door ki) neuron ki parat, gehraai ke liye */}
        <g filter="url(#nh-blur)" opacity="0.35" transform="translate(-22 14) scale(0.82) translate(34 26)">
          <Neuron className="nh-far" />
        </g>

        {/* Saamne ka sharp neuron, dheere se ghoomta hua */}
        <g className="nh-front">
          <Neuron className="nh-neuron" />
        </g>

        {/* Signal: chamakti goliyan soma se axon aur dendrites par chalti hain */}
        <g filter="url(#nh-glow)">
          <circle className="nh-signal" r="4.5">
            <animateMotion dur="3s" repeatCount="indefinite" path={AXON} />
          </circle>
          <circle className="nh-signal" r="4">
            <animateMotion dur="3s" begin="1.5s" repeatCount="indefinite" path={DENDRITES[0]} />
          </circle>
          <circle className="nh-signal nh-signal-soft" r="3.5">
            <animateMotion dur="4s" begin="0.8s" repeatCount="indefinite" path={DENDRITES[3]} />
          </circle>
        </g>
      </svg>
    </div>
  );
}
