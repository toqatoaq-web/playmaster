import type {ConsoleType} from '../types/lounge';

export function BrandLogoMark({size = 38}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 drop-shadow-sm"
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="14" fill="#FFFFFF" />
      <rect x="2" y="2" width="60" height="60" rx="12" stroke="#F5B82E" strokeOpacity="0.35" strokeWidth="1.5" />
      <path
        d="M19 14h15c8.5 0 14.5 5 14.5 12.5S42.5 39 34 39h-7.5v11.5c0 1.4-1.1 2.5-2.5 2.5h-5c-1.4 0-2.5-1.1-2.5-2.5V16.5C16.5 15.1 17.6 14 19 14z"
        fill="#0B0C10"
      />
      <path d="M26.5 21v11h6.8c4.2 0 7-2.2 7-5.5s-2.8-5.5-7-5.5h-6.8z" fill="#F5B82E" />
      <rect x="35" y="40.5" width="16" height="10" rx="4.5" fill="#F5B82E" />
      <circle cx="39.5" cy="45.5" r="1.4" fill="#0B0C10" />
      <circle cx="46.5" cy="44" r="0.9" fill="#0B0C10" />
      <circle cx="48" cy="45.5" r="0.9" fill="#0B0C10" />
      <circle cx="46.5" cy="47" r="0.9" fill="#0B0C10" />
      <circle cx="45" cy="45.5" r="0.9" fill="#0B0C10" />
    </svg>
  );
}

