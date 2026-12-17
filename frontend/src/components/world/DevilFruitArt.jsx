const FRUIT_PALETTES = {
  gomu: { body: "#9b5de5", shade: "#6a28b8", swirl: "#f3e8ff", stem: "#74c69d", shape: "sphere" },
  ope: { body: "#e63946", shade: "#9e1b26", swirl: "#ffd6db", stem: "#52b788", shape: "heart" },
  mera: { body: "#f77f00", shade: "#c94c00", swirl: "#fff0b3", stem: "#d62828", shape: "flame" },
  gura: { body: "#64748b", shade: "#334155", swirl: "#e2e8f0", stem: "#475569", shape: "sphere" },
  mochi: { body: "#f5c2d7", shade: "#c77d9e", swirl: "#fff5f9", stem: "#74c69d", shape: "sphere" },
  hana: { body: "#d946ef", shade: "#9333ea", swirl: "#fae8ff", stem: "#4ade80", shape: "petal" },
  ito: { body: "#e2e8f0", shade: "#94a3b8", swirl: "#475569", stem: "#64748b", shape: "pear" },
  nikyu: { body: "#fb7185", shade: "#be123c", swirl: "#ffe4e6", stem: "#52b788", shape: "sphere" },
  bari: { body: "#4ade80", shade: "#15803d", swirl: "#dcfce7", stem: "#166534", shape: "crystal" },
  sube: { body: "#f472b6", shade: "#be185d", swirl: "#fce7f3", stem: "#52b788", shape: "heart" },
  doru: { body: "#fef3c7", shade: "#d97706", swirl: "#fffbeb", stem: "#b45309", shape: "pear" },
  bisu: { body: "#d99b52", shade: "#8c561a", swirl: "#fef3c7", stem: "#78350f", shape: "sphere" },
  soru: { body: "#fb923c", shade: "#c2410c", swirl: "#ffedd5", stem: "#7c2d12", shape: "flame" },
  jiki: { body: "#94a3b8", shade: "#475569", swirl: "#f8fafc", stem: "#dc2626", shape: "crystal" },
  zushi: { body: "#818cf8", shade: "#4338ca", swirl: "#e0e7ff", stem: "#312e81", shape: "sphere" },
  hobi: { body: "#f43f5e", shade: "#9f1239", swirl: "#ffe4e6", stem: "#4ade80", shape: "pear" },
  fuwa: { body: "#38bdf8", shade: "#0369a1", swirl: "#e0f2fe", stem: "#74c69d", shape: "sphere" },
  tori_phoenix: { body: "#3b82f6", shade: "#1d4ed8", swirl: "#fef08a", stem: "#f59e0b", shape: "flame" },
  uo_seiryu: { body: "#0ea5e9", shade: "#0369a1", swirl: "#bae6fd", stem: "#0f766e", shape: "pineapple" },
  artificial_seiryu: { body: "#f472b6", shade: "#db2777", swirl: "#fce7f3", stem: "#be185d", shape: "pineapple" },
  hito_daibutsu: { body: "#facc15", shade: "#ca8a04", swirl: "#fef9c3", stem: "#a16207", shape: "sphere" },
  inu_okuchi: { body: "#93c5fd", shade: "#1d4ed8", swirl: "#eff6ff", stem: "#38bdf8", shape: "crystal" },
  neko_leopard: { body: "#f59e0b", shade: "#92400e", swirl: "#451a03", stem: "#78350f", shape: "pear" },
  zou_mammoth: { body: "#a16207", shade: "#713f12", swirl: "#fef08a", stem: "#451a03", shape: "sphere" },
  ryu_pteranodon: { body: "#ef4444", shade: "#991b1b", swirl: "#fee2e2", stem: "#450a0a", shape: "crystal" },
  ryu_allosaurus: { body: "#84cc16", shade: "#3f6212", swirl: "#ecfccb", stem: "#365314", shape: "pineapple" },
  magu: { body: "#dc2626", shade: "#7f1d1d", swirl: "#fb923c", stem: "#450a0a", shape: "flame" },
  pika: { body: "#fde047", shade: "#eab308", swirl: "#ffffff", stem: "#ca8a04", shape: "crystal" },
  hie: { body: "#67e8f9", shade: "#0e7490", swirl: "#ecfeff", stem: "#155e75", shape: "crystal" },
  suna: { body: "#e7c27d", shade: "#a16207", swirl: "#fef3c7", stem: "#78350f", shape: "pear" },
  goro: { body: "#60a5fa", shade: "#1e40af", swirl: "#fef08a", stem: "#1e3a8a", shape: "flame" },
  gasu: { body: "#c084fc", shade: "#6b21a8", swirl: "#f3e8ff", stem: "#581c87", shape: "sphere" },
  yuki: { body: "#e0f2fe", shade: "#7dd3fc", swirl: "#ffffff", stem: "#38bdf8", shape: "petal" },
  mori: { body: "#22c55e", shade: "#14532d", swirl: "#bbf7d0", stem: "#166534", shape: "petal" },
  numa: { body: "#854d0e", shade: "#422006", swirl: "#d97706", stem: "#3f6212", shape: "pear" },
  yami: { body: "#6d28d9", shade: "#2e1065", swirl: "#ddd6fe", stem: "#15803d", shape: "pineapple" },
  bara: { body: "#a855f7", shade: "#581c87", swirl: "#f3e8ff", stem: "#22c55e", shape: "pineapple" },
  hito: { body: "#f87171", shade: "#991b1b", swirl: "#fef3c7", stem: "#ca8a04", shape: "sphere" },
  awa: { body: "#c4b5fd", shade: "#7c3aed", swirl: "#ffffff", stem: "#4ade80", shape: "sphere" },
  ushi_giraffe: { body: "#fb7185", shade: "#be123c", swirl: "#fde68a", stem: "#92400e", shape: "pear" },
  sara_axolotl: { body: "#ef4444", shade: "#991b1b", swirl: "#ffe4e6", stem: "#15803d", shape: "sphere" },
};

