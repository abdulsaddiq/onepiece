import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Plus, Radio, Sparkles, X } from "lucide-react";
import ChatView from "../ChatView";
import PowerSelectorPanel from "./PowerSelectorPanel";

function DenDenMushiCrest({ active }) {
  return (
    <svg viewBox="0 0 64 48" className={`den-den-crest ${active ? "transmitting" : ""}`} aria-hidden="true">
      <path
        d="M8 38 Q18 42 52 38 Q58 36 56 31 Q48 27 38 30 L14 31 Q6 32 8 38 Z"
        fill="#d7c29e"
        stroke="#5d3c1c"
        strokeWidth="2"
      />
      <circle cx="34" cy="22" r="14" fill="#c97b3b" stroke="#5d3c1c" strokeWidth="2.2" />
      <path
        d="M34 22 m-6 0 a 6 6 0 1 0 12 0 a 9 9 0 1 0 -18 0"
        fill="none"
        stroke="#6d3a14"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <line x1="15" y1="30" x2="12" y2="16" stroke="#c8ad84" strokeWidth="3" strokeLinecap="round" />
      <line x1="21" y1="30" x2="21" y2="15" stroke="#c8ad84" strokeWidth="3" strokeLinecap="round" />
      <circle cx="12" cy="14" r="4" fill="#fffdf6" stroke="#3c2510" strokeWidth="1.6" />
      <circle cx="21" cy="13" r="4" fill="#fffdf6" stroke="#3c2510" strokeWidth="1.6" />
      <circle cx="12.5" cy="14" r="1.6" fill="#1e1b18" className="den-eye" />
      <circle cx="21.5" cy="13" r="1.6" fill="#1e1b18" className="den-eye" />
      <path d="M44 14 L54 9 L56 17 L45 18 Z" fill="#d9a441" stroke="#6b4a13" strokeWidth="1.5" />
    </svg>
  );
}

function LuffyMobileHeaderBadge({ reaction }) {
  return (
    <svg viewBox="0 0 56 42" className="luffy-mobile-badge" aria-hidden="true">
      <path d="M12 34 Q4 26 9 17" fill="none" stroke="#6e462a" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M12 34 Q4 26 9 17" fill="none" stroke="#f2c49b" strokeWidth="3.8" strokeLinecap="round" />
      <path d="M44 34 Q52 26 47 17" fill="none" stroke="#6e462a" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M44 34 Q52 26 47 17" fill="none" stroke="#f2c49b" strokeWidth="3.8" strokeLinecap="round" />
      <circle cx="9" cy="16" r="3.5" fill="#f2c49b" stroke="#6e462a" strokeWidth="1.4" />
      <circle cx="47" cy="16" r="3.5" fill="#f2c49b" stroke="#6e462a" strokeWidth="1.4" />
      <circle cx="28" cy="24" r="11" fill="#f2c49b" stroke="#6e462a" strokeWidth="1.6" />
      <path d="M17 22 Q18 13 28 12 Q38 13 39 22 Z" fill="#1e1b18" />
      {reaction === "responded" ? (
        <>
          <path d="M22 23 Q24 21 26 23" fill="none" stroke="#1e1b18" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M30 23 Q32 21 34 23" fill="none" stroke="#1e1b18" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M23 27 Q28 32 33 27 Z" fill="#fff8ef" stroke="#2b1d12" strokeWidth="1.3" />
        </>
      ) : (
        <>
          <circle cx="24" cy="23" r="1.6" fill="#1e1b18" />
          <circle cx="32" cy="23" r="1.6" fill="#1e1b18" />
          {reaction === "thinking" ? (
            <circle cx="28" cy="28" r="1.8" fill="#7a3228" />
          ) : (
            <path d="M23 27 Q28 31 33 27" fill="#fff8ef" stroke="#2b1d12" strokeWidth="1.3" />
          )}
        </>
      )}
      <ellipse cx="28" cy="14" rx="17" ry="4.5" fill="#e6be53" stroke="#8b661d" strokeWidth="1.4" />
      <path d="M18 13 Q28 2 38 13 Z" fill="#edd06b" stroke="#8b661d" strokeWidth="1.4" />
      <path d="M19 12 Q28 14 37 12" fill="none" stroke="#c9362b" strokeWidth="2.4" />
    </svg>
  );
}

