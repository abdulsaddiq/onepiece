import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Compass, Lock, RotateCcw, Shield, Sparkles, Swords, X, Zap } from "lucide-react";
import { HakiIllustration } from "../../assets/illustrations";
import DevilFruitArt from "./DevilFruitArt";

const POWER_CATEGORIES = [
  { id: "devil_fruit", label: "Devil Fruits", icon: Sparkles },
  { id: "haki", label: "Haki", icon: Shield },
  { id: "other", label: "Fighting Styles", icon: Zap },
  { id: "technique", label: "Special Techniques", icon: Swords },
];

export const POWER_ABILITIES = {
  gomu: [{ id: "rubber-creativity", label: "Rubber Creativity" }],
  mera: [{ id: "flame-drive", label: "Flame Drive" }],
  ope: [{ id: "room", label: "ROOM" }],
  hana: [{ id: "mil-fleur-synthesis", label: "Mil Fleur Synthesis" }],
  mochi: [{ id: "mochi-adaptation", label: "Mochi Adaptation" }],
  pika: [{ id: "lightspeed-brief", label: "Lightspeed Brief" }],
  hie: [{ id: "ice-age-containment", label: "Ice Age Containment" }],
  tori_phoenix: [{ id: "phoenix-recovery", label: "Phoenix Recovery" }],
  gura: [{ id: "quake-breakthrough", label: "Quake Breakthrough" }],
  yami: [{ id: "dark-void-audit", label: "Dark Void Audit" }],
  observation: [
    { id: "future-sight", label: "Future Sight" },
    { id: "presence-detection", label: "Presence Detection" },
  ],
  advanced_observation: [{ id: "precognitive-forecast", label: "Precognitive Forecast" }],
  armament: [
    { id: "hardening", label: "Hardening" },
    { id: "internal-destruction", label: "Internal Destruction" },
  ],
  advanced_armament: [{ id: "ryuo-root-cause", label: "Ryuo Root Cause" }],
  conquerors: [{ id: "willpower-command", label: "Willpower Command" }],
  advanced_conquerors: [{ id: "conquerors-coating", label: "Conqueror's Coating" }],
  rokushiki: [{ id: "six-powers-breakdown", label: "Six Powers Breakdown" }],
  fishman_karate: [{ id: "water-shockwave", label: "Water Shockwave" }],
};

