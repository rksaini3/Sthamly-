// Sthamly login par neuron ki live simulation. Koi image nahi: SVG se banaya gaya hai.
// Dendrites se signal soma tak aate hain, axon se terminals tak jaate hain. Reduced-motion par sthir.
import "./NeuronSim.css";

export function NeuronSim() {
  return (
    <div className="ns-wrap" aria-hidden="true">
      <svg className="ns-svg" viewBox="0 0 400 200" role="presentation" focusable="false">
        {/* Dendrites (input branches) */}
        <g className="ns-branch" fill="none" strokeLinecap="round">
          <path d="M160 92 C 140 70, 120 60, 98 48" />
          <path d="M98 48 C 88 40, 78 42, 70 36" />
          <path d="M98 48 C 96 34, 102 26, 110 20" />
          <path d="M166 74 C 168 56, 184 40, 196 34" />
          <path d="M196 34 C 204 28, 216 30, 222 22" />
          <path d="M150 112 C 136 130, 124 146, 110 160" />
          <path d="M110 160 C 104 168, 94 170, 86 176" />
          <path d="M110 160 C 116 172, 112 182, 118 190" />
          <path d="M160 120 C 150 142, 158 160, 152 176" />
        </g>

        {/* Axon with myelin segments */}
        <path className="ns-axon" d="M204 100 C 236 96, 244 106, 270 100 S 306 96, 326 100" fill="none" strokeWidth="6" strokeLinecap="round" />

        {/* Axon terminals */}
        <g className="ns-branch" fill="none" strokeLinecap="round">
          <path d="M326 100 C 340 88, 350 78, 362 72" />
          <path d="M326 100 C 344 104, 352 114, 366 122" />
          <path d="M326 100 C 334 116, 336 130, 344 142" />
        </g>
        <g className="ns-terminal">
          <circle cx="362" cy="72" r="4" />
          <circle cx="366" cy="122" r="4" />
          <circle cx="344" cy="142" r="4" />
        </g>

        {/* Soma (cell body) with nucleus */}
        <circle className="ns-soma" cx="170" cy="100" r="34" />
        <circle className="ns-nucleus" cx="170" cy="100" r="11" />

        {/* Signal pulses: input inward, output along axon */}
        <path className="ns-pulse ns-pulse-in" d="M70 36 C 88 40, 96 34, 98 48 C 120 60, 140 70, 160 92" fill="none" strokeLinecap="round" />
        <path className="ns-pulse ns-pulse-out" d="M204 100 C 236 96, 244 106, 270 100 S 306 96, 326 100 C 344 104, 352 114, 366 122" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
}
