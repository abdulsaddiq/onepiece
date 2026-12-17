import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Crown,
  Eye,
  Flame,
  HeartPulse,
  History,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trash2,
} from "lucide-react";
import { CHARACTERS } from "../data/charactersAndCrews";
import CharacterPortrait from "./world/CharacterPortrait";

const DIFFICULTIES = [
  { id: "grand_line", label: "Grand Line (110 HP · +฿300)" },
  { id: "new_world", label: "New World (150 HP · +฿500)" },
  { id: "emperor_clash", label: "Emperor Clash (195 HP · +฿850)" },
];

export default function BecomePirateView({ powers = [], api, onBountyChange, notify }) {
  const reduced = useReducedMotion();
  const [arenaMode, setArenaMode] = useState("duel"); // "duel" | "analyst"

  // Search filters across all canon characters
  const [f1Search, setF1Search] = useState("");
  const [f2Search, setF2Search] = useState("");
  const [fighter1Id, setFighter1Id] = useState("luffy");
  const [fighter2Id, setFighter2Id] = useState("kaidou");

  // Interactive Turn-Based Duel state
  const [difficulty, setDifficulty] = useState("grand_line");
  const [duel, setDuel] = useState(null);
  const [duelBusy, setDuelBusy] = useState(false);

  // Matchup Analyst state
  const [f1Custom, setF1Custom] = useState([]);
  const [f2Custom, setF2Custom] = useState([]);
  const [conditions, setConditions] = useState("Standard Grand Line Duel");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);

  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const unlockedPowers = powers.filter(p => p.status === "unlocked");
  const equippedPowers = powers.filter(p => p.equipped);
  const hasEquippedFruit = equippedPowers.some(p => p.type === "devil_fruit");
  const hasEquippedHaki = equippedPowers.some(p => p.type === "haki");

  useEffect(() => {
    api("/battles")
      .then(setHistory)
      .catch(() => {});
  }, [api]);

  const f1List = useMemo(() => {
    const q = f1Search.trim().toLowerCase();
    if (!q) return CHARACTERS;
    const filtered = CHARACTERS.filter(c =>
      [c.name, c.epithet, c.category].join(" ").toLowerCase().includes(q)
    );
    return filtered.length > 0 ? filtered : CHARACTERS;
  }, [f1Search]);

  const f2List = useMemo(() => {
    const q = f2Search.trim().toLowerCase();
    if (!q) return CHARACTERS;
    const filtered = CHARACTERS.filter(c =>
      [c.name, c.epithet, c.category].join(" ").toLowerCase().includes(q)
    );
    return filtered.length > 0 ? filtered : CHARACTERS;
  }, [f2Search]);

  const f1 = CHARACTERS.find(c => c.id === fighter1Id) || CHARACTERS[0];
  const f2 = CHARACTERS.find(c => c.id === fighter2Id) || CHARACTERS[1];

  const startInteractiveDuel = async () => {
    if (duelBusy) return;
    setDuelBusy(true);
    setError("");
    try {
      const started = await api("/battles/duel/start", {
        method: "POST",
        body: JSON.stringify({
          player_fighter: f1.name,
          opponent_fighter: f2.name,
          difficulty,
        }),
      });
      setDuel(started);
      notify?.(`Duel began: ${f1.name} vs ${f2.name}!`, "info");
    } catch (err) {
      const msg = err?.message || "Could not start interactive duel.";
      setError(msg);
      notify?.(msg, "error");
    } finally {
      setDuelBusy(false);
    }
  };

  const executeDuelTurn = async action => {
    if (!duel || duel.status !== "active" || duelBusy) return;
    setDuelBusy(true);
    setError("");
    try {
      const updated = await api(`/battles/duel/${duel.id}/turn`, {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      setDuel(updated);
      if (updated.status !== "active") {
        const updatedHist = await api("/battles");
        setHistory(updatedHist);
        if (updated.user_bounty !== undefined) {
          onBountyChange?.(updated.user_bounty);
        }
        if (updated.status === "victory") {
          notify?.(`Victory! Earned +฿${Number(updated.bounty_awarded || 0).toLocaleString()} Bounty!`, "success");
        } else {
          notify?.("Defeated in the Arena. Recover and challenge again!", "info");
        }
      }
    } catch (err) {
      const msg = err?.message || "Combat turn failed.";
      setError(msg);
      notify?.(msg, "error");
    } finally {
      setDuelBusy(false);
    }
  };

  const toggleCustom = (side, powerId) => {
    const setter = side === 1 ? setF1Custom : setF2Custom;
    setter(prev => (prev.includes(powerId) ? prev.filter(id => id !== powerId) : [...prev, powerId]));
  };

  const resetToCanon = () => {
    setF1Custom([]);
    setF2Custom([]);
    setConditions("Standard Grand Line Duel");
  };

  const deleteBattle = async id => {
    try {
      await api(`/battles/${id}`, { method: "DELETE" });
      setHistory(h => h.filter(item => item.id !== id));
      if (result?.id === id) setResult(null);
      setConfirmDeleteId(null);
      notify?.("Battle record removed.", "info");
    } catch (err) {
      notify?.(err?.message || "Could not delete battle record.", "error");
    }
  };

  const startBattleAnalysis = async () => {
    if (running) return;
    setRunning(true);
    setError("");
    try {
      const res = await api("/battle", {
        method: "POST",
        body: JSON.stringify({
          fighter_1: f1.name,
          fighter_2: f2.name,
          fighter_1_canon: [f1.devilFruit, ...f1.haki, f1.fightingStyle].filter(x => x && x !== "None"),
          fighter_2_canon: [f2.devilFruit, ...f2.haki, f2.fightingStyle].filter(x => x && x !== "None"),
          fighter_1_custom: f1Custom,
          fighter_2_custom: f2Custom,
          conditions,
        }),
      });
      setResult(res);
      const updated = await api("/battles");
      setHistory(updated);
      notify?.("Matchup analysis complete!", "success");
    } catch (err) {
      const msg = err?.message || "Battle simulation failed. Check your configured AI provider.";
      setError(msg);
      notify?.(msg, "error");
    } finally {
      setRunning(false);
    }
  };

  return (
    <main className="content-page parchment-page battle-arena-page">
      <div className="page-heading">
        <div>
          <small>GRAND LINE COMBAT COLLOSSEUM</small>
          <h1>Become a Pirate — Battle Arena</h1>
        </div>
        <div className="df-heading-actions">
          <div className="df-class-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={arenaMode === "duel"}
              className={`df-class-tab ${arenaMode === "duel" ? "active" : ""}`}
              onClick={() => setArenaMode("duel")}
            >
              <Swords size={14} /> Turn-Based Duel
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={arenaMode === "analyst"}
              className={`df-class-tab ${arenaMode === "analyst" ? "active" : ""}`}
              onClick={() => setArenaMode("analyst")}
            >
              <Sparkles size={14} /> AI Matchup Analyst
            </button>
          </div>
        </div>
      </div>

      {/* Duel Ground Arena */}
      <section className="duel-arena-stage">
        <div className="duel-pedestal left">
          <CharacterPortrait id={f1.id} size={84} />
          <strong>{f1.name}</strong>
          <span>{f1.bounty || "Unissued"}</span>
        </div>
        <div className="duel-vs-crest" aria-hidden="true">
          <Swords size={22} />
          <span>VS</span>
        </div>
        <div className="duel-pedestal right">
          <CharacterPortrait id={f2.id} size={84} />
          <strong>{f2.name}</strong>
          <span>{f2.bounty || "Unissued"}</span>
        </div>
      </section>

      {/* Fighter Selection Cards */}
      <section className="battle-setup-grid">
        {[
          {
            side: 1,
            label: arenaMode === "duel" ? "YOUR CHAMPION" : "FIGHTER 1",
            fighter: f1,
            fighterId: fighter1Id,
            setFighterId: setFighter1Id,
            searchVal: f1Search,
            setSearchVal: setF1Search,
            list: f1List,
            custom: f1Custom,
          },
          {
            side: 2,
            label: arenaMode === "duel" ? "OPPONENT" : "FIGHTER 2",
            fighter: f2,
            fighterId: fighter2Id,
            setFighterId: setFighter2Id,
            searchVal: f2Search,
            setSearchVal: setF2Search,
            list: f2List,
            custom: f2Custom,
          },
        ].map(({ side, label, fighter, fighterId, setFighterId, searchVal, setSearchVal, list, custom }) => (
          <div key={side} className="battle-fighter-card">
            <div className="battle-fighter-head">
              <small>{label}</small>
              <div className="battle-search-select">
                <div className="battle-mini-search">
                  <Search size={13} />
                  <input
                    type="search"
                    value={searchVal}
                    onChange={e => setSearchVal(e.target.value)}
                    placeholder={`Filter ${CHARACTERS.length} characters...`}
                    aria-label={`Filter Fighter ${side}`}
                  />
                </div>
                <select
                  value={fighterId}
                  onChange={e => setFighterId(e.target.value)}
                  aria-label={`Select Fighter ${side}`}
                >
                  {list.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.epithet})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <h3>{fighter.name}</h3>
            <p className="df-card-sub">
              {fighter.role} · {fighter.bounty}
            </p>
            <div className="battle-canon-box">
              <small>CANON PROFILE</small>
              <p>
                <strong>Fruit:</strong> {fighter.devilFruit}
                <br />
                <strong>Haki:</strong> {fighter.haki.join(", ")}
                <br />
                <strong>Style:</strong> {fighter.fightingStyle}
              </p>
            </div>

            {arenaMode === "analyst" && (
              <div className="battle-custom-box">
                <small>HYPOTHETICAL POWER-UPS (YOUR UNLOCKED POWERS)</small>
                {unlockedPowers.length === 0 ? (
                  <p className="df-card-sub">Unlock powers via Examinations to assign custom power-ups.</p>
                ) : (
                  <div className="ps-abilities-grid">
                    {unlockedPowers.map(p => {
                      const active = custom.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          className={`ps-ability-pill ${active ? "active" : ""}`}
                          onClick={() => toggleCustom(side, p.id)}
                        >
                          <Sparkles size={11} /> {p.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </section>

      {error && <p className="df-equip-error">{error}</p>}

      {arenaMode === "duel" ? (
        <section className="duel-combat-panel">
          <div className="duel-controls-header">
            <div className="duel-diff-row">
              <label htmlFor="duel-difficulty">Difficulty:</label>
              <select
                id="duel-difficulty"
                value={difficulty}
                onChange={e => setDifficulty(e.target.value)}
                disabled={duel?.status === "active"}
              >
                {DIFFICULTIES.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="duel-equipped-strip">
              <small>ACTIVE LOADOUT:</small>
              {equippedPowers.length === 0 ? (
                <span className="df-card-sub">Base Combat Stance (Equip Fruit/Haki in Vault for combat boosts)</span>
              ) : (
                equippedPowers.map(p => (
                  <span key={p.id} className="df-tech-chip">
                    {p.name}
                  </span>
                ))
              )}
            </div>
            <button
              type="button"
              className="primary"
              disabled={duelBusy}
              onClick={startInteractiveDuel}
            >
              <Swords size={15} />
              <span>{duel?.status === "active" ? "Restart Duel" : "Enter Combat Arena"}</span>
            </button>
          </div>

          {duel && (
            <motion.div
              className="duel-live-stage"
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="duel-bars-grid">
                <div className="duel-hp-card">
                  <div className="duel-hp-head">
                    <strong>{duel.player_fighter} (You)</strong>
                    <span>
                      {duel.player_hp} / {duel.player_max_hp} HP · Stamina {duel.player_stamina}/100
                    </span>
                  </div>
                  <div className="duel-bar-track">
                    <div
                      className="duel-bar-fill player"
                      style={{ width: `${Math.round((duel.player_hp / duel.player_max_hp) * 100)}%` }}
                    />
                  </div>
                  <div className="duel-bar-track stamina">
                    <div className="duel-bar-fill stam" style={{ width: `${duel.player_stamina}%` }} />
                  </div>
                </div>

                <div className="duel-hp-card">
                  <div className="duel-hp-head">
                    <strong>{duel.opponent_fighter}</strong>
                    <span>
                      {duel.opponent_hp} / {duel.opponent_max_hp} HP · Turn {duel.turn_number}
                    </span>
                  </div>
                  <div className="duel-bar-track">
                    <div
                      className="duel-bar-fill enemy"
                      style={{ width: `${Math.round((duel.opponent_hp / duel.opponent_max_hp) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              {duel.status === "active" ? (
                <div className="duel-action-bar">
                  <button
                    type="button"
                    className="primary"
                    disabled={duelBusy}
                    onClick={() => executeDuelTurn("strike")}
                  >
                    <Swords size={14} /> Direct Strike (+8 Stam)
                  </button>
                  <button
                    type="button"
                    className="outline"
                    disabled={duelBusy || !hasEquippedFruit || duel.player_stamina < 25}
                    onClick={() => executeDuelTurn("devil_fruit_special")}
                    title={hasEquippedFruit ? "Costs 25 Stamina" : "Equip an unlocked Devil Fruit first"}
                  >
                    <Flame size={14} /> Devil Fruit Burst (-25 Stam)
                  </button>
                  <button
                    type="button"
                    className="outline"
                    disabled={duelBusy || !hasEquippedHaki || duel.player_stamina < 15}
                    onClick={() => executeDuelTurn("armament_guard")}
                    title={hasEquippedHaki ? "Costs 15 Stamina" : "Equip an unlocked Haki tier first"}
                  >
                    <Shield size={14} /> Armament Guard (-15 Stam)
                  </button>
                  <button
                    type="button"
                    className="outline"
                    disabled={duelBusy || !hasEquippedHaki || duel.player_stamina < 15}
                    onClick={() => executeDuelTurn("observation_evade")}
                    title={hasEquippedHaki ? "Costs 15 Stamina" : "Equip an unlocked Haki tier first"}
                  >
                    <Eye size={14} /> Observation Evade (-15 Stam)
                  </button>
                  <button
                    type="button"
                    className="outline"
                    disabled={duelBusy}
                    onClick={() => executeDuelTurn("recover_stamina")}
                  >
                    <HeartPulse size={14} /> Catch Breath (+35 Stam)
                  </button>
                </div>
              ) : (
                <div className={`duel-outcome-banner ${duel.status}`}>
                  <Crown size={20} />
                  <div>
                    <strong>
                      {duel.status === "victory"
                        ? `Victory! ${duel.player_fighter} triumphed!`
                        : `Defeat! ${duel.opponent_fighter} prevailed.`}
                    </strong>
                    <span>
                      {duel.status === "victory"
                        ? `Server-verified reward: +฿${Number(duel.bounty_awarded || 0).toLocaleString()} Bounty added to your poster.`
                        : "Switch tactics or unlock stronger powers in Examinations and try again."}
                    </span>
                  </div>
                </div>
              )}

              <div className="duel-log-box">
                <small>COMBAT CHRONICLE</small>
                <ul>
                  {[...(duel.combat_log || [])].reverse().map((entry, idx) => (
                    <li key={`${entry.turn}-${idx}`}>
                      <span className="duel-turn-badge">T{entry.turn}</span>
                      <div>
                        <strong>{entry.effect}</strong>
                        <p>{entry.summary}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          )}
        </section>
      ) : (
        <>
          <div className="battle-controls-bar">
            <input
              type="text"
              value={conditions}
              onChange={e => setConditions(e.target.value)}
              placeholder="Battle conditions (e.g. Onigashima Rooftop, Full Moon...)"
              aria-label="Battle conditions"
            />
            <button type="button" className="outline" onClick={resetToCanon}>
              <RotateCcw size={14} /> Reset Canon
            </button>
            <motion.button
              type="button"
              className="primary"
              disabled={running}
              onClick={startBattleAnalysis}
              whileTap={reduced ? undefined : { scale: 0.97 }}
            >
              <Swords size={16} />
              <span>{running ? "Analyzing Matchup..." : "Analyze Matchup"}</span>
            </motion.button>
          </div>

          {result && (
            <motion.section
              className="df-detail-panel battle-result-panel"
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="df-detail-body">
                <div className="df-detail-badges">
                  <span className="df-badge awakened">
                    {result.fighter_1} vs {result.fighter_2}
                  </span>
                  <span className="df-badge">{result.conditions}</span>
                  {result.winner && <span className="df-badge">Winner: {result.winner}</span>}
                </div>
                <h2>Battle Analysis</h2>
                <pre className="battle-narrative-text">{result.result_text}</pre>
              </div>
            </motion.section>
          )}
        </>
      )}

      {history.length > 0 && (
        <section className="battle-history-section">
          <h3>
            <History size={15} /> Saved Battle History ({history.length})
          </h3>
          <div className="haki-scroll-grid">
            {history.map(item => (
              <article
                key={item.id}
                className="haki-scroll-card"
                onClick={() => {
                  setArenaMode("analyst");
                  setResult(item);
                }}
              >
                <div className="haki-scroll-meta">
                  <span className="df-plate-mini">{item.conditions}</span>
                  <h3>
                    {item.fighter_1} vs {item.fighter_2}
                  </h3>
                  <span className="df-card-sub">
                    Winner: {item.winner || "Recorded"} · Click to inspect
                  </span>
                </div>
                {confirmDeleteId === item.id ? (
                  <button
                    type="button"
                    className="primary"
                    onClick={e => {
                      e.stopPropagation();
                      deleteBattle(item.id);
                    }}
                  >
                    Confirm
                  </button>
                ) : (
                  <button
                    type="button"
                    className="outline"
                    onClick={e => {
                      e.stopPropagation();
                      setConfirmDeleteId(item.id);
                    }}
                    title="Delete battle record"
                    aria-label="Delete battle record"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