const SHAPES = ["sphere", "heart", "flame", "pear", "crystal", "pineapple"];
const HUES = [
  ["#e11d48", "#881337", "#ffe4e6", "#16a34a"],
  ["#f97316", "#9a3412", "#ffedd5", "#15803d"],
  ["#eab308", "#854d0e", "#fef9c3", "#4d7c0f"],
  ["#10b981", "#065f46", "#d1fae5", "#14532d"],
  ["#06b6d4", "#155e75", "#cffafe", "#0f766e"],
  ["#3b82f6", "#1e3a8a", "#dbeafe", "#15803d"],
  ["#8b5cf6", "#4c1d95", "#ede9fe", "#22c55e"],
  ["#ec4899", "#831843", "#fce7f3", "#16a34a"],
  ["#84cc16", "#3f6212", "#ecfccb", "#14532d"],
  ["#f59e0b", "#78350f", "#fef3c7", "#65a30d"],
];

function paletteForId(id = "gomu") {
  if (FRUIT_PALETTES[id]) return FRUIT_PALETTES[id];
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  const [body, shade, swirl, stem] = HUES[hash % HUES.length];
  const isSmile = id.startsWith("smile_");
  return {
    body,
    shade,
    swirl,
    stem,
    shape: isSmile ? "sphere" : SHAPES[(hash >> 3) % SHAPES.length],
    isSmile,
  };
}

export default function DevilFruitArt({ id, size = 72, bitten = false, className = "" }) {
  const p = paletteForId(id);
  const safeId = String(id || "gomu").replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `df-grad-${safeId}-${size}`;
  const maskId = `df-bite-mask-${safeId}-${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      className={`devil-fruit-art ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor={p.body} />
          <stop offset="100%" stopColor={p.shade} />
        </radialGradient>
        {bitten && (
          <mask id={maskId}>
            <rect x="0" y="0" width="80" height="80" fill="white" />
            <circle cx="57" cy="30" r="6.5" fill="black" />
            <circle cx="62" cy="37" r="6.8" fill="black" />
            <circle cx="59" cy="45" r="6" fill="black" />
          </mask>
        )}
      </defs>

      <g mask={bitten ? `url(#${maskId})` : undefined}>
        <path
          d="M40 21 C40 12, 48 8, 52 13 C55 17, 49 20, 46 16"
          fill="none"
          stroke={p.stem}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M40 21 Q33 15 28 18 Q32 23 40 22 Z" fill={p.stem} />

        {p.shape === "heart" ? (
          <path
            d="M40 68 C22 56 14 44 14 33 C14 24 21 19 29 19 C35 19 38 23 40 26 C42 23 45 19 51 19 C59 19 66 24 66 33 C66 44 58 56 40 68 Z"
            fill={`url(#${gradId})`}
            stroke="#2b1d12"
            strokeWidth="2.2"
          />
        ) : p.shape === "flame" ? (
          <path
            d="M40 18 C50 24 64 32 62 49 C60 62 50 69 40 69 C30 69 20 62 18 49 C16 32 30 24 40 18 Z"
            fill={`url(#${gradId})`}
            stroke="#2b1d12"
            strokeWidth="2.2"
          />
        ) : p.shape === "pear" ? (
          <path
            d="M40 20 C49 20 53 31 59 42 C64 52 57 68 40 68 C23 68 16 52 21 42 C27 31 31 20 40 20 Z"
            fill={`url(#${gradId})`}
            stroke="#2b1d12"
            strokeWidth="2.2"
          />
        ) : p.shape === "crystal" ? (
          <polygon
            points="40,18 61,32 56,62 40,70 24,62 19,32"
            fill={`url(#${gradId})`}
            stroke="#2b1d12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        ) : p.shape === "pineapple" ? (
          <ellipse
            cx="40"
            cy="46"
            rx="21"
            ry="23"
            fill={`url(#${gradId})`}
            stroke="#2b1d12"
            strokeWidth="2.2"
          />
        ) : (
          <circle
            cx="40"
            cy="45"
            r="23"
            fill={`url(#${gradId})`}
            stroke="#2b1d12"
            strokeWidth="2.2"
          />
        )}

        {p.isSmile ? (
          <>
            <circle cx="33" cy="39" r="3.4" fill="none" stroke={p.swirl} strokeWidth="2.2" />
            <circle cx="47" cy="39" r="3.4" fill="none" stroke={p.swirl} strokeWidth="2.2" />
            <circle cx="33" cy="54" r="3.4" fill="none" stroke={p.swirl} strokeWidth="2.2" />
            <circle cx="47" cy="54" r="3.4" fill="none" stroke={p.swirl} strokeWidth="2.2" />
          </>
        ) : (
          <>
            <path
              d="M27 42 C27 35 36 34 37 40 C38 45 31 47 30 43"
              fill="none"
              stroke={p.swirl}
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.9"
            />
            <path
              d="M45 37 C49 32 56 36 53 42 C50 47 44 44 47 40"
              fill="none"
              stroke={p.swirl}
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.9"
            />
            <path
              d="M34 55 C38 50 46 53 44 59 C42 63 36 61 38 57"
              fill="none"
              stroke={p.swirl}
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.85"
            />
          </>
        )}
      </g>

      {bitten && (
        <path
          d="M52 25 C50 30 52 34 55 37 C52 40 52 45 55 49"
          fill="none"
          stroke="#fff3d6"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
