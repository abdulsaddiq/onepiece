import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { DevilFruitIllustration, HakiIllustration } from "../assets/illustrations";

export default function PowerAwakening({ power }) {
  const reduced = useReducedMotion();

  return (
    <AnimatePresence>
      {power && (
        <motion.div
          key={power.id}
          className={`awakening-overlay awakening-${power.id}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0.12 : 0.28 }}
        >
          <div className="awakening-backdrop" />

          {!reduced && power.id === "gomu" && (
            <>
              <motion.div className="awakening-ring ring-gomu" initial={{ scale: 0.3, opacity: 0.9 }} animate={{ scale: 2.3, opacity: 0 }} transition={{ duration: 0.9, ease: [0.34, 1.56, 0.64, 1] }} />
              <motion.div className="awakening-ring ring-gomu" initial={{ scale: 0.2, opacity: 0.7 }} animate={{ scale: 1.7, opacity: 0 }} transition={{ duration: 0.75, delay: 0.12, ease: "easeOut" }} />
            </>
          )}

          {!reduced && power.id === "mera" && (
            <motion.div
              className="awakening-flare"
              initial={{ scale: 0.5, opacity: 0.95 }}
              animate={{ scale: 1.9, opacity: 0 }}
              transition={{ duration: 0.95, ease: "easeOut" }}
            />
          )}

          {!reduced && power.id === "ope" && (
            <motion.div
              className="awakening-room"
              initial={{ scale: 0.15, opacity: 0.95, rotate: -18 }}
              animate={{ scale: 2.1, opacity: 0, rotate: 12 }}
              transition={{ duration: 0.95, ease: "easeOut" }}
            />
          )}

          {!reduced && (power.id === "observation" || power.id === "armament") && (
            <motion.div
              className="awakening-ring ring-haki"
              initial={{ scale: 0.4, opacity: 0.9 }}
              animate={{ scale: 2.1, opacity: 0 }}
              transition={{ duration: 0.85, ease: "easeOut" }}
            />
          )}

          <motion.div
            className="awakening-card"
            initial={reduced ? { opacity: 0 } : { scale: 0.78, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { scale: 0.92, opacity: 0 }}
            transition={power.id === "gomu" && !reduced ? { type: "spring", stiffness: 320, damping: 16 } : { duration: 0.3 }}
          >
            <div className="awakening-emblem">
              {power.type === "haki" ? <HakiIllustration id={power.id} size={76} /> : <DevilFruitIllustration id={power.id} size={82} />}
            </div>
            <small>{power.type === "haki" ? "HAKI AWAKENED" : "DEVIL FRUIT EQUIPPED"}</small>
            <h2>{power.name}</h2>
            <span>{power.category} · {power.rarity}</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
