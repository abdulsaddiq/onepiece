const PORTRAIT_STYLES = {
  luffy: { bg: "#fce7b2", skin: "#f2c49b", hair: "#181615", outfit: "#d63228", hat: "straw", scar: "luffy" },
  zoro: { bg: "#d9f99d", skin: "#f0c29c", hair: "#15803d", outfit: "#166534", scar: "zoro" },
  nami: { bg: "#fed7aa", skin: "#f7cfb0", hair: "#ea580c", outfit: "#0284c7" },
  usopp: { bg: "#fde68a", skin: "#e6b38a", hair: "#1e1b18", outfit: "#854d0e", hat: "goggles" },
  sanji: { bg: "#fef08a", skin: "#f5caa4", hair: "#eab308", outfit: "#1e293b", bangs: true },
  chopper: { bg: "#fbcfe8", skin: "#b47b4e", hair: "#78350f", outfit: "#dc2626", hat: "chopper" },
  robin: { bg: "#e9d5ff", skin: "#f2c8a4", hair: "#1e1b18", outfit: "#6b21a8" },
  franky: { bg: "#bae6fd", skin: "#eab994", hair: "#0284c7", outfit: "#dc2626", glasses: true },
  brook: { bg: "#e2e8f0", skin: "#f8fafc", hair: "#0f172a", outfit: "#1e293b", afro: true },
  jinbe: { bg: "#bfdbfe", skin: "#60a5fa", hair: "#1e1b18", outfit: "#b45309" },
  shanks: { bg: "#fecaca", skin: "#f2c49b", hair: "#b91c1c", outfit: "#1e1b18", scar: "shanks" },
  beckman: { bg: "#e2e8f0", skin: "#f0c29c", hair: "#94a3b8", outfit: "#334155" },
  lucky_roux: { bg: "#bbf7d0", skin: "#f2c49b", hair: "#78350f", outfit: "#15803d", hat: "goggles" },
  yasopp: { bg: "#fde68a", skin: "#e6b38a", hair: "#92400e", outfit: "#4d7c0f" },
  buggy: { bg: "#fbcfe8", skin: "#f5caa4", hair: "#2563eb", outfit: "#dc2626", hat: "pirate", nose: "#dc2626" },
  mihawk: { bg: "#fef08a", skin: "#f5caa4", hair: "#181615", outfit: "#7f1d1d", hat: "pirate" },
  crocodile: { bg: "#fde68a", skin: "#e5b88f", hair: "#181615", outfit: "#334155", scar: "croc" },
  teach: { bg: "#ddd6fe", skin: "#d49b6a", hair: "#181615", outfit: "#1e1b18", hat: "pirate" },
  shiryu: { bg: "#cbd5e1", skin: "#eab994", hair: "#181615", outfit: "#334155", hat: "cap" },
  law: { bg: "#fef3c7", skin: "#f2c49b", hair: "#181615", outfit: "#eab308", hat: "law" },
  bepo: { bg: "#ffedd5", skin: "#ffffff", hair: "#ffffff", outfit: "#ea580c" },
  whitebeard: { bg: "#fee2e2", skin: "#f0c29c", hair: "#f8fafc", outfit: "#1e293b", mustache: true },
  ace: { bg: "#fed7aa", skin: "#f2c49b", hair: "#181615", outfit: "#ea580c", hat: "ace" },
  marco: { bg: "#dbeafe", skin: "#f2c49b", hair: "#eab308", outfit: "#7e22ce" },
  garp: { bg: "#e2e8f0", skin: "#eab994", hair: "#cbd5e1", outfit: "#f8fafc", scar: "garp" },
  sakazuki: { bg: "#fecaca", skin: "#eab994", hair: "#181615", outfit: "#dc2626", hat: "cap" },
  roger: { bg: "#fef08a", skin: "#f0c29c", hair: "#181615", outfit: "#b91c1c", hat: "pirate", mustache: true },
  kaidou: { bg: "#bfdbfe", skin: "#e2a884", hair: "#181615", outfit: "#4c1d95", horns: true },
  katakuri: { bg: "#fbcfe8", skin: "#eab994", hair: "#9d174d", outfit: "#1e293b" },
  sabo: { bg: "#fed7aa", skin: "#f7cfb0", hair: "#eab308", outfit: "#1e3a8a", hat: "pirate", scar: "luffy" },
  dragon: { bg: "#d1fae5", skin: "#e2a884", hair: "#181615", outfit: "#14532d", scar: "croc" },
  yamato: { bg: "#cffafe", skin: "#f7cfb0", hair: "#f8fafc", outfit: "#f8fafc", horns: true },
  koby: { bg: "#fbcfe8", skin: "#f5caa4", hair: "#ec4899", outfit: "#f8fafc", hat: "cap" },
  borsalino: { bg: "#fef9c3", skin: "#eab994", hair: "#181615", outfit: "#ca8a04", glasses: true },
  kuzan: { bg: "#dbeafe", skin: "#e2a884", hair: "#181615", outfit: "#1e293b", glasses: true },
  issho: { bg: "#ede9fe", skin: "#eab994", hair: "#181615", outfit: "#581c87", scar: "zoro" },
  aramaki: { bg: "#dcfce7", skin: "#eab994", hair: "#181615", outfit: "#15803d", glasses: true },
  hancock: { bg: "#fce7f3", skin: "#f7cfb0", hair: "#181615", outfit: "#991b1b" },
  doflamingo: { bg: "#fbcfe8", skin: "#f2c49b", hair: "#eab308", outfit: "#db2777", glasses: true },
  kid: { bg: "#fee2e2", skin: "#f2c49b", hair: "#dc2626", outfit: "#334155", hat: "goggles", scar: "zoro" },
  bonney: { bg: "#fce7f3", skin: "#f7cfb0", hair: "#ec4899", outfit: "#f8fafc", hat: "cap" },
  linlin: { bg: "#fbcfe8", skin: "#f5caa4", hair: "#f472b6", outfit: "#ec4899", hat: "pirate" },
  imu: { bg: "#1e1b18", skin: "#0f172a", hair: "#0f172a", outfit: "#0f172a", hat: "pirate" },
};

