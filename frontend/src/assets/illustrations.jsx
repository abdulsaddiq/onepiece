export function CompassRose({ size = 44, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="1.4" opacity="0.55" />
      <circle cx="32" cy="32" r="22" stroke="currentColor" strokeWidth="0.9" strokeDasharray="3 3" opacity="0.4" />
      <polygon points="32,6 37,27 32,32 27,27" fill="currentColor" opacity="0.95" />
      <polygon points="32,58 37,37 32,32 27,37" fill="currentColor" opacity="0.4" />
      <polygon points="6,32 27,27 32,32 27,37" fill="currentColor" opacity="0.4" />
      <polygon points="58,32 37,27 32,32 37,37" fill="currentColor" opacity="0.7" />
      <circle cx="32" cy="32" r="3.5" fill="currentColor" />
    </svg>
  );
}

export function PirateShipSilhouette({ className = "" }) {
  return (
    <svg viewBox="0 0 320 180" fill="none" className={className} aria-hidden="true">
      <path d="M55 130 Q160 148 265 130 L248 156 Q160 166 72 156 Z" fill="currentColor" opacity="0.88" />
      <rect x="155" y="28" width="5" height="104" fill="currentColor" opacity="0.9" />
      <rect x="104" y="52" width="4" height="80" fill="currentColor" opacity="0.82" />
      <rect x="208" y="58" width="4" height="74" fill="currentColor" opacity="0.82" />
      <path d="M160 36 Q208 62 196 112 Q162 104 160 108 Z" fill="currentColor" opacity="0.75" />
      <path d="M108 58 Q144 74 138 114 Q110 108 108 112 Z" fill="currentColor" opacity="0.65" />
      <path d="M212 64 Q244 78 238 112 Q214 108 212 110 Z" fill="currentColor" opacity="0.62" />
      <path d="M160 22 L182 26 L160 31 Z" fill="currentColor" opacity="0.95" />
      <path d="M55 130 L28 114 L64 126 Z" fill="currentColor" opacity="0.82" />
    </svg>
  );
}