export function ConsoleIllustration({
  type,
  active,
  expired,
}: {
  type: ConsoleType;
  active?: boolean;
  expired?: boolean;
}) {
  if (type === 'BILLIARD') {
    return (
      <svg viewBox="0 0 120 68" className="w-24 h-14 shrink-0" fill="none" aria-hidden="true">
        {/* Table frame */}
        <rect x="8" y="8" width="104" height="52" rx="8" fill="#3B2516" stroke="#5C3A21" strokeWidth="2.5" />
        {/* Green felt */}
        <rect x="14" y="14" width="92" height="40" rx="4" fill={expired ? '#4C1D24' : '#0F6A43'} />
        {/* Corner pockets */}
        <circle cx="16" cy="16" r="3.2" fill="#0B0C10" />
        <circle cx="104" cy="16" r="3.2" fill="#0B0C10" />
        <circle cx="16" cy="52" r="3.2" fill="#0B0C10" />
        <circle cx="104" cy="52" r="3.2" fill="#0B0C10" />
        <circle cx="60" cy="15" r="2.8" fill="#0B0C10" />
        <circle cx="60" cy="53" r="2.8" fill="#0B0C10" />
        {/* Balls */}
        <circle cx="38" cy="34" r="3.2" fill="#FFFFFF" />
        <circle cx="76" cy="34" r="3.2" fill="#F5B82E" />
        <circle cx="82" cy="30" r="3.2" fill="#EF4444" />
        <circle cx="82" cy="38" r="3.2" fill="#3B82F6" />
        <circle cx="88" cy="34" r="3.2" fill="#111827" />
        {/* Cue */}
        <line x1="20" y1="44" x2="48" y2="26" stroke="#E5C07B" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (type === 'PS5' || type === 'PS5_VIP') {
    const ledColor = expired ? '#EF4444' : active ? '#38BDF8' : type === 'PS5_VIP' ? '#F5B82E' : '#60A5FA';
    return (
      <svg viewBox="0 0 120 68" className="w-24 h-14 shrink-0" fill="none" aria-hidden="true">
        {/* PS5 Slim Tower */}
        <path d="M22 10c4-2 10-2 13 0v46H19V13c0-1.5 1.2-2.5 3-3z" fill="#E2E8F0" />
        <path d="M25 11h7v44h-7V11z" fill="#111827" />
        <path d="M24 13v34" stroke={ledColor} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M33 13v34" stroke={ledColor} strokeWidth="1.6" strokeLinecap="round" />
        <rect x="16" y="55" width="25" height="3.5" rx="1.5" fill="#334155" />

        {/* DualSense Controller */}
        <path
          d="M54 34c1-5 5-8 10-8h18c5 0 9 3 10 8l3 14c1 4-2 7-5.5 7-2.5 0-4.5-1.5-6-4l-2.5-4H65l-2.5 4c-1.5 2.5-3.5 4-6 4-3.5 0-6.5-3-5.5-7l3-14z"
          fill="#F1F5F9"
          stroke="#CBD5E1"
          strokeWidth="1.2"
        />
        {/* Touchpad */}
        <rect x="65" y="27" width="16" height="9" rx="2.5" fill="#0F172A" />
        <path d="M65 28.5l1.5 6.5M81 28.5l-1.5 6.5" stroke={ledColor} strokeWidth="1.3" strokeLinecap="round" />
        {/* Analog sticks & buttons */}
        <circle cx="65" cy="40" r="3" fill="#1E293B" />
        <circle cx="81" cy="40" r="3" fill="#1E293B" />
        <path d="M58 34h4M60 32v4" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="86" cy="32" r="1.2" fill="#22C55E" />
        <circle cx="89" cy="34.5" r="1.2" fill="#EF4444" />
        <circle cx="86" cy="37" r="1.2" fill="#3B82F6" />
        <circle cx="83" cy="34.5" r="1.2" fill="#EC4899" />
      </svg>
    );
  }

  // PS4 + DualShock 4
  const ps4Led = expired ? '#EF4444' : active ? '#38BDF8' : '#3B82F6';
  return (
    <svg viewBox="0 0 120 68" className="w-24 h-14 shrink-0" fill="none" aria-hidden="true">
      {/* PS4 Slanted Console */}
      <polygon points="14,22 46,22 42,54 10,54" fill="#1E293B" stroke="#334155" strokeWidth="1.2" />
      <line x1="13" y1="37" x2="43" y2="37" stroke={ps4Led} strokeWidth="2" />
      <polygon points="18,26 42,26 40,34 16,34" fill="#0F172A" />

      {/* DualShock 4 Controller */}
      <path
        d="M55 35c1-5 5-8 10-8h18c5 0 9 3 10 8l3 13c1 4-2 7-5.5 7-2.5 0-4.5-1.5-6-4l-2.5-4H66l-2.5 4c-1.5 2.5-3.5 4-6 4-3.5 0-6.5-3-5.5-7l3-13z"
        fill="#1F2937"
        stroke="#475569"
        strokeWidth="1.2"
      />
      <rect x="66" y="28" width="16" height="8" rx="2" fill="#0F172A" />
      <line x1="68" y1="28" x2="80" y2="28" stroke={ps4Led} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="66" cy="40" r="3" fill="#0B0C10" />
      <circle cx="82" cy="40" r="3" fill="#0B0C10" />
      <path d="M59 34h4M61 32v4" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="87" cy="32" r="1.2" fill="#22C55E" />
      <circle cx="90" cy="34.5" r="1.2" fill="#EF4444" />
      <circle cx="87" cy="37" r="1.2" fill="#3B82F6" />
      <circle cx="84" cy="34.5" r="1.2" fill="#EC4899" />
    </svg>
  );
}

export function ControllerLeds({count}: {count: number}) {
  const colors = [
    {label: 'P1', hex: '#3B82F6'},
    {label: 'P2', hex: '#EF4444'},
    {label: 'P3', hex: '#22C55E'},
    {label: 'P4', hex: '#EC4899'},
  ];
  return (
    <div className="flex items-center gap-1.5" aria-label={`عدد الدراعات ${count}`}>
      {colors.map((c, idx) => {
        const on = idx < count;
        return (
          <span
            key={c.label}
            className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold transition-all"
            style={{
              backgroundColor: on ? c.hex : 'rgba(148,163,184,0.16)',
              color: on ? '#FFFFFF' : '#64748B',
              boxShadow: on ? `0 0 10px ${c.hex}88` : 'none',
            }}
          >
            {idx + 1}
          </span>
        );
      })}
    </div>
  );
}