const BG_PALETTE = ["#fce7b2", "#dbeafe", "#d1fae5", "#ede9fe", "#fee2e2", "#ffedd5", "#e2e8f0", "#fef3c7"];
const OUTFIT_PALETTE = ["#1e293b", "#991b1b", "#1e3a8a", "#14532d", "#581c87", "#9a3412", "#334155", "#7f1d1d"];
const HAIR_PALETTE = ["#181615", "#78350f", "#eab308", "#991b1b", "#cbd5e1", "#1e3a8a", "#15803d", "#6b21a8"];
const SKIN_PALETTE = ["#f2c49b", "#f7cfb0", "#eab994", "#e5b88f", "#d49b6a"];

function styleForCharacter(id = "luffy") {
  if (PORTRAIT_STYLES[id]) return PORTRAIT_STYLES[id];
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 33 + id.charCodeAt(i)) >>> 0;
  }
  return {
    bg: BG_PALETTE[hash % BG_PALETTE.length],
    skin: SKIN_PALETTE[(hash >> 3) % SKIN_PALETTE.length],
    hair: HAIR_PALETTE[(hash >> 5) % HAIR_PALETTE.length],
    outfit: OUTFIT_PALETTE[(hash >> 7) % OUTFIT_PALETTE.length],
    hat: hash % 9 === 0 ? "pirate" : hash % 11 === 0 ? "cap" : undefined,
    glasses: hash % 13 === 0,
  };
}

export default function CharacterPortrait({ id, size = 64, className = "" }) {
  const s = styleForCharacter(id);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      className={`character-portrait-svg ${className}`}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="76" height="76" rx="12" fill={s.bg} stroke="#7c5416" strokeWidth="2.5" />
      <path d="M16 78 C18 58 62 58 64 78 Z" fill={s.outfit} stroke="#2b1d12" strokeWidth="2" />
      <rect x="34" y="48" width="12" height="12" fill={s.skin} />
      <circle cx="40" cy="39" r="17" fill={s.skin} stroke="#2b1d12" strokeWidth="2" />

      {s.afro ? (
        <circle cx="40" cy="28" r="20" fill={s.hair} />
      ) : (
        <path d="M23 36 C22 20 58 20 57 36 C50 28 30 28 23 36 Z" fill={s.hair} />
      )}

      {s.horns && (
        <>
          <path d="M24 28 Q14 18 18 10" fill="none" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
          <path d="M56 28 Q66 18 62 10" fill="none" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
        </>
      )}

      {s.glasses ? (
        <>
          <rect x="27" y="34" width="10" height="6" rx="2" fill="#0f172a" />
          <rect x="43" y="34" width="10" height="6" rx="2" fill="#0f172a" />
          <line x1="37" y1="37" x2="43" y2="37" stroke="#0f172a" strokeWidth="2" />
        </>
      ) : (
        <>
          <circle cx="33" cy="37" r="2.2" fill="#181615" />
          <circle cx="47" cy="37" r="2.2" fill="#181615" />
        </>
      )}

      {s.nose && <circle cx="40" cy="42" r="4" fill={s.nose} />}
      {s.mustache && (
        <path d="M26 45 Q33 41 40 45 Q47 41 54 45" fill="none" stroke={s.hair} strokeWidth="3.5" strokeLinecap="round" />
      )}
      {s.scar === "luffy" && <path d="M29 42 L35 43" stroke="#991b1b" strokeWidth="1.6" strokeLinecap="round" />}
      {s.scar === "zoro" && <path d="M31 31 L35 44" stroke="#991b1b" strokeWidth="1.6" strokeLinecap="round" />}
      {s.scar === "shanks" && <path d="M29 31 L34 43 M32 30 L37 42" stroke="#991b1b" strokeWidth="1.4" strokeLinecap="round" />}
      {s.scar === "croc" && <path d="M25 41 L55 41" stroke="#991b1b" strokeWidth="1.6" strokeLinecap="round" />}

      <path d="M34 47 Q40 51 46 47" fill="none" stroke="#2b1d12" strokeWidth="1.8" strokeLinecap="round" />

      {s.hat === "straw" && (
        <>
          <ellipse cx="40" cy="23" rx="26" ry="6" fill="#e6be53" stroke="#8b661d" strokeWidth="1.6" />
          <path d="M24 22 Q40 6 56 22 Z" fill="#edd06b" stroke="#8b661d" strokeWidth="1.6" />
          <path d="M25 20 Q40 23 55 20" fill="none" stroke="#c9362b" strokeWidth="3.2" />
        </>
      )}
      {s.hat === "law" && (
        <path d="M22 26 C22 14 58 14 58 26 Z" fill="#f8fafc" stroke="#1e293b" strokeWidth="1.6" />
      )}
      {s.hat === "chopper" && (
        <path d="M23 26 C23 12 57 12 57 26 Z" fill="#f472b6" stroke="#831843" strokeWidth="1.6" />
      )}
      {(s.hat === "pirate" || s.hat === "ace") && (
        <>
          <ellipse cx="40" cy="23" rx="25" ry="5.5" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
          <path d="M25 22 Q40 7 55 22 Z" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
        </>
      )}
      {s.hat === "cap" && (
        <path d="M23 25 C23 15 57 15 57 25 Z" fill="#f8fafc" stroke="#334155" strokeWidth="1.6" />
      )}
    </svg>
  );
}