export default function CharacterChatOverlay({
  open,
  companionState = "sleeping",
  reaction = "idle",
  onReactionChange,
  overlayRef,
  onClose,
  onNewVoyage,
  powers,
  setPowers,
  onOpenExam,
  onPowerAwaken,
  setPage,
  api,
  activeConversationId,
  onConversationChange,
  chatSessionKey,
  notify,
}) {
  const reduced = useReducedMotion();
  const [aiLoading, setAiLoading] = useState(false);
  const [activeAbility, setActiveAbility] = useState(null);
  const [mobilePowersOpen, setMobilePowersOpen] = useState(false);
  const prevLoadingRef = useRef(false);
  const reactionTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (reactionTimerRef.current) window.clearTimeout(reactionTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const prev = prevLoadingRef.current;
    prevLoadingRef.current = aiLoading;

    if (!onReactionChange) return;
    if (reactionTimerRef.current) window.clearTimeout(reactionTimerRef.current);

    if (!prev && aiLoading) {
      onReactionChange("sent");
      reactionTimerRef.current = window.setTimeout(() => {
        onReactionChange("thinking");
      }, 380);
    } else if (prev && !aiLoading) {
      onReactionChange("responded");
      reactionTimerRef.current = window.setTimeout(() => {
        onReactionChange("idle");
      }, 1100);
    } else if (!aiLoading) {
      onReactionChange("idle");
    }
  }, [aiLoading, onReactionChange]);

  const fruit = powers.find(p => p.type === "devil_fruit" && p.equipped);
  const haki = powers.find(p => p.type === "haki" && p.equipped);

  const isClosing = companionState === "closing";
  const isVisible = open || isClosing;

  const animateProps = reduced
    ? { opacity: open ? 1 : 0 }
    : isClosing
    ? {
        opacity: [1, 0.96, 0],
        y: [0, 108, 138],
        scaleX: [1, 0.34, 0.14],
        scaleY: [1, 0.3, 0.12],
      }
    : open
    ? { opacity: 1, y: 0, scaleX: 1, scaleY: 1 }
    : { opacity: 0, y: 120, scaleX: 0.22, scaleY: 0.18 };

  const transitionProps = reduced
    ? { duration: 0.08 }
    : isClosing
    ? { duration: 0.4, times: [0, 0.56, 1], ease: "easeIn" }
    : open
    ? { type: "spring", stiffness: 255, damping: 18, mass: 0.9 }
    : { duration: 0.06 };

  return (
    <motion.section
      ref={overlayRef}
      className={`den-chat-overlay ${isVisible ? "is-open" : "is-closed"} ${isClosing ? "is-closing" : ""}`}
      role="dialog"
      aria-label="Den Den Mushi Communication Station"
      aria-hidden={!open}
      style={{ transformOrigin: "82% 112%" }}
      initial={false}
      animate={animateProps}
      transition={transitionProps}
    >
      <header className="den-chat-header">
        <div className="den-header-left">
          <LuffyMobileHeaderBadge reaction={reaction} />
          <DenDenMushiCrest active={aiLoading} />
          <div className="den-header-meta">
            <div className="den-title-row">
              <strong>Den Den Mushi</strong>
              <span className={`den-status-pill ${aiLoading ? "active" : ""}`}>
                <Radio size={12} />
                {aiLoading ? "Receiving..." : "Ready"}
              </span>
            </div>
            <span className="den-power-line">
              {fruit?.name || "Unawakened"} · {haki?.name || "No Haki"}
              {activeConversationId ? ` · Voyage #${activeConversationId}` : " · New Voyage"}
            </span>
          </div>
        </div>

        <div className="den-header-actions">
          <button
            type="button"
            className="den-powers-toggle"
            onClick={() => setMobilePowersOpen(o => !o)}
            title="Toggle Power Selection"
          >
            <Sparkles size={15} />
            <span>Powers</span>
          </button>
          <button
            type="button"
            className="den-action-btn"
            onClick={onNewVoyage}
            title="Start New Voyage"
          >
            <Plus size={15} />
            <span>New Voyage</span>
          </button>
          <button
            type="button"
            className="den-close-btn"
            onClick={onClose}
            disabled={isClosing}
            aria-label="Close Den Den Mushi chat"
            title="Close communication (Esc)"
          >
            <X size={17} />
          </button>
        </div>
      </header>

      <div className="den-chat-workspace">
        <PowerSelectorPanel
          powers={powers}
          setPowers={setPowers}
          api={api}
          activeAbility={activeAbility}
          onAbilityChange={setActiveAbility}
          onOpenExam={onOpenExam}
          onPowerAwaken={onPowerAwaken}
          mobileOpen={mobilePowersOpen}
          onCloseMobile={() => setMobilePowersOpen(false)}
        />
        <div className="den-chat-body">
          <ChatView
            key={chatSessionKey}
            powers={powers}
            setPage={setPage}
            api={api}
            activeConversationId={activeConversationId}
            onConversationChange={onConversationChange}
            embedded
            onLoadingChange={setAiLoading}
            externalAbility={activeAbility}
            onAbilityChange={setActiveAbility}
            notify={notify}
          />
        </div>
      </div>
    </motion.section>
  );
}
