import React from 'react';

interface MoonPhaseSvgProps {
  phaseAngle: number; // 0..360 (0 = New, 90 = First Quarter, 180 = Full, 270 = Last Quarter)
  size?: number;
  className?: string;
}

export const MoonPhaseSvg: React.FC<MoonPhaseSvgProps> = ({
  phaseAngle,
  size = 56,
  className = '',
}) => {
  const angle = ((phaseAngle % 360) + 360) % 360;
  const r = 22;
  const cx = 28;
  const cy = 28;

  // Compute terminator ellipse x-radius
  const cosA = Math.cos((angle * Math.PI) / 180);
  const rx = Math.abs(cosA) * r;
  const isWaxing = angle <= 180;

  let litPath = '';
  if (angle < 3 || angle > 357) {
    // New moon: thin crescent rim only
    litPath = '';
  } else if (angle > 177 && angle < 183) {
    // Full moon
    litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`;
  } else if (isWaxing) {
    // Lit on right side
    const sweepTerminator = angle < 90 ? 0 : 1;
    litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${rx} ${r} 0 0 ${sweepTerminator} ${cx} ${cy - r} Z`;
  } else {
    // Waning: lit on left side
    const sweepTerminator = angle < 270 ? 1 : 0;
    litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A ${rx} ${r} 0 0 ${sweepTerminator} ${cx} ${cy - r} Z`;
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#EBD29E" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#0B0E17" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="moonLit" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F6EBD8" />
          <stop offset="65%" stopColor="#D4AF6A" />
          <stop offset="100%" stopColor="#B88F4A" />
        </linearGradient>
      </defs>
      <circle cx={cx} cy={cy} r={27} fill="url(#moonGlow)" />
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="#161C2E"
        stroke="rgba(212, 175, 106, 0.35)"
        strokeWidth="1"
      />
      {litPath && <path d={litPath} fill="url(#moonLit)" />}
    </svg>
  );
};
