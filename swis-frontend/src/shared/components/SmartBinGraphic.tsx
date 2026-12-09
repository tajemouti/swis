import { WasteType } from '@/shared/types/swis';

interface SmartBinGraphicProps {
  fillLevel: number;
  wasteType: WasteType;
  size?: 'sm' | 'md';
}

function getFillPalette(fillLevel: number) {
  if (fillLevel >= 80) {
    return {
      fillTop: '#FB7185',
      fillBottom: '#E11D48',
      led: '#F43F5E',
      badgeBg: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
    };
  }
  if (fillLevel >= 50) {
    return {
      fillTop: '#FBBF24',
      fillBottom: '#D97706',
      led: '#F59E0B',
      badgeBg: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    };
  }
  return {
    fillTop: '#34D399',
    fillBottom: '#059669',
    led: '#10B981',
    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  };
}

function getLidColor(wasteType: WasteType): string {
  switch (wasteType) {
    case 'RECYCLABLE':
      return '#0284C7';
    case 'ORGANIC':
      return '#059669';
    case 'INDUSTRIAL':
      return '#475569';
    default:
      return '#0F766E';
  }
}

export function SmartBinGraphic({ fillLevel, wasteType, size = 'md' }: SmartBinGraphicProps) {
  const clamped = Math.max(0, Math.min(100, fillLevel));
  const palette = getFillPalette(clamped);
  const lidColor = getLidColor(wasteType);

  // Inner chamber coordinates: y=28..76 (height 48)
  const chamberHeight = 46;
  const fillHeight = Math.round((clamped / 100) * chamberHeight);
  const fillY = 29 + (chamberHeight - fillHeight);
  const gradId = `bin-grad-${wasteType}-${clamped}`;
  const clipId = `bin-clip-${wasteType}-${clamped}`;

  const dim = size === 'sm' ? 'w-14 h-16' : 'w-16 h-20';

  return (
    <div className="shrink-0 flex flex-col items-center">
      <svg viewBox="0 0 72 88" className={dim} aria-label={`Smart bin ${clamped}% full`}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.fillTop} />
            <stop offset="100%" stopColor={palette.fillBottom} />
          </linearGradient>
          <clipPath id={clipId}>
            <path d="M16 28 H56 L52 76 C51.8 78 50.2 79 48 79 H24 C21.8 79 20.2 78 20 76 Z" />
          </clipPath>
        </defs>

        {/* Lid Handle & Ultrasonic Sensor */}
        <rect x="27" y="9" width="18" height="5" rx="2.5" fill={lidColor} opacity="0.85" />
        <rect x="10" y="14" width="52" height="10" rx="5" fill={lidColor} />
        <circle cx="36" cy="19" r="2.6" fill={palette.led} />

        {/* Bin Outer Shell */}
        <path
          d="M15 26 H57 L53 77 C52.8 79.5 50.8 81 48 81 H24 C21.2 81 19.2 79.5 19 77 Z"
          className="fill-slate-100 dark:fill-pine-800 stroke-emerald-300 dark:stroke-pine-600"
          strokeWidth="2"
        />

        {/* Animated Fill Level Chamber */}
        <g clipPath={`url(#${clipId})`}>
          <rect
            x="14"
            y={fillY}
            width="44"
            height={fillHeight + 4}
            fill={`url(#${gradId})`}
            className="transition-all duration-700"
          />
          {clamped > 5 && (
            <path
              d={`M14 ${fillY} Q25 ${fillY - 3} 36 ${fillY} T58 ${fillY} V${fillY + 5} H14 Z`}
              fill={palette.fillTop}
              opacity="0.85"
              className="swis-bin-wave"
            />
          )}
        </g>

        {/* Glass Measurement Lines */}
        <g stroke="currentColor" className="text-slate-400/60 dark:text-emerald-200/35" strokeWidth="1">
          <line x1="21" y1="41" x2="27" y2="41" />
          <line x1="22" y1="53" x2="29" y2="53" />
          <line x1="23" y1="65" x2="28" y2="65" />
        </g>

        {/* Wheels */}
        <circle cx="22" cy="83" r="3.5" fill="#0F2922" />
        <circle cx="50" cy="83" r="3.5" fill="#0F2922" />
      </svg>

      <span
        className={`mt-1 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold border ${palette.badgeBg}`}
      >
        {clamped}%
      </span>
    </div>
  );
}
