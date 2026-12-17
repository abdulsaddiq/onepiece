import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  BookOpen,
  Compass,
  Eye,
  EyeOff,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { HakiIllustration } from "../assets/illustrations";
import { DEVIL_FRUITS } from "../data/devilFruits";
import {
  HAKI_ENCYCLOPEDIA,
  OTHER_POWERS_ENCYCLOPEDIA,
  OTHER_POWER_CATEGORIES,
} from "../data/worldPowers";
import DevilFruitArt from "./world/DevilFruitArt";

const FRUIT_FILTER_TABS = [
  "All",
  "Paramecia",
  "Special Paramecia",
  "Zoan",
  "Ancient Zoan",
  "Mythical Zoan",
  "Logia",
  "Artificial / SMILE",
];

export default function EncyclopediaView({
  powers,
  setPowers,
  showType,
  onOpenExam,
  onPowerAwaken,
  notify,
  api,
}) {
  const reduced = useReducedMotion();
  const isHaki = showType === "haki";

  // Devil Fruit Encyclopedia state — details open ONLY when a fruit is explicitly selected
  const [search, setSearch] = useState("");
  const [classification, setClassification] = useState("All");
  const [subClassification, setSubClassification] = useState("All");
  const [awakeningFilter, setAwakeningFilter] = useState("All");
  const [sortOrder, setSortOrder] = useState("default");
  const [showSpoilers, setShowSpoilers] = useState(false);
  const [revealedIds, setRevealedIds] = useState(() => new Set());
  const [selectedFruitId, setSelectedFruitId] = useState(null);
  const [equipBusy, setEquipBusy] = useState(false);
  const [equipError, setEquipError] = useState("");

  // Haki & World Powers state
  const [hakiSection, setHakiSection] = useState("haki"); // "haki" | "other"
  const [selectedHakiId, setSelectedHakiId] = useState("observation");
  const [otherCategory, setOtherCategory] = useState("All");
  const [selectedOtherId, setSelectedOtherId] = useState("rokushiki");

  useEffect(() => {
    const onKeyDown = e => {
      if (e.key === "Escape" && selectedFruitId) {
        setSelectedFruitId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedFruitId]);

  const powerMap = useMemo(() => {
    const map = new Map();
    powers.forEach(p => map.set(p.id, p));
    return map;
  }, [powers]);

  const subClassifications = useMemo(() => {
    const set = new Set(DEVIL_FRUITS.map(f => f.subClassification));
    return ["All", ...Array.from(set)];
  }, []);

  const filteredFruits = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = DEVIL_FRUITS.filter(fruit => {
      if (classification !== "All") {
        if (
          classification === "Special Paramecia" ||
          classification === "Ancient Zoan" ||
          classification === "Mythical Zoan"
        ) {
          if (fruit.subClassification !== classification) return false;
        } else if (fruit.classification !== classification) {
          return false;
        }
      }
      if (subClassification !== "All" && fruit.subClassification !== subClassification) return false;
      if (awakeningFilter !== "All" && fruit.awakeningStatus !== awakeningFilter) return false;
      if (!q) return true;
      const haystack = [
        fruit.name,
        fruit.japaneseName,
        fruit.classification,
        fruit.subClassification,
        fruit.description,
        ...fruit.knownUsers,
        ...fruit.formerUsers,
        ...fruit.abilities,
        ...fruit.notableTechniques,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    if (sortOrder === "az") {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortOrder === "za") {
      list = [...list].sort((a, b) => b.name.localeCompare(a.name));
    }
    return list;
  }, [search, classification, subClassification, awakeningFilter, sortOrder]);

  const selectedFruit = useMemo(
    () => (selectedFruitId ? DEVIL_FRUITS.find(f => f.id === selectedFruitId) || null : null),
    [selectedFruitId]
  );

  const lockedUnlockables = useMemo(
    () => powers.filter(p => p.status === "locked" || p.status === "sealed"),
    [powers]
  );

  const hasActiveFilters =
    search.trim() !== "" ||
    classification !== "All" ||
    subClassification !== "All" ||
    awakeningFilter !== "All" ||
    sortOrder !== "default";

  const clearFilters = () => {
    setSearch("");
    setClassification("All");
    setSubClassification("All");
    setAwakeningFilter("All");
    setSortOrder("default");
  };

  const toggleReveal = id => {
    setRevealedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const equip = async power => {
    if (equipBusy) return;
    setEquipBusy(true);
    setEquipError("");
    const willEquip = !power.equipped;
    try {
      await api("/powers/equip", {
        method: "POST",
        body: JSON.stringify({ power_id: power.id, equip: willEquip }),
      });
      const updated = await api("/powers");
      setPowers(updated);
      notify?.(
        willEquip ? `${power.name} equipped to your active loadout.` : `${power.name} unequipped.`,
        "success"
      );
      if (willEquip && onPowerAwaken) {
        onPowerAwaken(power);
      }
    } catch (err) {
      const msg = err?.message || "Could not update equipped power.";
      setEquipError(msg);
      notify?.(msg, "error");
    } finally {
      setEquipBusy(false);
    }
  };

  const startRandomTrial = typeFilter => {
    const pool = typeFilter
      ? lockedUnlockables.filter(p => p.type === typeFilter)
      : lockedUnlockables;
    const candidatePool = pool.length > 0 ? pool : lockedUnlockables;
    if (candidatePool.length === 0) {
      notify?.("All unlockable powers are already unlocked in your Vault!", "info");
      return;
    }
    const chosen = candidatePool[Math.floor(Math.random() * candidatePool.length)];
    onOpenExam?.(chosen.id);
  };

  if (isHaki) {
    const selectedHakiEntry =
      HAKI_ENCYCLOPEDIA.find(h => h.id === selectedHakiId) || HAKI_ENCYCLOPEDIA[0];
    const hakiProg = selectedHakiEntry.implemented ? powerMap.get(selectedHakiEntry.id) : null;
    const equippedHaki = powers.find(p => p.type === "haki" && p.equipped);

    const filteredOther =
      otherCategory === "All"
        ? OTHER_POWERS_ENCYCLOPEDIA
        : OTHER_POWERS_ENCYCLOPEDIA.filter(o => o.category === otherCategory);
    const selectedOther =
      filteredOther.find(o => o.id === selectedOtherId) || filteredOther[0] || OTHER_POWERS_ENCYCLOPEDIA[0];
    const otherProg = selectedOther && (selectedOther.implemented || selectedOther.unlockable) ? powerMap.get(selectedOther.id) : null;
    const equippedOther = powers.find(p => p.type === "other" && p.equipped);

    const hakiUnlockedCount = HAKI_ENCYCLOPEDIA.filter(entry => {
      const row = powerMap.get(entry.id);
      return row && row.status === "unlocked";
    }).length;

    return (
      <main className="content-page haki-sanctuary">
        <div className="page-heading">
          <div>
            <small>WILLPOWER DISCIPLINE · {hakiUnlockedCount}/{HAKI_ENCYCLOPEDIA.length} HAKI MASTERED</small>
            <h1>Haki &amp; World Powers</h1>
          </div>
          <div className="df-heading-actions">
            {onOpenExam && lockedUnlockables.some(p => p.type === "haki" || p.type === "other") && (
              <button
                type="button"
                className="outline"
                onClick={() => startRandomTrial(hakiSection === "haki" ? "haki" : "other")}
              >
                <Compass size={14} /> Random Trial
              </button>
            )}
            <div className="df-class-tabs" role="tablist" aria-label="Power System Section">
              <button
                type="button"
                role="tab"
                aria-selected={hakiSection === "haki"}
                className={`df-class-tab ${hakiSection === "haki" ? "active" : ""}`}
                onClick={() => setHakiSection("haki")}
              >
                Haki Disciplines ({HAKI_ENCYCLOPEDIA.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={hakiSection === "other"}
                className={`df-class-tab ${hakiSection === "other" ? "active" : ""}`}
                onClick={() => setHakiSection("other")}
              >
                World Styles ({OTHER_POWERS_ENCYCLOPEDIA.length})
              </button>
            </div>
          </div>
        </div>

        {hakiSection === "haki" ? (
          <>
            <div className="haki-scroll-grid">
              {HAKI_ENCYCLOPEDIA.map(entry => {
                const prog = entry.implemented ? powerMap.get(entry.id) : null;
                const isSelected = selectedHakiEntry.id === entry.id;
                return (
                  <motion.article
                    key={entry.id}
                    className={`haki-scroll-card haki-${entry.id} ${prog?.equipped ? "equipped" : ""} ${
                      isSelected ? "selected" : ""
                    }`}
                    whileHover={reduced ? undefined : { y: -3 }}
                    onClick={() => setSelectedHakiId(entry.id)}
                  >
                    <div className="haki-scroll-art">
                      <HakiIllustration id={entry.id} size={62} />
                    </div>
                    <div className="haki-scroll-meta">
                      <span className="df-plate-mini">{entry.tier} Haki</span>
                      <h3>{entry.name}</h3>
                      <span className="df-jp-name">{entry.japaneseName}</span>
                      {prog ? (
                        <span className={`df-prog-dot ${prog.equipped ? "equipped" : prog.status}`}>
                          {prog.equipped ? "Equipped" : prog.status}
                        </span>
                      ) : (
                        <span className="df-badge record-only">Encyclopedia Record</span>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </div>

            <motion.section
              key={selectedHakiEntry.id}
              className="df-detail-panel haki-detail-scroll"
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="df-detail-art">
                <HakiIllustration id={selectedHakiEntry.id} size={96} />
              </div>
              <div className="df-detail-body">
                <div className="df-detail-badges">
                  <span className="df-badge">{selectedHakiEntry.tier} Stage</span>
                  <span className="df-badge">{selectedHakiEntry.japaneseName}</span>
                  {hakiProg ? (
                    <em className={`status-pill ${hakiProg.status}`}>
                      {hakiProg.equipped ? "Equipped" : hakiProg.status}
                    </em>
                  ) : (
                    <span className="df-badge record-only">Encyclopedia Record</span>
                  )}
                </div>
                <h2>{selectedHakiEntry.name}</h2>
                <p className="df-desc">{selectedHakiEntry.description}</p>

                <div className="df-facts-grid">
                  <div>
                    <small>BASIC APPLICATIONS</small>
                    <ul>
                      {selectedHakiEntry.basicApplications.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <small>ADVANCED APPLICATIONS</small>
                    <ul>
                      {selectedHakiEntry.advancedApplications.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <small>BASIC VS ADVANCED DISTINCTION</small>
                    <p>{selectedHakiEntry.distinction}</p>
                  </div>
                  <div>
                    <small>KNOWN USERS</small>
                    <p>{selectedHakiEntry.knownUsers.join(", ")}</p>
                  </div>
                </div>

                {hakiProg && (
                  <div className="encyclopedia-actions">
                    {equipError && <p className="df-equip-error">{equipError}</p>}
                    {hakiProg.status === "locked" ? (
                      <button className="primary" onClick={() => onOpenExam(hakiProg.id)}>
                        Take Examination / Unlock
                      </button>
                    ) : hakiProg.status === "sealed" ? (
                      <button className="primary" onClick={() => onOpenExam(hakiProg.id)}>
                        Recover through Examination
                      </button>
                    ) : (
                      <button
                        className={hakiProg.equipped ? "outline" : "primary"}
                        disabled={equipBusy}
                        onClick={() => equip(hakiProg)}
                      >
                        {equipBusy
                          ? "Updating..."
                          : hakiProg.equipped
                          ? "Unequip Haki"
                          : equippedHaki && equippedHaki.id !== hakiProg.id
                          ? `Replace ${equippedHaki.name}`
                          : "Equip Haki"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </motion.section>
          </>
        ) : (
          <>
            <div className="df-class-tabs" role="tablist" aria-label="Other Power Categories">
              {OTHER_POWER_CATEGORIES.map(cat => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={otherCategory === cat}
                  className={`df-class-tab ${otherCategory === cat ? "active" : ""}`}
                  onClick={() => setOtherCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="haki-scroll-grid">
              {filteredOther.map(item => {
                const prog = item.implemented || item.unlockable ? powerMap.get(item.id) : null;
                return (
                  <motion.article
                    key={item.id}
                    className={`haki-scroll-card ${prog?.equipped ? "equipped" : ""} ${
                      selectedOther.id === item.id ? "selected" : ""
                    }`}
                    whileHover={reduced ? undefined : { y: -3 }}
                    onClick={() => setSelectedOtherId(item.id)}
                  >
                    <div className="haki-scroll-meta">
                      <span className="df-plate-mini">{item.category}</span>
                      <h3>{item.name}</h3>
                      {prog ? (
                        <span className={`df-prog-dot ${prog.equipped ? "equipped" : prog.status}`}>
                          {prog.equipped ? "Equipped" : prog.status}
                        </span>
                      ) : (
                        <span className="df-badge record-only">Encyclopedia Record</span>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </div>

            {selectedOther && (
              <motion.section
                key={selectedOther.id}
                className="df-detail-panel haki-detail-scroll"
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <div className="df-detail-body">
                  <div className="df-detail-badges">
                    <span className="df-badge">{selectedOther.category}</span>
                    {otherProg ? (
                      <em className={`status-pill ${otherProg.status}`}>
                        {otherProg.equipped ? "Equipped" : otherProg.status}
                      </em>
                    ) : (
                      <span className="df-badge record-only">Encyclopedia Record</span>
                    )}
                  </div>
                  <h2>{selectedOther.name}</h2>
                  <p className="df-desc">{selectedOther.description}</p>
                  <div className="df-facts-grid">
                    <div>
                      <small>TECHNIQUES &amp; TRAITS</small>
                      <ul>
                        {selectedOther.techniques.map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <small>KNOWN PRACTITIONERS</small>
                      <p>{selectedOther.knownUsers.join(", ")}</p>
                    </div>
                  </div>
                  {otherProg && (
                    <div className="encyclopedia-actions">
                      {equipError && <p className="df-equip-error">{equipError}</p>}
                      {otherProg.status === "locked" ? (
                        <button className="primary" onClick={() => onOpenExam(otherProg.id)}>
                          Take Examination / Unlock
                        </button>
                      ) : otherProg.status === "sealed" ? (
                        <button className="primary" onClick={() => onOpenExam(otherProg.id)}>
                          Recover through Examination
                        </button>
                      ) : (
                        <button
                          className={otherProg.equipped ? "outline" : "primary"}
                          disabled={equipBusy}
                          onClick={() => equip(otherProg)}
                        >
                          {equipBusy
                            ? "Updating..."
                            : otherProg.equipped
                            ? "Unequip Fighting Style"
                            : equippedOther && equippedOther.id !== otherProg.id
                            ? `Replace ${equippedOther.name}`
                            : "Equip Fighting Style"}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </motion.section>
            )}
          </>
        )}
      </main>
    );
  }

  const progressionPower = selectedFruit ? powerMap.get(selectedFruit.id) : null;
  const equippedFruit = powers.find(p => p.type === "devil_fruit" && p.equipped);
  const isSpoilerGated =
    selectedFruit?.spoilerLevel === "major" && !showSpoilers && !revealedIds.has(selectedFruit.id);

  return (
    <main className="content-page parchment-page df-encyclopedia">
      <div className="page-heading">
        <div>
          <small>ANCIENT ARCHIVES · CANON COMPENDIUM</small>
          <h1>Devil Fruit Encyclopedia</h1>
        </div>
        <div className="df-heading-actions">
          {onOpenExam && lockedUnlockables.some(p => p.type === "devil_fruit") && (
            <button
              type="button"
              className="outline"
              onClick={() => startRandomTrial("devil_fruit")}
              title="Launch a random Devil Fruit examination"
            >
              <Compass size={14} /> Random Fruit Trial
            </button>
          )}
          <button
            type="button"
            className={`df-spoiler-toggle ${showSpoilers ? "active" : ""}`}
            onClick={() => setShowSpoilers(s => !s)}
          >
            {showSpoilers ? <Eye size={14} /> : <EyeOff size={14} />}
            <span>{showSpoilers ? "Major Spoilers Shown" : "Hide Major Spoilers"}</span>
          </button>
          <span className="archive-seal">{DEVIL_FRUITS.length} CANON FRUITS</span>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <section className="df-toolbar" aria-label="Encyclopedia Search and Filters">
        <div className="df-search-box">
          <Search size={16} />
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search fruit name, user (e.g. Luffy, Kaido, Katakuri), or ability..."
            aria-label="Search Devil Fruits"
          />
        </div>

        <div className="df-class-tabs" role="tablist" aria-label="Classification filter">
          {FRUIT_FILTER_TABS.map(cls => (
            <button
              key={cls}
              type="button"
              role="tab"
              aria-selected={classification === cls}
              className={`df-class-tab ${classification === cls ? "active" : ""}`}
              onClick={() => setClassification(cls)}
            >
              {cls}
            </button>
          ))}
        </div>

        <div className="df-select-row">
          <select
            value={subClassification}
            onChange={e => setSubClassification(e.target.value)}
            aria-label="Subclassification filter"
          >
            {subClassifications.map(sub => (
              <option key={sub} value={sub}>
                {sub === "All" ? "All Subclassifications" : sub}
              </option>
            ))}
          </select>

          <select
            value={awakeningFilter}
            onChange={e => setAwakeningFilter(e.target.value)}
            aria-label="Awakening status filter"
          >
            <option value="All">All Awakening States</option>
            <option value="Confirmed">Awakening Confirmed</option>
            <option value="Unconfirmed">Awakening Unconfirmed</option>
          </select>

          <select
            value={sortOrder}
            onChange={e => setSortOrder(e.target.value)}
            aria-label="Sort order"
          >
            <option value="default">Canon Order</option>
            <option value="az">Name (A–Z)</option>
            <option value="za">Name (Z–A)</option>
          </select>

          <span className="df-result-count">
            {filteredFruits.length} of {DEVIL_FRUITS.length}
          </span>

          {hasActiveFilters && (
            <button type="button" className="df-clear-btn" onClick={clearFilters}>
              <RotateCcw size={13} /> Clear
            </button>
          )}
        </div>
      </section>

      {/* Fruit Details Panel — shown ONLY when user selects a fruit */}
      {selectedFruit && (
        <motion.section
          key={selectedFruit.id}
          className={`df-detail-panel class-${selectedFruit.classification.toLowerCase().replace(/[^a-z]+/g, "-")}`}
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <button
            type="button"
            className="df-collapse-btn"
            onClick={() => setSelectedFruitId(null)}
            title="Close Devil Fruit entry (Esc)"
          >
            <X size={15} />
            <span>Close Dossier</span>
          </button>

          <div className="df-detail-art">
            <div className="df-detail-plate">
              <DevilFruitArt id={selectedFruit.id} size={112} bitten={Boolean(progressionPower?.equipped)} />
            </div>
            <span className="df-brass-plate">{selectedFruit.classification}</span>
          </div>

          <div className="df-detail-body">
            <div className="df-detail-badges">
              <span className="df-badge">{selectedFruit.subClassification}</span>
              <span className={`df-badge ${selectedFruit.awakeningStatus === "Confirmed" ? "awakened" : ""}`}>
                <Sparkles size={12} /> Awakening: {selectedFruit.awakeningStatus}
              </span>
              <span className="df-badge">{selectedFruit.firstAppearance}</span>
              {progressionPower ? (
                <em className={`status-pill ${progressionPower.status}`}>
                  {progressionPower.equipped ? "Equipped" : progressionPower.status}
                </em>
              ) : (
                <span className="df-badge record-only">
                  <BookOpen size={12} /> Encyclopedia Record
                </span>
              )}
            </div>

            <h2>{selectedFruit.name}</h2>
            <p className="df-jp-name">{selectedFruit.japaneseName}</p>
            <p className="df-desc">{selectedFruit.description}</p>

            <div className="df-facts-grid">
              <div>
                <small>PHYSICAL APPEARANCE</small>
                <p>{selectedFruit.appearance}</p>
              </div>
              <div>
                <small>KNOWN USERS</small>
                <p>
                  <strong>Current:</strong>{" "}
                  {selectedFruit.knownUsers.length ? selectedFruit.knownUsers.join(", ") : "None / Unknown"}
                  {selectedFruit.formerUsers.length > 0 && (
                    <>
                      <br />
                      <strong>Former:</strong> {selectedFruit.formerUsers.join(", ")}
                    </>
                  )}
                </p>
              </div>
              <div>
                <small>CORE ABILITIES</small>
                <ul>
                  {selectedFruit.abilities.map((ab, i) => (
                    <li key={i}>{ab}</li>
                  ))}
                </ul>
              </div>
              <div>
                <small>LIMITATIONS &amp; WEAKNESSES</small>
                <ul>
                  {selectedFruit.limitations.map((lim, i) => (
                    <li key={i}>{lim}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="df-techniques-row">
              <small>NOTABLE TECHNIQUES:</small>
              {selectedFruit.notableTechniques.length > 0 ? (
                selectedFruit.notableTechniques.map(t => (
                  <span key={t} className="df-tech-chip">
                    {t}
                  </span>
                ))
              ) : (
                <span className="df-card-sub">No named canon techniques documented.</span>
              )}
            </div>

            <div className="df-awakening-box">
              <small>AWAKENING ARCHIVE</small>
              {isSpoilerGated ? (
                <div className="df-spoiler-gate">
                  <span>
                    <AlertTriangle size={14} /> Major story spoiler hidden.
                  </span>
                  <button type="button" className="outline" onClick={() => toggleReveal(selectedFruit.id)}>
                    Reveal Spoiler Details
                  </button>
                </div>
              ) : (
                <p>{selectedFruit.awakeningDescription}</p>
              )}
            </div>

            {progressionPower && (
              <div className="encyclopedia-actions">
                {equipError && <p className="df-equip-error">{equipError}</p>}
                {progressionPower.status === "locked" ? (
                  <button className="primary" onClick={() => onOpenExam(progressionPower.id)}>
                    Take Examination / Unlock
                  </button>
                ) : progressionPower.status === "sealed" ? (
                  <button className="primary" onClick={() => onOpenExam(progressionPower.id)}>
                    Recover through Examination
                  </button>
                ) : (
                  <button
                    className={progressionPower.equipped ? "outline" : "primary"}
                    disabled={equipBusy}
                    onClick={() => equip(progressionPower)}
                  >
                    {equipBusy
                      ? "Updating..."
                      : progressionPower.equipped
                      ? "Unequip Fruit"
                      : equippedFruit && equippedFruit.id !== progressionPower.id
                      ? `Replace ${equippedFruit.name}`
                      : "Equip Fruit"}
                  </button>
                )}
              </div>
            )}
          </div>
        </motion.section>
      )}

      {!selectedFruit && (
        <p className="df-select-hint">
          Select any Devil Fruit plate below to inspect its canon abilities, users, limitations, or unlock examination.
        </p>
      )}

      {/* Fruit Collection Grid */}
      {filteredFruits.length === 0 ? (
        <div className="df-empty-state">
          <p>No Devil Fruits match your current search or filters.</p>
          <button type="button" className="outline" onClick={clearFilters}>
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="df-plate-grid">
          {filteredFruits.map(fruit => {
            const isSelected = selectedFruit?.id === fruit.id;
            const prog = powerMap.get(fruit.id);
            const isBitten = Boolean(prog?.equipped);
            return (
              <motion.article
                key={fruit.id}
                className={`df-serving-plate class-${fruit.classification.toLowerCase().replace(/[^a-z]+/g, "-")} ${
                  isSelected ? "selected" : ""
                } ${isBitten ? "is-equipped" : ""}`}
                whileHover={reduced ? undefined : { y: -4 }}
                whileTap={reduced ? undefined : { scale: 0.98 }}
                onClick={() => setSelectedFruitId(prev => (prev === fruit.id ? null : fruit.id))}
              >
                <div className="df-plate-dish">
                  <div className="df-plate-inner">
                    <DevilFruitArt id={fruit.id} size={72} bitten={isBitten} />
                  </div>
                  {prog && (
                    <span className={`df-prog-dot ${prog.equipped ? "equipped" : prog.status}`}>
                      {prog.equipped ? "Equipped" : prog.status}
                    </span>
                  )}
                </div>
                <div className="df-plate-nameplate">
                  <h3>{fruit.name}</h3>
                  <span className="df-plate-mini">{fruit.subClassification || fruit.classification}</span>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </main>
  );
}
