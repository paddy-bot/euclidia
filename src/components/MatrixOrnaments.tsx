const ornamentAngles = Array.from({ length: 12 }, (_, index) => index * 30 + 15);
const borderRadius = 216;
const placeOnBorder = (angle: number) => `rotate(${angle}) translate(0 -21)`;
const runicPaths = [
  "M0 -192V-180 M0 -192L6 -186L0 -184",
  "M-5 -192L5 -180 M5 -192L-5 -180",
  "M-5 -180V-192L5 -184V-192",
  "M0 -192L-6 -186L0 -180L6 -186Z",
];

export default function MatrixOrnaments() {
  return (
    <g pointerEvents="none" aria-hidden="true" fill="none" stroke="var(--matrix-accent)"
      strokeWidth="1.1" className="matrix-ornaments" transform="translate(220 220)">
      <g className="ornament Compass">
        <circle r="202" />
        {Array.from({ length: 72 }, (_, index) =>
          <path key={index} transform={`rotate(${index * 5})`} d={`M0 -201V${index % 6 === 0 ? -195 : -198}`} />)}
        {[0, 90, 180, 270].map(angle =>
          <path key={angle} transform={`rotate(${angle})`} d="M0 -215L-7 -203L0 -195L7 -203Z" fill="var(--matrix-accent)" />)}
      </g>
      <g className="ornament Arcane">
        <circle r={borderRadius} strokeDasharray="2 5" />
        {ornamentAngles.map(angle =>
          <path key={angle} transform={placeOnBorder(angle)} d="M0 -193L12 -186L0 -179L-12 -186Z M0 -190L6 -186L0 -182L-6 -186Z" />)}
      </g>
      <g className="ornament Astral">
        <circle r={borderRadius} />
        {ornamentAngles.map(angle => <g key={angle} transform={placeOnBorder(angle)}>
          <path d="M0 -193Q3 -187 10 -186Q3 -185 0 -179Q-3 -185 -10 -186Q-3 -187 0 -193Z" />
          <circle cy="-186" r="1.5" />
        </g>)}
      </g>
      <g className="ornament Runic">
        <circle r={borderRadius} />
        {Array.from({ length: 24 }, (_, index) =>
          <path key={index} transform={placeOnBorder(index * 15 + 7.5)} d={runicPaths[index % runicPaths.length]} />)}
      </g>
      <g className="ornament Eclipse">
        <circle r={borderRadius} />
        {ornamentAngles.map(angle => <g key={angle} transform={placeOnBorder(angle)}>
          <path d="M-25 -186Q0 -205 25 -186Q0 -173 -25 -186Z" />
          <circle cy="-186" r="4" />
        </g>)}
      </g>
    </g>
  );
}
