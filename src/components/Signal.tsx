import { memo } from "react";

export default memo(function Signal() {
  return (
    <svg aria-hidden="true" className="signal" viewBox="0 0 1440 900" preserveAspectRatio="none" fill="none">
      <defs>
        <linearGradient id="spectrum">
          <stop stopColor="#00eaf9" />
          <stop offset=".33" stopColor="#408bff" />
          <stop offset=".65" stopColor="#705aff" />
          <stop offset="1" stopColor="#e071ff" />
        </linearGradient>
      </defs>
      <g stroke="url(#spectrum)">
        {Array.from({ length: 66 }, (_, i) => (
          <path key={i} opacity={0.14 + 0.45 * (i / 65) ** 4} strokeWidth=".95"
            d={`M-10 ${330 + i * 4} C240 ${870 - i * 6} 310 ${220 + i * 3} 725 575 S1180 ${130 + i * 8} 1450 ${520 - i * 3}`} />
        ))}
        {Array.from({ length: 32 }, (_, i) => (
          <path key={i} opacity=".13" strokeWidth=".8"
            d={`M-10 ${580 + i * 7} Q320 ${245 + i * 2} 720 550 T1450 ${435 + i * 8}`} />
        ))}
      </g>
    </svg>
  );
});
