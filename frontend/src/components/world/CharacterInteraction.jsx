import { useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { WORLD_ASSETS } from "../../assets/worldAssets";
import LuffyRubberArms from "./LuffyRubberArms";

/**
 * CharacterInteraction places Luffy on the bottom-right wooden deck.
 * Clicking wakes him; he stretches his rubber arms to hold the Den Den Mushi
 * chat window above himself, reacts to the conversation, and gets bonked
 * back to sleep when the chat closes.
 */
export default function CharacterInteraction({
  state = "sleeping", // "sleeping" | "waking" | "holding" | "closing"
  reaction = "idle", // "idle" | "sent" | "thinking" | "responded"
  companionId = "luffy",
  onWake,
  onClose,
  chatRef,
  hidden = false,
}) {
  const reduced = useReducedMotion();
  const leftShoulderRef = useRef(null);
  const rightShoulderRef = useRef(null);
  const headRef = useRef(null);

  const meta =
    WORLD_ASSETS.characters.companions[companionId] ||
    WORLD_ASSETS.characters.companions.luffy;

  if (hidden) return null;

  const isSleeping = state === "sleeping";
  const isWaking = state === "waking";
  const isHolding = state === "holding";
  const isClosing = state === "closing";

  const bodyAnimate = reduced
    ? undefined
    : isWaking
    ? {
        y: [0, 6, -9, 0],
        scaleY: [1, 0.92, 1.06, 1],
        scaleX: [1, 1.06, 0.96, 1],
      }
    : isClosing
    ? {
        y: [0, 10, 3, 7, 0],
        scaleY: [1, 0.8, 1.05, 0.95, 1],
        scaleX: [1, 1.15, 0.97, 1.03, 1],
        rotate: [0, -6, 4, -2, 0],
      }
    : isHolding && reaction === "responded"
    ? { y: [0, -5, 0], scaleY: [1, 1.03, 1] }
    : isHolding && reaction === "sent"
    ? { y: [0, -3, 0] }
    : { y: 0, scaleY: 1, scaleX: 1, rotate: 0 };

  const bodyTransition = isClosing
    ? { duration: 0.65, times: [0, 0.32, 0.56, 0.78, 1], ease: "easeOut" }
    : isWaking
    ? { duration: 0.48, times: [0, 0.3, 0.7, 1], ease: "easeOut" }
    : { duration: 0.35, ease: "easeOut" };

  const headTilt =
    isHolding && reaction === "thinking"
      ? "rotate(-6 88 68)"
      : isClosing
      ? "rotate(7 88 68)"
      : undefined;

  const hatTransform = isSleeping
    ? "translate(2, 4) rotate(-8 88 52)"
    : isClosing
    ? "translate(4, -7) rotate(13 88 52)"
    : isHolding && reaction === "thinking"
    ? "translate(-2, -4) rotate(-7 88 52)"
    : "translate(0, -4) rotate(-3 88 52)";

  const characterSvg = (
    <svg
      viewBox="0 0 210 175"
      className="companion-svg"
      role="img"
      aria-label={`${meta.name} ${
        isSleeping
          ? "sleeping on the deck"
          : isClosing
          ? "surprised as the chat window bounces back"
          : "holding the Den Den Mushi chat window"
      }`}
    >
      {/* Wooden deck barrel */}
      <g transform="translate(132, 74)">
        <ellipse cx="30" cy="78" rx="28" ry="8" fill="rgba(26,14,6,0.35)" />
        <rect x="6" y="14" width="48" height="62" rx="10" fill="#704422" stroke="#3f230e" strokeWidth="2.5" />
        <path d="M8 28 Q30 33 52 28" fill="none" stroke="#4d4945" strokeWidth="4" />
        <path d="M8 60 Q30 65 52 60" fill="none" stroke="#4d4945" strokeWidth="4" />
        <ellipse cx="30" cy="14" rx="24" ry="6" fill="#8b5930" stroke="#3f230e" strokeWidth="2" />
      </g>

      {/* Shadow on deck */}
      <ellipse cx="88" cy="154" rx="64" ry="11" fill="rgba(26,14,6,0.32)" />

      {/* Companion body */}
      <g className={isSleeping ? "companion-breathing" : isHolding ? "companion-holding-idle" : "companion-alert"}>
        {/* Legs / Blue cuffed denim shorts & straw sandals */}
        <path d="M68 124 L44 145 L55 151 L82 133 Z" fill="#2b528c" stroke="#162947" strokeWidth="2" />
        <path d="M90 124 L111 145 L122 141 L106 122 Z" fill="#2b528c" stroke="#162947" strokeWidth="2" />
        <path d="M44 142 L56 149" stroke="#f5efe6" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M111 142 L122 138" stroke="#f5efe6" strokeWidth="3.5" strokeLinecap="round" />
        <ellipse cx="38" cy="149" rx="10" ry="5" fill="#d4a359" stroke="#5c3a1a" strokeWidth="1.6" />
        <ellipse cx="122" cy="146" rx="10" ry="5" fill="#d4a359" stroke="#5c3a1a" strokeWidth="1.6" />

        {/* Chest & X-shaped scar */}
        <path
          d="M72 86 Q89 82 106 88 L104 125 Q89 129 73 124 Z"
          fill="#f2c49b"
          stroke="#6e462a"
          strokeWidth="1.6"
        />
        <path d="M83 97 L95 109 M95 97 L83 109" stroke="#b5654b" strokeWidth="2" strokeLinecap="round" />

        {/* Unbuttoned Red Vest (left & right lapels) */}
        <path
          d="M66 84 Q76 81 82 88 L79 126 Q71 128 67 123 Z"
          fill="#d63228"
          stroke="#6b1a14"
          strokeWidth="2.1"
        />
        <path
          d="M96 88 Q103 82 114 90 L110 126 Q102 128 97 125 Z"
          fill="#d63228"
          stroke="#6b1a14"
          strokeWidth="2.1"
        />
        {/* Yellow waist sash */}
        <path d="M68 118 Q89 124 110 119 L110 127 Q88 132 68 125 Z" fill="#f0c43c" stroke="#8a6310" strokeWidth="1.4" />

        {/* Shoulder anchors used by LuffyRubberArms to track exact world coordinates */}
        <circle ref={leftShoulderRef} cx="68" cy="90" r="5" fill="#f2c49b" stroke="#6e462a" strokeWidth="1.6" />
        <circle ref={rightShoulderRef} cx="111" cy="91" r="5" fill="#f2c49b" stroke="#6e462a" strokeWidth="1.6" />

        {/* Resting arms shown only when sleeping (when awake/holding, LuffyRubberArms draws the stretched arms) */}
        {isSleeping && (
          <>
            <path
              d="M70 92 Q54 104 66 116"
              fill="none"
              stroke="#6e462a"
              strokeWidth="13"
              strokeLinecap="round"
            />
            <path
              d="M70 92 Q54 104 66 116"
              fill="none"
              stroke="#f2c49b"
              strokeWidth="9.5"
              strokeLinecap="round"
            />
          </>
        )}

        {/* Head & Hat Group */}
        <g transform={headTilt}>
          {/* Head anchor for bonk impact star */}
          <circle ref={headRef} cx="88" cy="43" r="2" fill="transparent" />

          {/* Neck */}
          <rect x="83" y="82" width="10" height="8" rx="3" fill="#e5b084" />

          {/* Head */}
          <path
            d="M68 65 C68 51 77 45 88 45 C99 45 108 51 108 65 C108 79 98 88 88 88 C78 88 68 79 68 65 Z"
            fill="#f2c49b"
            stroke="#6e462a"
            strokeWidth="2"
          />
          {/* Iconic scar with two stitches under left eye */}
          <path d="M74 72 Q78 75 82 74" fill="none" stroke="#7a3228" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M76 71.5 L75.5 75 M80 72 L79.5 75.5" stroke="#7a3228" strokeWidth="1.1" strokeLinecap="round" />

          {/* Spiky anime black hair tufts */}
          <path
            d="M66 66 L63 58 L69 57 L67 49 L76 51 L82 43 L89 49 L95 43 L100 51 L108 49 L106 57 L111 60 L106 66 Q98 58 88 59 Q76 58 66 66 Z"
            fill="#181615"
          />

          {/* Eyes & Expression */}
          {isSleeping ? (
            <>
              <path d="M77 68 Q81 71 85 68" fill="none" stroke="#2b1d12" strokeWidth="2" strokeLinecap="round" />
              <path d="M91 68 Q95 71 99 68" fill="none" stroke="#2b1d12" strokeWidth="2" strokeLinecap="round" />
              <circle cx="89" cy="77" r="2.5" fill="#7a3228" />
            </>
          ) : isClosing ? (
            /* Funny surprised bonk expression */
            <>
              <circle cx="81" cy="66" r="4.3" fill="#fffdf6" stroke="#2b1d12" strokeWidth="1.6" />
              <circle cx="95" cy="66" r="4.3" fill="#fffdf6" stroke="#2b1d12" strokeWidth="1.6" />
              <circle cx="81.5" cy="66" r="1.4" fill="#1e1b18" />
              <circle cx="95.5" cy="66" r="1.4" fill="#1e1b18" />
              <ellipse cx="88" cy="77.5" rx="4.5" ry="3.5" fill="#7a3228" stroke="#2b1d12" strokeWidth="1.6" />
            </>
          ) : isHolding && reaction === "thinking" ? (
            /* Curious / attentive while AI is generating */
            <>
              <circle cx="81" cy="65.5" r="3" fill="#1e1b18" />
              <circle cx="95" cy="65.5" r="3" fill="#1e1b18" />
              <circle cx="82" cy="64.5" r="1" fill="#ffffff" />
              <circle cx="96" cy="64.5" r="1" fill="#ffffff" />
              <ellipse cx="88.5" cy="77" rx="3" ry="2.2" fill="#7a3228" />
            </>
          ) : isHolding && reaction === "responded" ? (
            /* Happy "Shishishi!" grin when response arrives */
            <>
              <path d="M77 67 Q81 63 85 67" fill="none" stroke="#1e1b18" strokeWidth="2.3" strokeLinecap="round" />
              <path d="M91 67 Q95 63 99 67" fill="none" stroke="#1e1b18" strokeWidth="2.3" strokeLinecap="round" />
              <path d="M77 74 Q88 85 100 74 Z" fill="#fff8ef" stroke="#2b1d12" strokeWidth="2" />
            </>
          ) : (
            /* Awake / Holding / Sent — eyes looking slightly up toward user/window */
            <>
              <circle cx="81" cy={reaction === "sent" ? 65 : 66.5} r="2.7" fill="#1e1b18" />
              <circle cx="95" cy={reaction === "sent" ? 65 : 66.5} r="2.7" fill="#1e1b18" />
              <circle cx="81.8" cy={reaction === "sent" ? 64 : 65.5} r="0.9" fill="#ffffff" />
              <circle cx="95.8" cy={reaction === "sent" ? 64 : 65.5} r="0.9" fill="#ffffff" />
              <path d="M78 76 Q88 84 99 75" fill="#fff8ef" stroke="#2b1d12" strokeWidth="2" />
            </>
          )}

          {/* Iconic Straw Hat */}
          <g transform={hatTransform} style={{ transition: "transform 220ms ease" }}>
            <ellipse cx="88" cy="52" rx="34" ry="9" fill="#e6be53" stroke="#8b661d" strokeWidth="2" />
            <path d="M68 50 Q88 26 108 50 Z" fill="#edd06b" stroke="#8b661d" strokeWidth="2" />
            <path d="M69 47 Q88 51 107 47" fill="none" stroke="#c9362b" strokeWidth="4.5" />
          </g>
        </g>
      </g>
    </svg>
  );

  return (
    <>
      <LuffyRubberArms
        state={state}
        reaction={reaction}
        chatRef={chatRef}
        leftShoulderRef={leftShoulderRef}
        rightShoulderRef={rightShoulderRef}
        headRef={headRef}
        reduced={reduced}
      />

      <div className={`companion-anchor state-${state}`}>
        {isSleeping ? (
          <motion.button
            type="button"
            className="companion-trigger state-sleeping"
            onClick={onWake}
            aria-label={meta.sleepPrompt}
            whileHover={reduced ? undefined : { scale: 1.03 }}
            whileTap={reduced ? undefined : { scale: 0.97 }}
          >
            <span className="companion-hint" aria-hidden="true">
              {meta.sleepPrompt}
            </span>

            <div className="companion-zzz" aria-hidden="true">
              <span className="zzz-1">Z</span>
              <span className="zzz-2">z</span>
              <span className="zzz-3">z</span>
            </div>

            {characterSvg}
          </motion.button>
        ) : (
          <motion.div
            className={`companion-figure state-${state} ${isHolding ? "clickable" : ""}`}
            animate={bodyAnimate}
            transition={bodyTransition}
            onClick={isHolding ? onClose : undefined}
            role={isHolding ? "button" : undefined}
            tabIndex={isHolding ? 0 : undefined}
            aria-label={isHolding ? "Click Luffy to close Den Den Mushi chat" : undefined}
            title={isHolding ? "Click Luffy to close chat" : undefined}
            onKeyDown={
              isHolding
                ? e => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onClose?.();
                    }
                  }
                : undefined
            }
          >
            {characterSvg}
          </motion.div>
        )}
      </div>
    </>
  );
}
