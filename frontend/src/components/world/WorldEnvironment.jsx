import { memo } from "react";

/**
 * WorldEnvironment renders the living tropical beach, ocean waves,
 * distant sailing ship, ambient seabirds, swaying palm leaves, and wooden deck foreground.
 * Purely visual & pointer-events-none so it never blocks interaction.
 */
function WorldEnvironment() {
  return (
    <div className="world-environment" aria-hidden="true">
      {/* Warm sunlit tropical sky */}
      <div className="world-sky">
        <div className="world-sun" />
        <div className="world-cloud world-cloud-1" />
        <div className="world-cloud world-cloud-2" />
        <div className="world-cloud world-cloud-3" />
        <div className="world-gull world-gull-1" />
        <div className="world-gull world-gull-2" />
      </div>

      {/* Distant horizon & sailing pirate ship */}
      <div className="world-horizon">
        <div className="distant-island" />
        <div className="distant-ship">
          <svg viewBox="0 0 180 120" className="ship-svg">
            {/* Hull */}
            <path
              d="M22 84 Q90 104 158 84 L144 102 Q90 114 36 102 Z"
              fill="#5c361d"
              stroke="#3b200e"
              strokeWidth="2"
            />
            <path d="M32 86 L148 86" stroke="#8b5a2b" strokeWidth="3" />
            {/* Masts */}
            <line x1="65" y1="84" x2="65" y2="26" stroke="#4a2a14" strokeWidth="3" />
            <line x1="108" y1="84" x2="108" y2="16" stroke="#4a2a14" strokeWidth="3.5" />
            {/* Main Sails */}
            <path
              d="M68 32 Q88 46 68 72 L46 68 Q56 48 48 34 Z"
              fill="#f5ebd6"
              stroke="#d4c098"
              strokeWidth="1.5"
            />
            <path
              d="M111 22 Q138 42 111 76 L82 72 Q96 46 84 24 Z"
              fill="#faf3e3"
              stroke="#d4c098"
              strokeWidth="1.5"
            />
            {/* Fluttering Pirate Flag */}
            <g className="ship-flag">
              <path d="M108 16 L132 20 L126 26 L133 31 L108 32 Z" fill="#1e1b18" />
              <circle cx="117" cy="24" r="3" fill="#f5ebd6" />
            </g>
          </svg>
        </div>
      </div>

      {/* Layered ocean waves & subtle sunlit glint */}
      <div className="world-ocean">
        <div className="ocean-glint" />
        <div className="ocean-wave ocean-wave-back" />
        <div className="ocean-wave ocean-wave-mid" />
        <div className="ocean-wave ocean-wave-front" />
        <div className="ocean-foam" />
      </div>

      {/* Tropical sandy beach */}
      <div className="world-beach">
        <div className="beach-shoreline" />
      </div>

      {/* Swaying palm foliage on the right */}
      <div className="world-palm-right">
        <svg viewBox="0 0 220 260" className="palm-svg">
          <path
            d="M190 260 Q165 170 135 90"
            fill="none"
            stroke="#6e4726"
            strokeWidth="14"
            strokeLinecap="round"
          />
          <g className="palm-fronds">
            <path d="M135 90 Q80 55 30 85 Q80 82 135 90 Z" fill="#2d6a3e" />
            <path d="M135 90 Q70 95 25 135 Q85 115 135 90 Z" fill="#3a7d44" />
            <path d="M135 90 Q120 30 75 15 Q115 48 135 90 Z" fill="#3d8b4d" />
            <path d="M135 90 Q175 40 215 65 Q175 68 135 90 Z" fill="#2d6a3e" />
            <path d="M135 90 Q185 85 215 125 Q175 108 135 90 Z" fill="#3a7d44" />
          </g>
        </svg>
      </div>

      {/* Weathered wooden deck / pier foreground */}
      <div className="world-deck">
        <div className="deck-planks" />
        <div className="deck-rope-rail" />
      </div>
    </div>
  );
}

export default memo(WorldEnvironment);