export default function PowerSelectorPanel({
  powers = [],
  setPowers,
  api,
  activeAbility,
  onAbilityChange,
  onOpenExam,
  onPowerAwaken,
  mobileOpen = false,
  onCloseMobile,
}) {
  const reduced = useReducedMotion();
  const [busyId, setBusyId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const availableCategories = useMemo(
    () => POWER_CATEGORIES.filter(cat => powers.some(p => p.type === cat.id)),
    [powers]
  );

  const [activeCat, setActiveCat] = useState("devil_fruit");
  const currentCat = availableCategories.some(c => c.id === activeCat)
    ? activeCat
    : availableCategories[0]?.id || "devil_fruit";

  const categoryPowers = useMemo(
    () => powers.filter(p => p.type === currentCat),
    [powers, currentCat]
  );

  const lockedOrSealed = useMemo(
    () => powers.filter(p => p.status === "locked" || p.status === "sealed"),
    [powers]
  );

  const selectedFruit = powers.find(p => p.type === "devil_fruit" && p.equipped);
  const selectedHaki = powers.find(p => p.type === "haki" && p.equipped);
  const selectedOther = powers.find(p => p.type === "other" && p.equipped);

  const availableAbilities = useMemo(() => {
    const list = [];
    if (selectedFruit && POWER_ABILITIES[selectedFruit.id]) {
      list.push(...POWER_ABILITIES[selectedFruit.id]);
    }
    if (selectedHaki && POWER_ABILITIES[selectedHaki.id]) {
      list.push(...POWER_ABILITIES[selectedHaki.id]);
    }
    if (selectedOther && POWER_ABILITIES[selectedOther.id]) {
      list.push(...POWER_ABILITIES[selectedOther.id]);
    }
    return list;
  }, [selectedFruit, selectedHaki, selectedOther]);

  const handleTogglePower = async power => {
    if (power.status === "locked" || power.status === "sealed" || busyId) return;
    const willEquip = !power.equipped;
    setBusyId(power.id);
    setErrorMsg("");
    try {
      await api("/powers/equip", {
        method: "POST",
        body: JSON.stringify({ power_id: power.id, equip: willEquip }),
      });
      const updated = await api("/powers");
      setPowers?.(updated);
      if (!willEquip && activeAbility && POWER_ABILITIES[power.id]?.some(a => a.id === activeAbility)) {
        onAbilityChange?.(null);
      }
      if (willEquip && onPowerAwaken) {
        onPowerAwaken(power);
      }
    } catch (err) {
      setErrorMsg(err?.message || "Could not update equipped power.");
    } finally {
      setBusyId(null);
    }
  };

  const handleClearLoadout = async () => {
    if (busyId) return;
    setBusyId("clear");
    setErrorMsg("");
    try {
      for (const equippedItem of [selectedFruit, selectedHaki, selectedOther].filter(Boolean)) {
        await api("/powers/equip", {
          method: "POST",
          body: JSON.stringify({ power_id: equippedItem.id, equip: false }),
        });
      }
      const updated = await api("/powers");
      setPowers?.(updated);
      onAbilityChange?.(null);
    } catch (err) {
      setErrorMsg(err?.message || "Could not clear loadout.");
    } finally {
      setBusyId(null);
    }
  };

  const handleRandomTrial = () => {
    if (!onOpenExam || lockedOrSealed.length === 0) return;
    const candidate = lockedOrSealed[Math.floor(Math.random() * lockedOrSealed.length)];
    onOpenExam(candidate.id);
  };

  return (
    <aside
      className={`power-selector-board ${mobileOpen ? "mobile-open" : ""}`}
      aria-label="Captain's Power Selection Board"
    >
      <div className="ps-board-header">
        <div>
          <small>CAPTAIN'S LOADOUT</small>
          <strong>Power Selection</strong>
        </div>
        <div className="ps-header-actions">
          {onOpenExam && lockedOrSealed.length > 0 && (
            <button
              type="button"
              className="ps-random-trial-btn"
              onClick={handleRandomTrial}
              title="Open a random locked or sealed power examination"
            >
              <Compass size={13} />
              <span>Random Trial</span>
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              className="ps-mobile-close"
              onClick={onCloseMobile}
              aria-label="Close power panel"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Data-driven Category Tabs */}
      <div className="ps-category-tabs" role="tablist" aria-label="Power Categories">
        {availableCategories.map(cat => {
          const Icon = cat.icon;
          const active = currentCat === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`ps-cat-tab ${active ? "active" : ""}`}
              onClick={() => setActiveCat(cat.id)}
            >
              <Icon size={13} />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Power List */}
      {errorMsg && (
        <div className="ps-error-banner" role="alert">
          {errorMsg}
        </div>
      )}
      <div className="ps-power-list">
        {categoryPowers.map(power => {
          const isLocked = power.status === "locked";
          const isSealed = power.status === "sealed";
          const isEquipped = Boolean(power.equipped);
          const isBusy = busyId === power.id;

          return (
            <motion.div
              key={power.id}
              className={`ps-power-item ${isEquipped ? "selected" : ""} ${isLocked || isSealed ? "locked" : ""}`}
              whileTap={reduced || isLocked || isSealed ? undefined : { scale: 0.98 }}
            >
              <button
                type="button"
                className="ps-power-btn"
                disabled={isLocked || isSealed || isBusy}
                onClick={() => handleTogglePower(power)}
                aria-pressed={isEquipped}
              >
                <div className="ps-power-icon">
                  {power.type === "devil_fruit" ? (
                    <DevilFruitArt id={power.id} size={36} bitten={isEquipped} />
                  ) : (
                    <HakiIllustration id={power.id} size={34} />
                  )}
                </div>
                <div className="ps-power-meta">
                  <span className="ps-power-name">{power.name}</span>
                  <span className={`ps-state-tag ${isEquipped ? "equipped" : power.status}`}>
                    {isEquipped ? "Selected · Equipped" : isLocked ? "Locked" : isSealed ? "Sealed" : "Unlocked"}
                  </span>
                </div>
              </button>

              {(isLocked || isSealed) && onOpenExam && (
                <button
                  type="button"
                  className="ps-exam-link"
                  onClick={() => onOpenExam(power.id)}
                  title={isSealed ? "Recover by Exam" : "Take Examination"}
                >
                  <Lock size={12} />
                  <span>{isSealed ? "Recover" : "Exam"}</span>
                </button>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Active Loadout & Combination Stage */}
      <div className="ps-combination-box">
        <div className="ps-combo-header">
          <span>ACTIVE CONFIGURATION</span>
          {(selectedFruit || selectedHaki || selectedOther) && (
            <button type="button" className="ps-clear-btn" onClick={handleClearLoadout} title="Clear selection">
              <RotateCcw size={11} /> Clear
            </button>
          )}
        </div>

        <div className={`ps-combo-stage ${selectedFruit && selectedHaki ? "combined" : ""}`}>
          <AnimatePresence mode="popLayout">
            {selectedFruit ? (
              <motion.div
                key={`f-${selectedFruit.id}`}
                className={`ps-combo-node fruit-${selectedFruit.id}`}
                initial={reduced ? false : { x: -24, scale: 0.7, opacity: 0 }}
                animate={{ x: 0, scale: 1, opacity: 1 }}
                exit={reduced ? { opacity: 0 } : { x: -20, scale: 0.7, opacity: 0 }}
                transition={{ type: "spring", stiffness: 280, damping: 18 }}
              >
                <DevilFruitArt id={selectedFruit.id} size={32} bitten />
              </motion.div>
            ) : (
              <div className="ps-combo-empty">No Fruit</div>
            )}
          </AnimatePresence>

          <motion.div
            className="ps-combo-core"
            animate={
              reduced
                ? undefined
                : selectedFruit && selectedHaki
                ? { scale: [0.9, 1.12, 1], rotate: [0, 8, -8, 0] }
                : { scale: 1 }
            }
            transition={{ duration: 0.55 }}
          >
            {selectedFruit && selectedHaki ? <Sparkles size={16} /> : <span>+</span>}
          </motion.div>

          <AnimatePresence mode="popLayout">
            {selectedHaki ? (
              <motion.div
                key={`h-${selectedHaki.id}`}
                className={`ps-combo-node haki-${selectedHaki.id}`}
                initial={reduced ? false : { x: 24, scale: 0.7, opacity: 0 }}
                animate={{ x: 0, scale: 1, opacity: 1 }}
                exit={reduced ? { opacity: 0 } : { x: 20, scale: 0.7, opacity: 0 }}
                transition={{ type: "spring", stiffness: 280, damping: 18 }}
              >
                <HakiIllustration id={selectedHaki.id} size={30} />
              </motion.div>
            ) : (
              <div className="ps-combo-empty">No Haki</div>
            )}
          </AnimatePresence>
        </div>

        {selectedOther && (
          <div className="ps-style-active-chip">
            <HakiIllustration id={selectedOther.id} size={20} />
            <span>Style: <strong>{selectedOther.name}</strong></span>
          </div>
        )}

        {/* Functional Abilities */}
        {availableAbilities.length > 0 && (
          <div className="ps-abilities-section">
            <small>TECHNIQUE (NEXT RESPONSE)</small>
            <div className="ps-abilities-grid">
              {availableAbilities.map(ab => {
                const active = activeAbility === ab.id;
                return (
                  <button
                    key={ab.id}
                    type="button"
                    className={`ps-ability-pill ${active ? "active" : ""}`}
                    onClick={() => onAbilityChange?.(active ? null : ab.id)}
                  >
                    {ab.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
