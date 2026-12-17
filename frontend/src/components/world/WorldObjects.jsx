import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BookOpen, Compass, Map as MapIcon, UserRound, Volume2, VolumeX, X } from "lucide-react";

function playDeckChestTone(opening, enabled) {
  if (!enabled || typeof window === "undefined") return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(opening ? 523.25 : 329.63, now);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
    window.setTimeout(() => ctx.close().catch(() => {}), 300);
  } catch {
    // ignore browser audio restrictions
  }
}

/**
 * Interactive Physical World Objects on the Thousand Sunny deck.
 * Includes an animated wooden & brass Treasure Chest that opens inline to
 * display the user's actual backend inventory.
 */
export default function WorldObjects({ onNavigate, powers = [], bounty = 0, hidden = false }) {
  const reduced = useReducedMotion();
  const [soundOn, setSoundOn] = useState(false);
  const [chestOpen, setChestOpen] = useState(false);

  useEffect(() => {
    if (!chestOpen) return undefined;
    const onKeyDown = e => {
      if (e.key === "Escape") setChestOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [chestOpen]);

  if (hidden) return null;

  const unlocked = powers.filter(p => p.status === "unlocked");
  const sealed = powers.filter(p => p.status === "sealed");
  const equipped = powers.filter(p => p.equipped);

  const handleToggleChest = () => {
    setChestOpen(prev => {
      const next = !prev;
      playDeckChestTone(next, soundOn);
      return next;
    });
  };

  return (
    <>
      <div className="world-deck-objects" aria-label="Interactive Ship Objects">
        {/* Physical Wooden & Brass Treasure Chest */}
        <motion.button
          type="button"
          className={`deck-object-btn obj-chest-physical ${chestOpen ? "open" : ""}`}
          onClick={handleToggleChest}
          whileHover={reduced ? undefined : { y: -4, scale: 1.04 }}
          whileTap={reduced ? undefined : { scale: 0.96 }}
          aria-expanded={chestOpen}
          title="Open Treasure Chest"
        >
          <svg viewBox="0 0 48 38" className="chest-svg" aria-hidden="true">
            <rect x="4" y="16" width="40" height="19" rx="3" fill="#6e3f1d" stroke="#2b1608" strokeWidth="2" />
            <rect x="11" y="16" width="4" height="19" fill="#d89b3c" />
            <rect x="33" y="16" width="4" height="19" fill="#d89b3c" />
            <g
              style={{
                transformOrigin: "24px 16px",
                transform: chestOpen ? "translateY(-4px) rotate(-18deg)" : "none",
                transition: "transform 220ms ease",
              }}
            >
              <path
                d="M4 16 C4 7, 44 7, 44 16 Z"
                fill="#8b5228"
                stroke="#2b1608"
                strokeWidth="2"
              />
              <rect x="11" y="9" width="4" height="7" fill="#d89b3c" />
              <rect x="33" y="9" width="4" height="7" fill="#d89b3c" />
            </g>
            <rect x="20" y="15" width="8" height="8" rx="1.5" fill="#f0c43c" stroke="#5c3a1a" strokeWidth="1.4" />
            <circle cx="24" cy="19" r="1.3" fill="#2b1608" />
          </svg>
          <span>Treasure Chest</span>
        </motion.button>

        {/* Interactive Wanted Poster -> Profile */}
        <motion.button
          type="button"
          className="deck-object-btn obj-poster"
          onClick={() => onNavigate("profile")}
          whileHover={reduced ? undefined : { y: -4, rotate: -2 }}
          whileTap={reduced ? undefined : { scale: 0.96 }}
          title="Inspect Wanted Poster (Profile)"
        >
          <UserRound size={18} />
          <span>Wanted · ฿{Number(bounty || 0).toLocaleString()}</span>
        </motion.button>

        {/* Interactive Captain's Logbook -> Captain's Log */}
        <motion.button
          type="button"
          className="deck-object-btn obj-logbook"
          onClick={() => onNavigate("log")}
          whileHover={reduced ? undefined : { y: -4, scale: 1.04 }}
          whileTap={reduced ? undefined : { scale: 0.96 }}
          title="Open Captain's Logbook"
        >
          <BookOpen size={18} />
          <span>Captain&apos;s Log</span>
        </motion.button>

        {/* Interactive Sailmap Scroll -> Sailmap */}
        <motion.button
          type="button"
          className="deck-object-btn obj-sailmap"
          onClick={() => onNavigate("sailmap")}
          whileHover={reduced ? undefined : { y: -4, scale: 1.04 }}
          whileTap={reduced ? undefined : { scale: 0.96 }}
          title="Unroll Sailmap (Voyages)"
        >
          <MapIcon size={18} />
          <span>Sailmap</span>
        </motion.button>

        {/* Marine Intelligence / Examination Desk -> Exams */}
        <motion.button
          type="button"
          className="deck-object-btn obj-exams"
          onClick={() => onNavigate("exams")}
          whileHover={reduced ? undefined : { y: -4, scale: 1.04 }}
          whileTap={reduced ? undefined : { scale: 0.96 }}
          title="Marine Intelligence & Trials"
        >
          <Compass size={18} />
          <span>Trials Desk</span>
        </motion.button>

        {/* Ambient Sound Setting (OFF by default) */}
        <button
          type="button"
          className={`deck-object-btn obj-sound ${soundOn ? "active" : ""}`}
          onClick={() => setSoundOn(s => !s)}
          aria-pressed={soundOn}
          title={soundOn ? "Mute Deck Chest Chime" : "Enable Deck Chest Chime"}
        >
          {soundOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
          <span>{soundOn ? "Deck Audio: On" : "Deck Audio: Off"}</span>
        </button>
      </div>

      {/* Inline Treasure Chest Contents Popover */}
      <AnimatePresence>
        {chestOpen && (
          <motion.div
            className="chest-contents-popover"
            role="dialog"
            aria-label="Treasure Chest Contents"
            initial={reduced ? false : { opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18 }}
          >
            <div className="chest-popover-head">
              <strong>Treasure Chest Contents</strong>
              <button
                type="button"
                className="chest-close-btn"
                onClick={() => setChestOpen(false)}
                aria-label="Close Treasure Chest"
              >
                <X size={15} />
              </button>
            </div>
            <div className="chest-popover-body">
              <p>
                <strong>Equipped ({equipped.length}):</strong>{" "}
                {equipped.length ? equipped.map(p => p.name).join(", ") : "None"}
              </p>
              <p>
                <strong>Unlocked ({unlocked.length}):</strong>{" "}
                {unlocked.length ? unlocked.map(p => p.name).join(", ") : "None"}
              </p>
              {sealed.length > 0 && (
                <p>
                  <strong>Sealed ({sealed.length}):</strong> {sealed.map(p => p.name).join(", ")}
                </p>
              )}
              <button
                type="button"
                className="primary"
                onClick={() => {
                  setChestOpen(false);
                  onNavigate("inventory");
                }}
              >
                Open Full Chest Vault
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