export function DevilFruitIllustration({ id, size = 84 }) {
  if (id === "mera") {
    return (
      <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="meraGrad" cx="42%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#ffcf7d" />
            <stop offset="55%" stopColor="#f06837" />
            <stop offset="100%" stopColor="#942316" />
          </radialGradient>
        </defs>
        <path d="M48 16 C42 10 46 4 54 6 C50 11 52 15 48 22" stroke="#6c4d2d" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M48 20 C66 20 77 36 74 56 C71 74 59 84 48 84 C37 84 25 74 22 56 C19 36 30 20 48 20 Z" fill="url(#meraGrad)" />
        <path d="M35 44 C40 34 52 35 53 45 C54 53 43 56 41 49" stroke="#ffe7b3" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
        <path d="M58 58 C64 52 67 62 59 68 C52 73 46 66 51 61" stroke="#ffe7b3" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
        <path d="M31 62 C36 68 42 73 48 74" stroke="#6d140c" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      </svg>
    );
  }
  if (id === "ope") {
    return (
      <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="opeGrad" cx="45%" cy="38%" r="62%">
            <stop offset="0%" stopColor="#c9c2ff" />
            <stop offset="55%" stopColor="#856de3" />
            <stop offset="100%" stopColor="#35256b" />
          </radialGradient>
        </defs>
        <circle cx="48" cy="52" r="36" stroke="#9b8be8" strokeWidth="1" strokeDasharray="4 4" opacity="0.55" />
        <path d="M48 15 C45 9 50 4 57 7" stroke="#5b4a8c" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M48 79 C30 67 21 54 21 40 C21 29 30 22 39 22 C44 22 47 25 48 28 C49 25 52 22 57 22 C66 22 75 29 75 40 C75 54 66 67 48 79 Z" fill="url(#opeGrad)" />
        <path d="M33 41 C37 33 45 35 44 43 C43 49 35 49 36 44" stroke="#ebe7ff" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
        <path d="M56 46 C62 40 66 49 59 54 C54 57 50 52 54 48" stroke="#ebe7ff" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="gomuGrad" cx="40%" cy="35%" r="62%">
          <stop offset="0%" stopColor="#a7f0e2" />
          <stop offset="55%" stopColor="#46a596" />
          <stop offset="100%" stopColor="#1b4d49" />
        </radialGradient>
      </defs>
      <path d="M48 18 C43 10 51 4 58 9 C54 13 51 15 48 22" stroke="#6c5233" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="48" cy="52" r="29" fill="url(#gomuGrad)" />
      <path d="M32 45 C36 34 49 34 50 45 C51 53 40 56 38 49" stroke="#e2fff9" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" />
      <path d="M56 56 C63 50 67 60 59 66 C52 70 47 64 52 59" stroke="#e2fff9" strokeWidth="2" strokeLinecap="round" opacity="0.82" />
      <path d="M32 62 C36 69 44 73 51 73" stroke="#133835" strokeWidth="2" strokeLinecap="round" opacity="0.45" />
    </svg>
  );
}

export function HakiIllustration({ id, size = 78 }) {
  if (id === "armament" || id === "advanced_armament") {
    const isAdv = id === "advanced_armament";
    return (
      <svg width={size} height={size} viewBox="0 0 88 88" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`armGrad-${id}`} x1="16" y1="12" x2="72" y2="76" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isAdv ? "#e69a55" : "#586173"} />
            <stop offset="50%" stopColor={isAdv ? "#782b1e" : "#262b36"} />
            <stop offset="100%" stopColor="#11141a" />
          </linearGradient>
        </defs>
        {isAdv && <circle cx="44" cy="44" r="37" stroke="#f5b873" strokeWidth="1.4" strokeDasharray="6 3" opacity="0.7" />}
        <path d="M44 10 L70 22 V45 C70 61 58 72 44 78 C30 72 18 61 18 45 V22 L44 10 Z" fill={`url(#armGrad-${id})`} stroke={isAdv ? "#ffd19c" : "#9da8ba"} strokeWidth="2" />
        <path d="M44 20 L60 28 V44 C60 54 52 62 44 66 C36 62 28 54 28 44 V28 L44 20 Z" stroke={isAdv ? "#ffdfb8" : "#cfd8e6"} strokeWidth="1.4" opacity="0.65" />
        <path d="M34 42 L42 50 L56 34" stroke={isAdv ? "#fff1d9" : "#e4ebf5"} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === "conquerors" || id === "advanced_conquerors") {
    const isAdv = id === "advanced_conquerors";
    return (
      <svg width={size} height={size} viewBox="0 0 88 88" fill="none" aria-hidden="true">
        <circle cx="44" cy="44" r="35" stroke={isAdv ? "#ff4e6a" : "#d94f62"} strokeWidth="1.6" strokeDasharray="7 4" opacity="0.7" />
        <circle cx="44" cy="44" r="24" fill="rgba(180,26,52,0.22)" stroke="#ff7a8f" strokeWidth="1.8" />
        <path d="M44 11 L49 34 L72 26 L53 44 L73 61 L48 53 L44 77 L40 53 L15 61 L35 44 L16 26 L39 34 Z" fill={isAdv ? "#ff4d6d" : "#c73851"} stroke="#ffe2e7" strokeWidth="1.2" />
        {isAdv && (
          <>
            <path d="M18 18 L31 32 M70 18 L57 32 M18 70 L31 56 M70 70 L57 56" stroke="#1b0d14" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M18 18 L31 32 M70 18 L57 32 M18 70 L31 56 M70 70 L57 56" stroke="#ff8fa3" strokeWidth="1.4" strokeLinecap="round" />
          </>
        )}
      </svg>
    );
  }
  if (id === "rokushiki" || id === "fishman_karate") {
    const isKarate = id === "fishman_karate";
    return (
      <svg width={size} height={size} viewBox="0 0 88 88" fill="none" aria-hidden="true">
        <circle cx="44" cy="44" r="33" fill={isKarate ? "rgba(32,128,176,0.2)" : "rgba(186,138,62,0.2)"} stroke={isKarate ? "#56c7e8" : "#dfb15e"} strokeWidth="1.8" />
        {isKarate ? (
          <>
            <path d="M22 52 C30 38 42 38 49 48 C55 56 64 52 68 42" stroke="#7fe3ff" strokeWidth="3" strokeLinecap="round" />
            <path d="M26 62 C34 50 44 50 51 58 C57 65 65 61 69 52" stroke="#b5f1ff" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
            <circle cx="44" cy="30" r="6" fill="#7fe3ff" />
          </>
        ) : (
          <>
            <polygon points="44,14 68,28 68,58 44,74 20,58 20,28" stroke="#f0c778" strokeWidth="2" fill="rgba(240,199,120,0.14)" />
            <circle cx="44" cy="44" r="8" fill="#f7dca1" />
          </>
        )}
      </svg>
    );
  }
  const isFuture = id === "advanced_observation";
  return (
    <svg width={size} height={size} viewBox="0 0 88 88" fill="none" aria-hidden="true">
      <circle cx="44" cy="44" r="33" stroke={isFuture ? "#8f7cff" : "#64aeca"} strokeWidth="1.3" strokeDasharray="5 4" opacity="0.58" />
      <circle cx="44" cy="44" r="23" stroke={isFuture ? "#b19eff" : "#7ecae6"} strokeWidth="1.5" opacity="0.78" />
      <circle cx="44" cy="44" r="12" fill={isFuture ? "rgba(155,128,255,0.24)" : "rgba(100,174,202,0.18)"} stroke={isFuture ? "#ded4ff" : "#a8e2f7"} strokeWidth="1.8" />
      <circle cx="44" cy="44" r={isFuture ? "5.5" : "4.5"} fill={isFuture ? "#f2ecff" : "#d9f4ff"} />
    </svg>
  );
}
