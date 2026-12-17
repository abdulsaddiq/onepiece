import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Anchor, Compass, Shield, X } from "lucide-react";
import IntroScreen from "./components/IntroScreen";
import PowerAwakening from "./components/PowerAwakening";
import SailmapView from "./components/SailmapView";
import EncyclopediaView from "./components/EncyclopediaView";
import CharactersView from "./components/CharactersView";
import BecomePirateView from "./components/BecomePirateView";
import { AdventurePage, ExamPage, InventoryPage, ProfilePage } from "./components/ProgressViews";
import WorldEnvironment from "./components/world/WorldEnvironment";
import WorldNavigation from "./components/world/WorldNavigation";
import CharacterInteraction from "./components/world/CharacterInteraction";
import CharacterChatOverlay from "./components/world/CharacterChatOverlay";
import WorldObjects from "./components/world/WorldObjects";
import { apiFetch as api } from "./config/api";
import "./index.css";
import "./styles/world.css";

export default function App() {
  const reduced = useReducedMotion();
  const [entered, setEntered] = useState(() => localStorage.getItem("grand-line-entered") === "true");
  const [currentUser, setCurrentUser] = useState({
    id: 1,
    username: "Straw Voyager",
    title: "Rookie Navigator",
    avatar: "navigator",
    bounty: 0,
  });
  const [page, setPage] = useState("chat");
  const [chatOpen, setChatOpen] = useState(false);
  const [companionState, setCompanionState] = useState("sleeping");
  const [companionReaction, setCompanionReaction] = useState("idle");
  const animTimersRef = useRef([]);
  const chatOverlayRef = useRef(null);
  const [powers, setPowers] = useState([]);
  const [bounty, setBounty] = useState(0);
  const [examPowerId, setExamPowerId] = useState(null);
  const [awakeningPower, setAwakeningPower] = useState(null);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [chatSessionKey, setChatSessionKey] = useState(0);
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts(prev => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3800);
  }, []);

  const clearAnimTimers = useCallback(() => {
    animTimersRef.current.forEach(id => window.clearTimeout(id));
    animTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAnimTimers();
  }, [clearAnimTimers]);

  const currentUserId = currentUser?.id;

  useEffect(() => {
    if (!currentUserId) return;
    api("/powers").then(setPowers).catch(() => {});
    api("/profile")
      .then(p => {
        setBounty(p.bounty || 0);
        setCurrentUser(prev =>
          prev ? { ...prev, username: p.username, title: p.title, avatar: p.avatar, bounty: p.bounty } : p
        );
      })
      .catch(() => {});
  }, [currentUserId]);

  useEffect(() => {
    const equipped = powers.find(p => p.type === "devil_fruit" && p.equipped) || powers.find(p => p.equipped);
    document.documentElement.dataset.theme = equipped?.id || "default";
    api("/profile").then(p => setBounty(p.bounty || 0)).catch(() => {});
  }, [powers, currentUserId]);

  const openExam = useCallback(id => {
    setExamPowerId(id);
    setPage("exams");
  }, []);

  const clearInitialPower = useCallback(() => setExamPowerId(null), []);

  const handlePowerAwaken = useCallback(power => {
    setAwakeningPower(power);
    window.setTimeout(() => {
      setAwakeningPower(current => (current?.id === power.id ? null : current));
    }, 1350);
  }, []);

  const enter = () => {
    localStorage.setItem("grand-line-entered", "true");
    setEntered(true);
  };

  const wakeAndOpenChat = useCallback(() => {
    setPage("chat");
    if (chatOpen || companionState === "waking" || companionState === "closing") return;
    clearAnimTimers();
    if (reduced) {
      setCompanionState("holding");
      setChatOpen(true);
      return;
    }
    setCompanionState("waking");
    const openTimer = window.setTimeout(() => {
      setChatOpen(true);
    }, 180);
    const settleTimer = window.setTimeout(() => {
      setCompanionState("holding");
    }, 540);
    animTimersRef.current = [openTimer, settleTimer];
  }, [chatOpen, companionState, clearAnimTimers, reduced]);

  const closeChat = useCallback(() => {
    if (!chatOpen || companionState === "closing" || companionState === "waking") return;
    clearAnimTimers();
    if (reduced) {
      setChatOpen(false);
      setCompanionState("sleeping");
      setCompanionReaction("idle");
      return;
    }
    setCompanionState("closing");
    setChatOpen(false);
    const sleepTimer = window.setTimeout(() => {
      setCompanionState("sleeping");
      setCompanionReaction("idle");
    }, 720);
    animTimersRef.current = [sleepTimer];
  }, [chatOpen, companionState, clearAnimTimers, reduced]);

  useEffect(() => {
    const onGlobalKeyDown = e => {
      if (e.key === "Escape" && chatOpen) {
        closeChat();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (chatOpen) {
          closeChat();
        } else {
          wakeAndOpenChat();
        }
      }
    };
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, [chatOpen, closeChat, wakeAndOpenChat]);

  const returnToWorld = useCallback(() => {
    clearAnimTimers();
    setChatOpen(false);
    setCompanionState("sleeping");
    setCompanionReaction("idle");
    setPage("chat");
  }, [clearAnimTimers]);

  const handleNavigate = useCallback(
    nextPage => {
      if (nextPage === "chat") {
        wakeAndOpenChat();
        return;
      }
      if (chatOpen || companionState !== "sleeping") {
        clearAnimTimers();
        setChatOpen(false);
        setCompanionState("sleeping");
        setCompanionReaction("idle");
      }
      setPage(nextPage);
    },
    [chatOpen, companionState, clearAnimTimers, wakeAndOpenChat]
  );

  const startNewVoyage = useCallback(() => {
    setActiveConversationId(null);
    setChatSessionKey(k => k + 1);
    wakeAndOpenChat();
  }, [wakeAndOpenChat]);

  const selectConversation = useCallback(
    id => {
      setActiveConversationId(id);
      setChatSessionKey(k => k + 1);
      wakeAndOpenChat();
    },
    [wakeAndOpenChat]
  );

  if (!entered) return <IntroScreen onEnter={enter} />;

  const equippedFruit = powers.find(p => p.type === "devil_fruit" && p.equipped);
  const equippedHaki = powers.find(p => p.type === "haki" && p.equipped);

  return (
    <div className="world-shell">
      <WorldEnvironment />
      <PowerAwakening power={awakeningPower} />
      <WorldNavigation
        page={page}
        setPage={handleNavigate}
        onReturnHome={returnToWorld}
        bounty={bounty}
        onNewVoyage={startNewVoyage}
        user={currentUser}
      />

      {/* Toast Notification Stack */}
      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map(t => (
            <div key={t.id} className={`toast-item ${t.type}`}>
              <span>{t.message}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setToasts(prev => prev.filter(item => item.id !== t.id))}
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}

      <main className="world-stage">
        {page === "chat" && !chatOpen && (
          <div className="world-horizon-hud">
            <div className="hud-badge-row">
              <span className="hud-chip">
                <Compass size={14} /> {equippedFruit?.name || "No Devil Fruit"}
              </span>
              <span className="hud-chip">
                <Shield size={14} /> {equippedHaki?.name || "No Haki"}
              </span>
              <span className="hud-chip gold">
                <Anchor size={14} /> ฿{Number(bounty || 0).toLocaleString()}
              </span>
            </div>
            <p className="hud-prompt">
              The sea is calm. Click Luffy on the wooden deck (or press Ctrl+K) to wake him and open the Den Den Mushi.
            </p>
          </div>
        )}

        {page !== "chat" && (
          <motion.div
            key={page}
            className="world-workspace"
            initial={reduced ? false : { opacity: 0.7 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
          >
            {page === "sailmap" && (
              <SailmapView
                api={api}
                activeConversationId={activeConversationId}
                onSelectConversation={selectConversation}
                onNewVoyage={startNewVoyage}
              />
            )}
            {page === "fruits" && (
              <EncyclopediaView
                powers={powers}
                setPowers={setPowers}
                showType="fruits"
                onOpenExam={openExam}
                onPowerAwaken={handlePowerAwaken}
                notify={notify}
                api={api}
              />
            )}
            {page === "haki" && (
              <EncyclopediaView
                powers={powers}
                setPowers={setPowers}
                showType="haki"
                onOpenExam={openExam}
                onPowerAwaken={handlePowerAwaken}
                notify={notify}
                api={api}
              />
            )}
            {page === "characters" && (
              <CharactersView onNavigatePower={handleNavigate} />
            )}
            {page === "battle" && (
              <BecomePirateView
                powers={powers}
                api={api}
                notify={notify}
                onBountyChange={nextBounty => {
                  setBounty(nextBounty);
                  setCurrentUser(prev => {
                    const next = prev ? { ...prev, bounty: nextBounty } : prev;
                    return next;
                  });
                }}
              />
            )}
            {page === "inventory" && (
              <InventoryPage
                powers={powers}
                setPowers={setPowers}
                onPowerAwaken={handlePowerAwaken}
                onOpenExam={openExam}
                notify={notify}
                api={api}
              />
            )}
            {page === "exams" && (
              <ExamPage
                powers={powers}
                setPowers={setPowers}
                setPage={handleNavigate}
                initialPowerId={examPowerId}
                onClearInitialPower={clearInitialPower}
                notify={notify}
                api={api}
              />
            )}
            {page === "profile" && (
              <ProfilePage
                powers={powers}
                api={api}
                notify={notify}
                onUserUpdate={updated =>
                  setCurrentUser(prev => {
                    const next = { ...(prev || {}), ...updated };
                    return next;
                  })
                }
              />
            )}
            {page === "log" && <AdventurePage api={api} />}
          </motion.div>
        )}
      </main>

      <WorldObjects
        onNavigate={handleNavigate}
        powers={powers}
        bounty={bounty}
        hidden={chatOpen || page !== "chat"}
      />

      <CharacterInteraction
        state={companionState}
        reaction={companionReaction}
        onWake={wakeAndOpenChat}
        onClose={closeChat}
        chatRef={chatOverlayRef}
        hidden={page !== "chat"}
      />

      <CharacterChatOverlay
        open={chatOpen && page === "chat"}
        companionState={companionState}
        reaction={companionReaction}
        onReactionChange={setCompanionReaction}
        overlayRef={chatOverlayRef}
        onClose={closeChat}
        onNewVoyage={startNewVoyage}
        powers={powers}
        setPowers={setPowers}
        onOpenExam={id => {
          closeChat();
          openExam(id);
        }}
        onPowerAwaken={handlePowerAwaken}
        setPage={handleNavigate}
        api={api}
        activeConversationId={activeConversationId}
        onConversationChange={setActiveConversationId}
        chatSessionKey={chatSessionKey}
        notify={notify}
      />
    </div>
  );
}
