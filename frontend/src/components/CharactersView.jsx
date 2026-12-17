import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Anchor, Compass, MapPin, Search, Shield, Sparkles, Users, X } from "lucide-react";
import { CHARACTERS, CREWS, LOCATIONS } from "../data/charactersAndCrews";
import CharacterPortrait from "./world/CharacterPortrait";

export default function CharactersView({ initialTab = "characters", onNavigatePower }) {
  const reduced = useReducedMotion();
  const [tab, setTab] = useState(initialTab); // "characters" | "crews" | "locations"
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [orgTypeFilter, setOrgTypeFilter] = useState("All");
  const [regionFilter, setRegionFilter] = useState("All");

  const [selectedCharId, setSelectedCharId] = useState(null);
  const [selectedCrewId, setSelectedCrewId] = useState("straw_hat");
  const [selectedLocId, setSelectedLocId] = useState("foosha_village");

  useEffect(() => {
    const onKeyDown = e => {
      if (e.key === "Escape" && selectedCharId) {
        setSelectedCharId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedCharId]);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(CHARACTERS.map(c => c.category)))],
    []
  );

  const orgTypes = useMemo(
    () => ["All", ...Array.from(new Set(CREWS.map(cr => cr.type || "Organization")))],
    []
  );

  const regions = useMemo(
    () => ["All", ...Array.from(new Set(LOCATIONS.map(l => l.region)))],
    []
  );

  const filteredChars = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CHARACTERS.filter(c => {
      if (category !== "All" && c.category !== category) return false;
      if (!q) return true;
      return [
        c.name,
        c.epithet,
        c.category,
        c.role,
        c.devilFruit,
        c.fightingStyle,
        ...(c.haki || []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [search, category]);

  const filteredCrews = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CREWS.filter(cr => {
      if (orgTypeFilter !== "All" && (cr.type || "Organization") !== orgTypeFilter) return false;
      if (!q) return true;
      return [cr.name, cr.type, cr.captain, cr.ship, cr.territory, cr.history]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [search, orgTypeFilter]);

  const filteredLocations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LOCATIONS.filter(loc => {
      if (regionFilter !== "All" && loc.region !== regionFilter) return false;
      if (!q) return true;
      return [
        loc.name,
        loc.region,
        loc.classification,
        loc.description,
        ...(loc.notableFigures || []),
        ...(loc.organizations || []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [search, regionFilter]);

  const selectedChar = useMemo(
    () => (selectedCharId ? CHARACTERS.find(c => c.id === selectedCharId) || null : null),
    [selectedCharId]
  );

  const selectedCrew = useMemo(
    () => filteredCrews.find(cr => cr.id === selectedCrewId) || filteredCrews[0] || CREWS[0],
    [filteredCrews, selectedCrewId]
  );

  const selectedLocation = useMemo(
    () => filteredLocations.find(l => l.id === selectedLocId) || filteredLocations[0] || LOCATIONS[0],
    [filteredLocations, selectedLocId]
  );

  const openCrewFromChar = crewId => {
    setSearch("");
    setOrgTypeFilter("All");
    setSelectedCrewId(crewId);
    setTab("crews");
  };

  const openCharFromCrew = charId => {
    setSearch("");
    setCategory("All");
    setSelectedCharId(charId);
    setTab("characters");
  };

  const openCharacterByName = name => {
    const match = CHARACTERS.find(c => c.name.toLowerCase() === name.toLowerCase());
    if (match) {
      openCharFromCrew(match.id);
    }
  };

  const openCrewByName = name => {
    const match = CREWS.find(cr => cr.name.toLowerCase() === name.toLowerCase());
    if (match) {
      openCrewFromChar(match.id);
    }
  };

  const headingTitle =
    tab === "characters"
      ? "Character Encyclopedia"
      : tab === "crews"
      ? "Organizations & Pirate Crews"
      : "Grand Line Atlas & Locations";

  return (
    <main className="content-page parchment-page char-encyclopedia">
      <div className="page-heading">
        <div>
          <small>GRAND LINE WORLD ARCHIVE · CANON DOSSIERS</small>
          <h1>{headingTitle}</h1>
        </div>
        <div className="df-class-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "characters"}
            className={`df-class-tab ${tab === "characters" ? "active" : ""}`}
            onClick={() => {
              setTab("characters");
              setSearch("");
            }}
          >
            <Users size={14} /> Characters ({CHARACTERS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "crews"}
            className={`df-class-tab ${tab === "crews" ? "active" : ""}`}
            onClick={() => {
              setTab("crews");
              setSearch("");
            }}
          >
            <Anchor size={14} /> Organizations ({CREWS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "locations"}
            className={`df-class-tab ${tab === "locations" ? "active" : ""}`}
            onClick={() => {
              setTab("locations");
              setSearch("");
            }}
          >
            <MapPin size={14} /> Locations ({LOCATIONS.length})
          </button>
        </div>
      </div>

      {tab === "characters" && (
        <>
          <section className="df-toolbar">
            <div className="df-search-box">
              <Search size={16} />
              <input
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={`Search ${CHARACTERS.length} characters, epithet, bounty, Devil Fruit, Haki...`}
                aria-label="Search Characters"
              />
            </div>
            <div className="df-class-tabs">
              {categories.map(cat => (
                <button
                  key={cat}
                  type="button"
                  className={`df-class-tab ${category === cat ? "active" : ""}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </section>

          {selectedChar ? (
            <motion.section
              key={selectedChar.id}
              className="df-detail-panel"
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <button
                type="button"
                className="df-collapse-btn"
                onClick={() => setSelectedCharId(null)}
                title="Close character dossier (Esc)"
              >
                <X size={15} />
                <span>Close Dossier</span>
              </button>
              <div className="df-detail-art">
                <CharacterPortrait id={selectedChar.id} size={108} />
              </div>
              <div className="df-detail-body">
                <div className="df-detail-badges">
                  <span className="df-badge">{selectedChar.epithet}</span>
                  <span className="df-badge">{selectedChar.role}</span>
                  <span className="df-badge awakened">
                    Bounty: {selectedChar.bounty || "None / Unissued"}
                  </span>
                  <button
                    type="button"
                    className="df-badge clickable"
                    onClick={() => openCrewFromChar(selectedChar.crewId)}
                  >
                    <Anchor size={12} /> {selectedChar.category}
                  </button>
                </div>
                <h2>{selectedChar.name}</h2>
                <p className="df-desc">{selectedChar.biography}</p>

                <div className="df-facts-grid">
                  <div>
                    <small>DEVIL FRUIT &amp; FIGHTING STYLE</small>
                    <p>
                      <strong>Devil Fruit:</strong> {selectedChar.devilFruit}
                      <br />
                      <strong>Style:</strong> {selectedChar.fightingStyle}
                      <br />
                      <strong>Weapons:</strong> {selectedChar.weapons.join(", ")}
                    </p>
                  </div>
                  <div>
                    <small>HAKI &amp; COMBAT PROFILE</small>
                    <p>
                      <strong>Haki:</strong> {selectedChar.haki.join(", ")}
                      <br />
                      <strong>Strengths:</strong> {selectedChar.strengths.join(", ")}
                      <br />
                      <strong>Weaknesses:</strong> {selectedChar.weaknesses.join(", ")}
                    </p>
                  </div>
                </div>

                {selectedChar.powerIds.length > 0 && onNavigatePower && (
                  <div className="df-techniques-row">
                    <small>LINKED ENCYCLOPEDIA POWERS:</small>
                    {selectedChar.powerIds.map(pid => (
                      <button
                        key={pid}
                        type="button"
                        className="df-tech-chip clickable"
                        onClick={() =>
                          onNavigatePower(
                            [
                              "observation",
                              "advanced_observation",
                              "armament",
                              "advanced_armament",
                              "conquerors",
                              "advanced_conquerors",
                              "rokushiki",
                              "fishman_karate",
                              "electro",
                              "sulong",
                              "germa_tech",
                              "cyborg_mods",
                              "voice_of_all_things",
                            ].includes(pid)
                              ? "haki"
                              : "fruits"
                          )
                        }
                      >
                        <Sparkles size={11} /> {pid}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.section>
          ) : (
            <p className="df-select-hint">
              Showing {filteredChars.length} of {CHARACTERS.length} canon characters. Click any card below to open their dossier.
            </p>
          )}

          {filteredChars.length === 0 ? (
            <div className="df-empty-state">
              <p>No characters match your search or category filter.</p>
              <button
                type="button"
                className="outline"
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="haki-scroll-grid">
              {filteredChars.map(c => (
                <motion.article
                  key={c.id}
                  className={`haki-scroll-card ${selectedChar?.id === c.id ? "selected" : ""}`}
                  whileHover={reduced ? undefined : { y: -3 }}
                  onClick={() => setSelectedCharId(prev => (prev === c.id ? null : c.id))}
                >
                  <CharacterPortrait id={c.id} size={52} />
                  <div className="haki-scroll-meta">
                    <span className="df-plate-mini">{c.category}</span>
                    <h3>{c.name}</h3>
                    <span className="df-card-sub">
                      {c.bounty ? `${c.epithet} · ${c.bounty}` : c.epithet}
                    </span>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "crews" && (
        <>
          <section className="df-toolbar">
            <div className="df-search-box">
              <Search size={16} />
              <input
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search crew, organization, commander, ship, or territory..."
                aria-label="Search Organizations"
              />
            </div>
            <div className="df-class-tabs">
              {orgTypes.map(type => (
                <button
                  key={type}
                  type="button"
                  className={`df-class-tab ${orgTypeFilter === type ? "active" : ""}`}
                  onClick={() => setOrgTypeFilter(type)}
                >
                  {type}
                </button>
              ))}
            </div>
          </section>

          {selectedCrew && (
            <motion.section
              key={selectedCrew.id}
              className="df-detail-panel"
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="df-detail-body">
                <div className="df-detail-badges">
                  <span className="df-badge awakened">{selectedCrew.type || "Organization"}</span>
                  <span className="df-badge">{selectedCrew.emblem}</span>
                  <span className="df-badge">Ship / Base: {selectedCrew.ship}</span>
                  <span className="df-badge">{selectedCrew.territory}</span>
                </div>
                <h2>{selectedCrew.name}</h2>
                <p className="df-desc">{selectedCrew.history}</p>
                <div className="df-techniques-row">
                  <small>NOTABLE MEMBERS ({selectedCrew.memberIds.length} · CLICK TO VIEW DOSSIER):</small>
                  {selectedCrew.memberIds.map(mid => {
                    const member = CHARACTERS.find(c => c.id === mid);
                    if (!member) return null;
                    return (
                      <button
                        key={mid}
                        type="button"
                        className="df-tech-chip clickable"
                        onClick={() => openCharFromCrew(mid)}
                      >
                        <Shield size={11} /> {member.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.section>
          )}

          <div className="haki-scroll-grid">
            {filteredCrews.map(crew => (
              <motion.article
                key={crew.id}
                className={`haki-scroll-card ${selectedCrew?.id === crew.id ? "selected" : ""}`}
                whileHover={reduced ? undefined : { y: -3 }}
                onClick={() => setSelectedCrewId(crew.id)}
              >
                <div className="haki-scroll-meta">
                  <span className="df-plate-mini">{crew.type || crew.emblem}</span>
                  <h3>{crew.name}</h3>
                  <span className="df-card-sub">
                    Leader: {crew.captain} · {crew.memberIds.length} listed
                  </span>
                </div>
              </motion.article>
            ))}
          </div>
        </>
      )}

      {tab === "locations" && (
        <>
          <section className="df-toolbar">
            <div className="df-search-box">
              <Search size={16} />
              <input
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search islands, seas, kingdoms, strongholds, or figures..."
                aria-label="Search Locations"
              />
            </div>
            <div className="df-class-tabs">
              {regions.map(region => (
                <button
                  key={region}
                  type="button"
                  className={`df-class-tab ${regionFilter === region ? "active" : ""}`}
                  onClick={() => setRegionFilter(region)}
                >
                  {region}
                </button>
              ))}
            </div>
          </section>

          {selectedLocation && (
            <motion.section
              key={selectedLocation.id}
              className="df-detail-panel"
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="df-detail-body">
                <div className="df-detail-badges">
                  <span className="df-badge awakened">
                    <Compass size={12} /> {selectedLocation.region}
                  </span>
                  <span className="df-badge">{selectedLocation.classification}</span>
                </div>
                <h2>{selectedLocation.name}</h2>
                <p className="df-desc">{selectedLocation.description}</p>

                <div className="df-facts-grid">
                  <div>
                    <small>NOTABLE FIGURES</small>
                    <div className="df-techniques-row">
                      {(selectedLocation.notableFigures || []).map(fig => {
                        const charExists = CHARACTERS.some(c => c.name.toLowerCase() === fig.toLowerCase());
                        return charExists ? (
                          <button
                            key={fig}
                            type="button"
                            className="df-tech-chip clickable"
                            onClick={() => openCharacterByName(fig)}
                          >
                            {fig}
                          </button>
                        ) : (
                          <span key={fig} className="df-tech-chip">
                            {fig}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <small>ACTIVE ORGANIZATIONS</small>
                    <div className="df-techniques-row">
                      {(selectedLocation.organizations || []).map(org => {
                        const crewExists = CREWS.some(cr => cr.name.toLowerCase() === org.toLowerCase());
                        return crewExists ? (
                          <button
                            key={org}
                            type="button"
                            className="df-tech-chip clickable"
                            onClick={() => openCrewByName(org)}
                          >
                            <Anchor size={11} /> {org}
                          </button>
                        ) : (
                          <span key={org} className="df-tech-chip">
                            {org}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </motion.section>
          )}

          <div className="haki-scroll-grid">
            {filteredLocations.map(loc => (
              <motion.article
                key={loc.id}
                className={`haki-scroll-card ${selectedLocation?.id === loc.id ? "selected" : ""}`}
                whileHover={reduced ? undefined : { y: -3 }}
                onClick={() => setSelectedLocId(loc.id)}
              >
                <div className="haki-scroll-meta">
                  <span className="df-plate-mini">{loc.region}</span>
                  <h3>{loc.name}</h3>
                  <span className="df-card-sub">{loc.classification}</span>
                </div>
              </motion.article>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
