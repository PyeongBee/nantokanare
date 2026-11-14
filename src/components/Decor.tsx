/** 장식용 SVG (꽃, 나비, 덤불). 모두 aria-hidden 이며 클릭을 가로채지 않는다. */

const INK = "#5a3b2e";

export function Flower({
  className,
  petal = "#f9b9c9",
  center = "#fff3b0",
}: {
  className?: string;
  petal?: string;
  center?: string;
}) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <g fill={petal} stroke={INK} strokeWidth="2" strokeLinejoin="round">
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx="20" cy="9.5" rx="6" ry="8" transform={`rotate(${a} 20 20)`} />
        ))}
      </g>
      <circle cx="20" cy="20" r="5" fill={center} stroke={INK} strokeWidth="2" />
    </svg>
  );
}

export function Butterfly({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 50" className={className} aria-hidden>
      <g fill="#fde68a" stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
        <path d="M30 24C22 6 4 4 5 17c1 10 12 12 25 7z" />
        <path d="M30 26C22 44 10 46 11 36c1-7 9-10 19-10z" />
        <path d="M30 24C38 6 56 4 55 17c-1 10-12 12-25 7z" />
        <path d="M30 26C38 44 50 46 49 36c-1-7-9-10-19-10z" />
      </g>
      <path d="M30 14v26" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** 외곽선이 하나로 이어진 덤불 (원 여러 개를 겹쳐 실루엣 외곽선만 남김) */
export function Bush({ className }: { className?: string }) {
  const circles = [
    { cx: 45, cy: 85, r: 38 },
    { cx: 105, cy: 68, r: 50 },
    { cx: 170, cy: 88, r: 36 },
  ];
  return (
    <svg viewBox="0 0 220 120" className={className} aria-hidden>
      <g fill={INK} stroke={INK} strokeWidth="7" strokeLinejoin="round">
        {circles.map((c) => (
          <circle key={c.cx} {...c} />
        ))}
        <rect x="8" y="85" width="204" height="40" />
      </g>
      <g fill="#a9d68a">
        {circles.map((c) => (
          <circle key={c.cx} {...c} />
        ))}
        <rect x="8" y="85" width="204" height="40" />
      </g>
      <g transform="translate(60 38) scale(.8)">
        <Flower petal="#f9b9c9" />
      </g>
      <g transform="translate(118 22) scale(.7)">
        <Flower petal="#d9c8f5" />
      </g>
      <g transform="translate(150 62) scale(.6)">
        <Flower petal="#f9b9c9" />
      </g>
    </svg>
  );
}
