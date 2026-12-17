import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Anchor,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Compass,
  Crosshair,
  Crown,
  Flame,
  Lock,
  Shield,
  Sparkles,
  Swords,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { CompassRose, HakiIllustration } from "../assets/illustrations";
import DevilFruitArt from "./world/DevilFruitArt";
import { POWER_ABILITIES } from "./world/PowerSelectorPanel";

export const PIRATE_AVATARS = [
  { id: "navigator", label: "Navigator", Icon: Compass },
  { id: "swordsman", label: "Swordsman", Icon: Swords },
  { id: "captain", label: "Captain", Icon: Crown },
  { id: "scholar", label: "Scholar", Icon: BookOpen },
  { id: "chef", label: "Blaze", Icon: Flame },
  { id: "sniper", label: "Marksman", Icon: Crosshair },
];

function playChestChime(opening, enabled) {
  if (!enabled || typeof window === "undefined") return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = opening ? [392, 523.25, 659.25] : [440, 293.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.065);
      gain.gain.setValueAtTime(0.06, now + idx * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.25);
    });
    window.setTimeout(() => ctx.close().catch(() => {}), 500);
  } catch {
    // Ignore audio context blocks silently
  }
}

export function InventoryPage({ powers, setPowers, onPowerAwaken, onOpenExam, notify, api }) {
  const reduced = useReducedMotion();
  const [profile, setProfile] = useState(null);
  const [events, setEvents] = useState([]);
  const [chestOpen, setChestOpen] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [activeTab, setActiveTab] = useState("all"); // all | devil_fruit | haki | other | achievements
  const [selectedPowerId, setSelectedPowerId] = useState(null);
  const [confirmSealPower, setConfirmSealPower] = useState(null);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    api("/profile").then(setProfile).catch(() => {});
    api("/adventure").then(data => setEvents((data || []).slice(0, 5))).catch(() => {});
  }, [api, powers]);

  const toggleChest = () => {
    setChestOpen(prev => {
      const next = !prev;
      playChestChime(next, soundEnabled);
      return next;
    });
  };

  const confirmAndSeal = async power => {
    if (busyId) return;
    setBusyId(power.id);
    try {
      await api(`/powers/${power.id}/seal`, { method: "POST" });
      setPowers(await api("/powers"));
      setConfirmSealPower(null);
      notify?.(`${power.name} has been sealed. Recover it anytime via examination.`, "info");
    } catch (err) {
      notify?.(err?.message || "Could not seal power.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const toggleEquip = async (power, equipState) => {
    if (busyId) return;
    setBusyId(power.id);
    try {
      await api("/powers/equip", {
        method: "POST",
        body: JSON.stringify({ power_id: power.id, equip: equipState }),
      });
      setPowers(await api("/powers"));
      notify?.(equipState ? `${power.name} equipped.` : `${power.name} unequipped.`, "success");
      if (equipState && onPowerAwaken) onPowerAwaken(power);
    } catch (err) {
      notify?.(err?.message || "Failed to update power loadout.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const filteredPowers = useMemo(() => {
    if (activeTab === "all") return powers;
    if (activeTab === "achievements") return [];
    return powers.filter(p => p.type === activeTab);
  }, [powers, activeTab]);

  const selectedPower = useMemo(
    () => powers.find(p => p.id === selectedPowerId) || null,
    [powers, selectedPowerId]
  );

  const equippedFruit = powers.find(p => p.type === "devil_fruit" && p.equipped);
  const equippedHaki = powers.find(p => p.type === "haki" && p.equipped);
  const equippedStyle = powers.find(p => p.type === "other" && p.equipped);
  const achievements = profile?.achievements || [];

  return (
    <main className="content-page treasure-page">
      <div className="page-heading">
        <div>
          <small>CAPTAIN&apos;S VAULT · TREASURE CHEST &amp; BOUNTY BOARD</small>
          <h1>Treasure Chest Inventory</h1>
        </div>
        <div className="df-heading-actions">
          <button
            type="button"
            className="outline"
            onClick={() => setSoundEnabled(s => !s)}
            aria-pressed={soundEnabled}
          >
            {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            <span>{soundEnabled ? "Chest Chime: On" : "Chest Chime: Muted"}</span>
          </button>
        </div>
      </div>

      {/* Interactive Animated Treasure Chest Hero */}
      <section className={`vault-chest-hero ${chestOpen ? "is-open" : ""}`}>
        <motion.button
          type="button"
          className="vault-chest-trigger"
          onClick={toggleChest}
          whileTap={reduced ? undefined : { scale: 0.97 }}
          aria-expanded={chestOpen}
        >
          <svg viewBox="0 0 120 90" className="vault-chest-svg" aria-hidden="true">
            {chestOpen && (
              <ellipse cx="60" cy="40" rx="44" ry="18" fill="rgba(244, 198, 68, 0.28)" />
            )}
            <rect x="14" y="42" width="92" height="38" rx="6" fill="#6f3f1d" stroke="#241206" strokeWidth="3" />
            <rect x="28" y="42" width="9" height="38" fill="#d99b38" />
            <rect x="83" y="42" width="9" height="38" fill="#d99b38" />
            <g
              style={{
                transformOrigin: "60px 42px",
                transform: chestOpen ? "translateY(-10px) rotate(-14deg)" : "none",
                transition: "transform 280ms ease",
              }}
            >
              <path d="M12 42 C12 18, 108 18, 108 42 Z" fill="#8b5329" stroke="#241206" strokeWidth="3" />
              <rect x="28" y="23" width="9" height="19" fill="#d99b38" />
              <rect x="83" y="23" width="9" height="19" fill="#d99b38" />
            </g>
            <rect x="51" y="38" width="18" height="16" rx="3" fill="#f3c544" stroke="#533316" strokeWidth="2.2" />
            <circle cx="60" cy="46" r="2.6" fill="#241206" />
          </svg>
          <div>
            <strong>{chestOpen ? "Treasure Chest Opened" : "Click to Open Treasure Chest"}</strong>
            <span>
              {powers.filter(p => p.status === "unlocked").length} Unlocked ·{" "}
              {powers.filter(p => p.status === "sealed").length} Sealed ·{" "}
              {achievements.filter(a => a.unlocked).length}/{achievements.length} Achievements
            </span>
          </div>
        </motion.button>

        <div className="vault-slots-dock">
          <div className="vault-slot-card">
            <small>DEVIL FRUIT SLOT</small>
            <strong>{equippedFruit ? equippedFruit.name : "Empty"}</strong>
          </div>
          <div className="vault-slot-card">
            <small>HAKI SLOT</small>
            <strong>{equippedHaki ? equippedHaki.name : "Empty"}</strong>
          </div>
          <div className="vault-slot-card">
            <small>STYLE SLOT</small>
            <strong>{equippedStyle ? equippedStyle.name : "Empty"}</strong>
          </div>
        </div>
      </section>

      {chestOpen && (
        <>
          <section className="bounty-board">
            <div className="bounty-pin">
              <small>CURRENT BOUNTY</small>
              <strong>฿ {Number(profile?.bounty || 0).toLocaleString()}</strong>
              <span>{profile?.title || "Rookie Navigator"}</span>
            </div>
            <div className="bounty-pin">
              <small>RECENT DISPATCHES</small>
              {events.length === 0 ? (
                <p className="pin-empty">No bounty dispatches yet. Pass an examination or win a duel to grow your bounty.</p>
              ) : (
                <ul className="pin-list">
                  {events.map(ev => (
                    <li key={ev.id}>
                      <b>{ev.title}</b> · <span>{ev.detail}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <div className="df-class-tabs vault-filter-tabs" role="tablist">
            {[
              { id: "all", label: `All Powers (${powers.length})` },
              { id: "devil_fruit", label: "Devil Fruits" },
              { id: "haki", label: "Haki Tiers" },
              { id: "other", label: "Fighting Styles" },
              { id: "achievements", label: `Achievements & Collectibles (${achievements.filter(a => a.unlocked).length}/${achievements.length})` },
            ].map(tabItem => (
              <button
                key={tabItem.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tabItem.id}
                className={`df-class-tab ${activeTab === tabItem.id ? "active" : ""}`}
                onClick={() => setActiveTab(tabItem.id)}
              >
                {tabItem.label}
              </button>
            ))}
          </div>

          {confirmSealPower && (
            <div className="vault-confirm-banner" role="alertdialog" aria-label="Confirm Seal Power">
              <div>
                <strong>Seal {confirmSealPower.name}?</strong>
                <p>It will remain safely logged in your Vault and can be recovered anytime by retaking its examination.</p>
              </div>
              <div className="vault-confirm-actions">
                <button
                  type="button"
                  className="primary"
                  disabled={busyId === confirmSealPower.id}
                  onClick={() => confirmAndSeal(confirmSealPower)}
                >
                  Confirm Seal
                </button>
                <button type="button" className="outline" onClick={() => setConfirmSealPower(null)}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {selectedPower && activeTab !== "achievements" && (
            <section className="df-detail-panel vault-inspector">
              <button
                type="button"
                className="df-collapse-btn"
                onClick={() => setSelectedPowerId(null)}
              >
                <X size={14} /> <span>Close Inspector</span>
              </button>
              <div className="df-detail-art">
                {selectedPower.type === "devil_fruit" ? (
                  <DevilFruitArt id={selectedPower.id} size={92} bitten={selectedPower.equipped} />
                ) : (
                  <HakiIllustration id={selectedPower.id} size={86} />
                )}
              </div>
              <div className="df-detail-body">
                <div className="df-detail-badges">
                  <span className="df-badge">{selectedPower.category}</span>
                  <span className="df-badge awakened">{selectedPower.rarity}</span>
                  <em className={`status-pill ${selectedPower.status}`}>
                    {selectedPower.equipped ? "Equipped" : selectedPower.status}
                  </em>
                </div>
                <h2>{selectedPower.name}</h2>
                <p className="df-desc">{selectedPower.description}</p>
                {POWER_ABILITIES[selectedPower.id] && (
                  <div className="df-techniques-row">
                    <small>CHAT AI TECHNIQUES UNLOCKED WHEN EQUIPPED:</small>
                    {POWER_ABILITIES[selectedPower.id].map(ab => (
                      <span key={ab.id} className="df-tech-chip">
                        <Sparkles size={11} /> {ab.label}
                      </span>
                    ))}
                  </div>
                )}
                <div className="encyclopedia-actions">
                  {selectedPower.status === "unlocked" && (
                    <>
                      <button
                        type="button"
                        className={selectedPower.equipped ? "outline" : "primary"}
                        disabled={busyId === selectedPower.id}
                        onClick={() => toggleEquip(selectedPower, !selectedPower.equipped)}
                      >
                        {selectedPower.equipped ? "Unequip" : "Equip to Active Slot"}
                      </button>
                      <button
                        type="button"
                        className="outline"
                        disabled={busyId === selectedPower.id}
                        onClick={() => setConfirmSealPower(selectedPower)}
                      >
                        Seal Power
                      </button>
                    </>
                  )}
                  {selectedPower.status !== "unlocked" && (
                    <button
                      type="button"
                      className="primary"
                      onClick={() => onOpenExam(selectedPower.id)}
                    >
                      {selectedPower.status === "sealed" ? "Recover by Exam" : "Take Examination"}
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {activeTab === "achievements" ? (
            <div className="achievements-grid">
              {achievements.length === 0 ? (
                <p className="pin-empty">Milestone records are loading...</p>
              ) : (
                achievements.map(ach => (
                  <article key={ach.id} className={`achievement-card ${ach.unlocked ? "unlocked" : "locked"}`}>
                    <div className="achievement-icon">
                      {ach.unlocked ? <Award size={22} /> : <Lock size={20} />}
                    </div>
                    <div>
                      <span className="df-plate-mini">{ach.tier} Medal</span>
                      <h3>{ach.title}</h3>
                      <p>{ach.description}</p>
                      <small>{ach.unlocked ? "Earned & Recorded" : "Locked Milestone"}</small>
                    </div>
                  </article>
                ))
              )}
            </div>
          ) : (
            <div className="inventory-list">
              {filteredPowers.map(power => (
                <div
                  className={`inventory-row ${selectedPowerId === power.id ? "selected" : ""}`}
                  key={power.id}
                  onClick={() => setSelectedPowerId(prev => (prev === power.id ? null : power.id))}
                >
                  <div className="mini-orb">
                    {power.type === "devil_fruit" ? (
                      <DevilFruitArt id={power.id} size={32} bitten={power.equipped} />
                    ) : (
                      <HakiIllustration id={power.id} size={30} />
                    )}
                  </div>
                  <div>
                    <strong>{power.name}</strong>
                    <small>
                      {power.category} · {power.rarity}
                    </small>
                  </div>
                  <span className={`status ${power.status}`}>{power.equipped ? "Equipped" : power.status}</span>
                  {power.status === "unlocked" && (
                    <button
                      type="button"
                      className="outline"
                      onClick={e => {
                        e.stopPropagation();
                        setConfirmSealPower(power);
                      }}
                    >
                      Seal
                    </button>
                  )}
                  {power.status === "unlocked" && (
                    <button
                      type="button"
                      className={power.equipped ? "outline" : "primary"}
                      disabled={busyId === power.id}
                      onClick={e => {
                        e.stopPropagation();
                        toggleEquip(power, !power.equipped);
                      }}
                    >
                      {power.equipped ? "Unequip" : "Equip"}
                    </button>
                  )}
                  {power.status !== "unlocked" && (
                    <button
                      type="button"
                      className="outline"
                      onClick={e => {
                        e.stopPropagation();
                        onOpenExam(power.id);
                      }}
                    >
                      {power.status === "sealed" ? "Recover" : "Exam"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}

export function ExamPage({ powers, setPowers, setPage, initialPowerId, onClearInitialPower, notify, api }) {
  const reduced = useReducedMotion();
  const [powerId, setPowerId] = useState("gomu");
  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [examError, setExamError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = async id => {
    setExamError("");
    try {
      setPowerId(id);
      const data = await api(`/examinations/${id}`);
      setExam(data);
      setAnswers([]);
      setResult(null);
    } catch (err) {
      const msg = err?.message || "Could not load examination.";
      setExamError(msg);
      notify?.(msg, "error");
    }
  };

  useEffect(() => {
    if (!initialPowerId) return;
    let active = true;
    api(`/examinations/${initialPowerId}`)
      .then(data => {
        if (!active) return;
        setPowerId(initialPowerId);
        setExam(data);
        setAnswers([]);
        setResult(null);
        onClearInitialPower();
      })
      .catch(() => {
        if (active) onClearInitialPower();
      });
    return () => {
      active = false;
    };
  }, [initialPowerId, onClearInitialPower, api]);

  const submit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setExamError("");
    try {
      const data = await api("/examinations/submit", {
        method: "POST",
        body: JSON.stringify({ power_id: powerId, answers }),
      });
      setResult(data);
      setPowers(await api("/powers"));
      if (data.passed) {
        notify?.(
          data.bounty_awarded > 0
            ? `Examination passed! +฿${data.bounty_awarded} Bounty awarded.`
            : "Sealed power recovered successfully!",
          "success"
        );
      }
    } catch (err) {
      const msg = err?.message || "Submission failed.";
      setExamError(msg);
      notify?.(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const unclaimedPowers = useMemo(
    () => powers.filter(p => p.status === "locked" || p.status === "sealed"),
    [powers]
  );

  const visiblePowers = useMemo(() => {
    if (filterStatus === "all") return powers;
    return powers.filter(p => p.status === filterStatus);
  }, [powers, filterStatus]);

  const handleRandomTrial = () => {
    const pool = unclaimedPowers.length > 0 ? unclaimedPowers : powers;
    if (pool.length === 0) return;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    load(chosen.id);
  };

  return (
    <main className="content-page exam-page parchment-page">
      <div className="page-heading">
        <div>
          <small>MARINE HEADQUARTERS TRIAL · {powers.length} POWERS</small>
          <h1>Grand Line Examinations</h1>
        </div>
        <div className="df-heading-actions">
          {!exam && powers.length > 0 && (
            <button type="button" className="primary" onClick={handleRandomTrial}>
              <Compass size={14} /> Random Unclaimed Trial
            </button>
          )}
          <span className="archive-seal">OFFICIAL ASSESSMENT</span>
        </div>
      </div>

      {examError && <p className="df-equip-error">{examError}</p>}

      {!exam ? (
        <>
          <div className="df-class-tabs" role="tablist">
            {[
              { id: "all", label: `All (${powers.length})` },
              { id: "locked", label: `Locked (${powers.filter(p => p.status === "locked").length})` },
              { id: "sealed", label: `Sealed (${powers.filter(p => p.status === "sealed").length})` },
              { id: "unlocked", label: `Unlocked (${powers.filter(p => p.status === "unlocked").length})` },
            ].map(tabItem => (
              <button
                key={tabItem.id}
                type="button"
                role="tab"
                aria-selected={filterStatus === tabItem.id}
                className={`df-class-tab ${filterStatus === tabItem.id ? "active" : ""}`}
                onClick={() => setFilterStatus(tabItem.id)}
              >
                {tabItem.label}
              </button>
            ))}
          </div>

          <div className="exam-grid">
            {visiblePowers.map(power => (
              <button key={power.id} className="exam-card" onClick={() => load(power.id)}>
                <span>{power.category} · {power.rarity}</span>
                <strong>{power.name}</strong>
                <small>
                  {power.status === "locked"
                    ? "5 questions · Pass ≥ 60% (3/5) · +฿500"
                    : power.status === "sealed"
                    ? "Sealed — Pass exam to recover"
                    : "Unlocked — Retake practice trial"}
                </small>
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
        </>
      ) : result ? (
        <div className="quiz-result parchment-sheet">
          <div className={result.passed ? "result-icon pass" : "result-icon"}>
            {result.passed ? <Crown /> : <Anchor />}
          </div>
          <h2>{result.passed ? "Power Awakened!" : "Trial Incomplete"}</h2>
          <p>
            {result.correct} of {result.total} questions answered accurately (Pass threshold: 3/5 · 60%)
          </p>
          {result.passed && (
            <p className="exam-bounty-note">
              {result.bounty_awarded > 0
                ? `Bounty increased by +฿${result.bounty_awarded.toLocaleString()}!`
                : "Power status restored to Unlocked."}
            </p>
          )}
          <div className="score-ring">{Math.round(result.score)}%</div>
          <div className="result-actions">
            <button
              className="outline"
              onClick={() => {
                setExam(null);
                setResult(null);
              }}
            >
              All Examinations
            </button>
            {!result.passed && (
              <button className="primary" onClick={() => load(powerId)}>
                Retake Trial
              </button>
            )}
            {result.passed && (
              <button className="primary" onClick={() => setPage("inventory")}>
                Open Treasure Chest
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="quiz parchment-sheet">
          <div className="quiz-progress">
            <div className="quiz-top-row">
              <span>
                {exam.power?.name} · QUESTION {Math.min(answers.filter(a => a !== undefined).length + 1, exam.questions.length)} OF {exam.questions.length}
              </span>
              <button className="outline" onClick={() => setExam(null)}>
                Exit Trial
              </button>
            </div>
            <div>
              <i style={{ width: `${(answers.filter(a => a !== undefined).length / exam.questions.length) * 100}%` }} />
            </div>
          </div>
          {(() => {
            const currentIndex = answers.length < exam.questions.length ? answers.length : -1;
            const question = currentIndex >= 0 ? exam.questions[currentIndex] : null;
            return question ? (
              <motion.section
                key={question.id}
                className="question"
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <small>QUESTION {currentIndex + 1}</small>
                <h2>{question.question}</h2>
                <div className="options">
                  {question.options.map((option, optionIndex) => (
                    <button key={option} onClick={() => setAnswers(old => [...old, optionIndex])}>
                      <b>{String.fromCharCode(65 + optionIndex)}</b> <span>{option}</span>
                    </button>
                  ))}
                </div>
              </motion.section>
            ) : null;
          })()}
          {answers.filter(a => a !== undefined).length === exam.questions.length && (
            <button className="primary submit-exam" disabled={submitting} onClick={submit}>
              {submitting ? "Grading Examination..." : "Submit Official Examination"}
            </button>
          )}
        </div>
      )}
    </main>
  );
}

export function ProfilePage({ powers, api, onUserUpdate, notify }) {
  const [profile, setProfile] = useState(null);
  const [recentEvents, setRecentEvents] = useState([]);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftTitle, setDraftTitle] = useState("");
  const [draftAvatar, setDraftAvatar] = useState("navigator");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    api("/profile")
      .then(p => {
        setProfile(p);
        setDraftName(p.username || "");
        setDraftTitle(p.title || "");
        setDraftAvatar(p.avatar || "navigator");
      })
      .catch(() => {});
    api("/adventure")
      .then(events => setRecentEvents((events || []).slice(0, 8)))
      .catch(() => {});
  }, [api, powers]);

  const saveProfile = async () => {
    if (saving) return;
    if (!draftName.trim()) {
      setSaveError("Pirate name cannot be empty.");
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      const updated = await api("/profile", {
        method: "PATCH",
        body: JSON.stringify({
          username: draftName.trim(),
          title: draftTitle.trim() || "Rookie Navigator",
          avatar: draftAvatar,
        }),
      });
      setProfile(prev => ({ ...(prev || {}), ...updated }));
      onUserUpdate?.(updated);
      setEditing(false);
      notify?.("Wanted Poster updated!", "success");
    } catch (err) {
      const msg = err?.message || "Failed to update Wanted Poster.";
      setSaveError(msg);
      notify?.(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  const unlockedPowers = powers.filter(p => p.status !== "locked");
  const equippedPowers = powers.filter(p => p.equipped);
  const totalPowers = profile?.total_powers || powers.length || 18;
  const unlockedPct = Math.min(100, Math.round((unlockedPowers.length / Math.max(1, totalPowers)) * 100));
  const activeAvatar = PIRATE_AVATARS.find(a => a.id === (editing ? draftAvatar : profile?.avatar)) || PIRATE_AVATARS[0];
  const AvatarIcon = activeAvatar?.Icon || UserRound;
  const hakiMastery = profile?.haki_mastery || [];
  const examRecords = profile?.exam_records || [];
  const battleStats = profile?.battle_stats || { total_records: 0, duel_wins: 0, duel_losses: 0 };
  const achievements = profile?.achievements || [];

  return (
    <main className="content-page wanted-page">
      <div className="page-heading">
        <div>
          <small>WORLD GOVERNMENT DISPATCH</small>
          <h1>Pirate Wanted Poster &amp; Progression</h1>
        </div>
      </div>

      <article className="wanted-poster">
        <div className="wanted-banner">WANTED</div>
        <div className="wanted-sub">DEAD OR ALIVE</div>
        <div className="wanted-portrait">
          <AvatarIcon size={54} strokeWidth={1.4} />
          <span className="wanted-stamp">{unlockedPowers.length > 0 ? "AWAKENED" : "ROOKIE"}</span>
        </div>
        {editing ? (
          <div className="wanted-edit-form">
            {saveError && <p className="df-equip-error">{saveError}</p>}
            <input
              type="text"
              value={draftName}
              onChange={e => setDraftName(e.target.value)}
              placeholder="Pirate Name"
              aria-label="Pirate Name"
              maxLength={48}
            />
            <input
              type="text"
              value={draftTitle}
              onChange={e => setDraftTitle(e.target.value)}
              placeholder="Epithet / Title"
              aria-label="Epithet or Title"
              maxLength={64}
            />
            <div className="avatar-grid wanted-avatar-grid">
              {PIRATE_AVATARS.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={`avatar-choice ${draftAvatar === id ? "selected" : ""}`}
                  onClick={() => setDraftAvatar(id)}
                >
                  <Icon size={14} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
            <div className="wanted-edit-actions">
              <button type="button" className="primary" disabled={saving} onClick={saveProfile}>
                {saving ? "Saving..." : "Save Poster"}
              </button>
              <button
                type="button"
                className="outline"
                onClick={() => {
                  setEditing(false);
                  setSaveError("");
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <h2 className="wanted-name">{profile?.username || "Straw Voyager"}</h2>
            <p className="wanted-title">{profile?.title || "Rookie Navigator"}</p>
            <button type="button" className="outline wanted-edit-btn" onClick={() => setEditing(true)}>
              Edit Poster &amp; Emblem
            </button>
          </>
        )}
        <div className="wanted-bounty">
          <span>฿</span>
          <strong>{Number(profile?.bounty || 0).toLocaleString()}</strong>
          <small>-</small>
        </div>

        <div className="wanted-progression-bar">
          <div className="wanted-progression-head">
            <small>POWER MASTERY PROGRESS</small>
            <span>
              {unlockedPowers.length} / {totalPowers} Unlocked ({unlockedPct}%)
            </span>
          </div>
          <div className="wanted-progress-track">
            <div className="wanted-progress-fill" style={{ width: `${unlockedPct}%` }} />
          </div>
        </div>

        <div className="wanted-footer-stats wanted-stats-quad">
          <div>
            <small>UNLOCKED POWERS</small>
            <strong>{profile?.unlocked ?? unlockedPowers.length}</strong>
          </div>
          <div>
            <small>EXAMINATIONS</small>
            <strong>
              {profile?.passed_examinations ?? 0} / {profile?.examinations ?? 0}
            </strong>
          </div>
          <div>
            <small>ARENA RECORD</small>
            <strong>
              {battleStats.duel_wins}W · {battleStats.duel_losses}L
            </strong>
          </div>
          <div>
            <small>BATTLES LOGGED</small>
            <strong>{battleStats.total_records}</strong>
          </div>
        </div>

        <div className="wanted-powers">
          <small>EQUIPPED LOADOUT</small>
          {equippedPowers.length === 0 ? (
            <p className="wanted-empty-note">No Devil Fruit, Haki, or Style currently equipped.</p>
          ) : (
            <div className="wanted-chips">
              {equippedPowers.map(p => (
                <span key={p.id} className="equipped-chip">
                  {p.type === "haki" ? <Shield size={11} /> : p.type === "other" ? <Swords size={11} /> : <Sparkles size={11} />}{" "}
                  {p.name}
                </span>
              ))}
            </div>
          )}
        </div>

        {hakiMastery.length > 0 && (
          <div className="wanted-powers">
            <small>HAKI MASTERY TIERS</small>
            <div className="wanted-haki-grid">
              {hakiMastery.map(hm => (
                <div key={hm.id} className={`wanted-haki-pill ${hm.status} ${hm.equipped ? "equipped" : ""}`}>
                  <CheckCircle2 size={12} />
                  <span>{hm.name}</span>
                  <em>{hm.equipped ? "Equipped" : hm.status}</em>
                </div>
              ))}
            </div>
          </div>
        )}

        {achievements.some(a => a.unlocked) && (
          <div className="wanted-powers">
            <small>MILESTONE MEDALS ({achievements.filter(a => a.unlocked).length}/{achievements.length})</small>
            <div className="wanted-chips">
              {achievements.filter(a => a.unlocked).map(ach => (
                <span key={ach.id} className="equipped-chip">
                  <Award size={11} /> {ach.title}
                </span>
              ))}
            </div>
          </div>
        )}

        {examRecords.length > 0 && (
          <div className="wanted-powers">
            <small>RECENT EXAMINATION RECORDS</small>
            <ul className="wanted-adventure-list">
              {examRecords.slice(0, 5).map(rec => (
                <li key={rec.id}>
                  <strong>{rec.power_name}</strong>
                  <span>
                    {Math.round(rec.score)}% · {rec.passed ? "Passed" : "Incomplete"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="wanted-powers">
          <small>RECENT ADVENTURE LOG ({profile?.adventures ?? recentEvents.length})</small>
          {recentEvents.length === 0 ? (
            <p className="wanted-empty-note">Pass examinations, duel in the arena, and equip powers to log milestones.</p>
          ) : (
            <ul className="wanted-adventure-list">
              {recentEvents.map(ev => (
                <li key={ev.id}>
                  <strong>{ev.title}</strong>
                  <span>{ev.detail}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </article>
    </main>
  );
}

export function AdventurePage({ api }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api("/adventure")
      .then(data => {
        if (active) setEvents(data || []);
      })
      .catch(err => {
        if (active) setError(err?.message || "Could not load your Captain's Log.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api]);

  return (
    <main className="content-page journal-page parchment-page">
      <div className="page-heading">
        <div>
          <small>CAPTAIN&apos;S LOGBOOK</small>
          <h1>Adventure Journal</h1>
        </div>
        <span className="archive-seal">CHRONICLES</span>
      </div>

      {error && (
        <p className="df-equip-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="empty-state parchment-sheet">
          <CompassRose size={42} />
          <h2>Opening the Captain&apos;s Log...</h2>
          <p>Retrieving your voyage chronicle.</p>
        </div>
      ) : events.length === 0 ? (
        <div className="empty-state parchment-sheet">
          <CompassRose size={42} />
          <h2>The logbook pages are blank</h2>
          <p>Pass Marine examinations, awaken powers, and fight arena duels to record your voyage.</p>
        </div>
      ) : (
        <div className="journal-book parchment-sheet">
          {events.map(event => (
            <div className="journal-entry" key={event.id}>
              <div className="journal-marker">
                <CompassRose size={16} />
              </div>
              <div className="journal-body">
                <div className="journal-top">
                  <small>{event.type}</small>
                  <time>{new Date(event.created_at).toLocaleString()}</time>
                </div>
                <strong>{event.title}</strong>
                <p>{event.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
