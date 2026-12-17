import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Anchor,
  BookOpen,
  Compass,
  History,
  LogOut,
  Map as MapIcon,
  Menu,
  MessageCircle,
  Package,
  Plus,
  Shield,
  Swords,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { CompassRose } from "../../assets/illustrations";

const NAV_ITEMS = [
  { id: "chat", Icon: MessageCircle, label: "Den Den Mushi", subtitle: "Ship Chat" },
  { id: "sailmap", Icon: MapIcon, label: "Sailmap", subtitle: "Voyages" },
  { id: "fruits", Icon: Compass, label: "Devil Fruits", subtitle: "Encyclopedia" },
  { id: "haki", Icon: Shield, label: "Haki", subtitle: "Willpower" },
  { id: "characters", Icon: Users, label: "Characters", subtitle: "Crews & Lore" },
  { id: "battle", Icon: Swords, label: "Become a Pirate", subtitle: "Battle Arena" },
  { id: "inventory", Icon: Package, label: "Treasure Chest", subtitle: "Inventory" },
  { id: "exams", Icon: BookOpen, label: "Examinations", subtitle: "Trials" },
  { id: "log", Icon: History, label: "Captain's Log", subtitle: "Journal" },
  { id: "profile", Icon: UserRound, label: "Wanted Poster", subtitle: "Bounty" },
];

export default function WorldNavigation({ page, setPage, onReturnHome, bounty, onNewVoyage, user, onLogout }) {
  const reduced = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = id => {
    setPage(id);
    setMobileOpen(false);
  };

  const handleBrand = () => {
    if (onReturnHome) onReturnHome();
    else setPage("chat");
    setMobileOpen(false);
  };

  return (
    <>
      {/* Desktop & Tablet: Physical Ship Mast & Hanging Wooden Signboards (no solid sidebar box) */}
      <aside className="ship-rigging-nav" aria-label="World Navigation">
        {/* Vertical wooden mast & crossbeam */}
        <div className="rigging-mast" aria-hidden="true" />
        <div className="rigging-yardarm" aria-hidden="true" />

        {/* Ship's Wheel & Brass Compass Emblem */}
        <motion.button
          type="button"
          className="rigging-helm-plaque"
          onClick={handleBrand}
          whileHover={reduced ? undefined : { rotate: -3, scale: 1.03 }}
          whileTap={reduced ? undefined : { scale: 0.97 }}
        >
          <div className="brass-compass-badge">
            <CompassRose size={22} />
          </div>
          <div className="brand-text">
            <span className="brand-title">GRAND LINE</span>
            <span className="brand-sub">Thousand Sunny</span>
          </div>
        </motion.button>

        {/* Rope-tied New Voyage Tag */}
        <motion.button
          type="button"
          className="rigging-voyage-tag"
          onClick={() => {
            onNewVoyage();
            setMobileOpen(false);
          }}
          whileHover={reduced ? undefined : { rotate: 1.5, y: -1 }}
          whileTap={reduced ? undefined : { scale: 0.97 }}
        >
          <Plus size={15} />
          <span>New Voyage</span>
        </motion.button>

        {/* Hanging Wooden Signboards */}
        <nav className="rigging-boards-list">
          {NAV_ITEMS.map(({ id, Icon, label, subtitle }, idx) => {
            const active = page === id;
            return (
              <motion.button
                key={id}
                type="button"
                className={`hanging-signboard ${active ? "active" : ""}`}
                style={{ "--sway-delay": `${idx * 0.35}s` }}
                onClick={() => handleSelect(id)}
                title={`${label} — ${subtitle}`}
                whileHover={reduced ? undefined : { rotate: active ? 0 : 2.2, x: 4 }}
                whileTap={reduced ? undefined : { rotate: -2, scale: 0.98 }}
              >
                <span className="sign-ropes" aria-hidden="true">
                  <i />
                  <i />
                </span>
                <span className="sign-nail left" aria-hidden="true" />
                <Icon size={16} className="plaque-icon" />
                <span className="plaque-copy">
                  <span className="plaque-label">{label}</span>
                  <span className="plaque-sub">{subtitle}</span>
                </span>
                <span className="sign-nail right" aria-hidden="true" />
              </motion.button>
            );
          })}
        </nav>

        {/* Hanging Bounty & Crew Identity Tag */}
        <div className="rigging-bounty-tag" title={user?.username}>
          <Anchor size={13} />
          <span>฿{Number(bounty || 0).toLocaleString()}</span>
        </div>
        {user && (
          <div className="rigging-user-footer">
            <span className="rigging-user-name" title={user.username}>
              {user.username}
            </span>
            {onLogout && (
              <button
                type="button"
                className="rigging-logout-btn"
                onClick={onLogout}
                title="Log out"
                aria-label="Log out"
              >
                <LogOut size={13} />
                <span>Log Out</span>
              </button>
            )}
          </div>
        )}
      </aside>

      {/* Mobile: Compact Ship Rail + Unrolled Parchment Scroll Drawer */}
      <header className="world-mobile-bar">
        <button className="mobile-brand-btn" onClick={handleBrand}>
          <CompassRose size={18} />
          <span>GRAND LINE</span>
        </button>
        <div className="mobile-bar-actions">
          <span className="mobile-bounty-pill">฿{Number(bounty || 0).toLocaleString()}</span>
          <button
            className="mobile-menu-toggle"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {mobileOpen && (
        <div className="world-mobile-drawer parchment-scroll-drawer" role="dialog" aria-label="Mobile Navigation">
          <button
            className="rigging-voyage-tag"
            onClick={() => {
              onNewVoyage();
              setMobileOpen(false);
            }}
          >
            <Plus size={16} />
            <span>New Voyage</span>
          </button>
          <div className="mobile-drawer-grid">
            {NAV_ITEMS.map(({ id, Icon, label }) => (
              <button
                key={id}
                className={`hanging-signboard compact ${page === id ? "active" : ""}`}
                onClick={() => handleSelect(id)}
              >
                <Icon size={16} className="plaque-icon" />
                <span className="plaque-label">{label}</span>
              </button>
            ))}
          </div>
          {onLogout && (
            <button
              type="button"
              className="rigging-logout-btn mobile-logout-btn"
              onClick={() => {
                setMobileOpen(false);
                onLogout();
              }}
            >
              <LogOut size={14} />
              <span>Log Out ({user?.username || "Pirate"})</span>
            </button>
          )}
        </div>
      )}
    </>
  );
}
