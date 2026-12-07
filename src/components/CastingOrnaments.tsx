export default function CastingOrnaments({ family = "radial" }: {
  family?: "radial" | "rectilinear";
}) {
  const radius = 174;
  const gold = "var(--matrix-gold)";
  return <g transform="translate(220 220)" stroke={gold} fill="none" pointerEvents="none" aria-hidden="true">
    {Array.from({ length: 12 }, (_, index) => <g key={index} transform={`rotate(${index * 30})`}>
      <g transform={`rotate(15) translate(0 ${-radius})`}>
        {family === "radial" ? <>
          <circle r="5" />
          <circle r="3" strokeWidth=".8" />
          <circle r="1.7" fill={gold} />
          <path d="M-13 0H-19M13 0H19M-15 -4L-19 0L-15 4M15 -4L19 0L15 4" strokeWidth=".9" />
        </> : <>
          <rect x="-5" y="-5" width="10" height="10" />
          <rect x="-2.5" y="-2.5" width="5" height="5" />
          <rect x="-1.4" y="-1.4" width="2.8" height="2.8" fill={gold} />
          <path d="M-12 -5H-17V5H-12M12 -5H17V5H12" strokeWidth=".9" />
        </>}
      </g>
      {[5, 9, 21, 25].map(angle => <circle key={angle}
        cx={radius * Math.sin(angle * Math.PI / 180)} cy={-radius * Math.cos(angle * Math.PI / 180)}
        r="1.1" fill={gold} stroke="none" />)}
    </g>)}
  </g>;
}
