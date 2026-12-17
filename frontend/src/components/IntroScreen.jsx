import { motion, useReducedMotion } from "framer-motion";
import { CompassRose, PirateShipSilhouette } from "../assets/illustrations";

export default function IntroScreen({ onEnter }) {
  const reduced = useReducedMotion();

  return (
    <motion.main
      className="intro"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduced ? 0.15 : 0.7 }}
    >
      <div className="intro-stars" />
      <div className="intro-horizon" />

      <motion.div
        className="intro-ship-wrap"
        animate={reduced ? undefined : { y: [0, -7, 0], rotate: [-0.6, 0.8, -0.6] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        <PirateShipSilhouette className="intro-ship" />
      </motion.div>

      <div className="intro-waves" aria-hidden="true">
        <div className="wave wave-back" />
        <div className="wave wave-front" />
      </div>

      <motion.div
        className="intro-mark"
        initial={reduced ? { opacity: 1 } : { y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: reduced ? 0.15 : 0.85, ease: "easeOut" }}
      >
        <motion.div
          className="intro-compass"
          animate={reduced ? undefined : { rotate: 360 }}
          transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
        >
          <CompassRose size={58} />
        </motion.div>
        <small className="intro-eyebrow">NEW WORLD NAVIGATION LOG</small>
        <h1 className="brand">
          GRAND <span>LINE</span>
        </h1>
        <p>Chart uncharted seas, awaken Devil Fruits, and command your voyage.</p>
        <motion.button
          className="enter-button"
          onClick={onEnter}
          whileHover={reduced ? undefined : { scale: 1.03, y: -2 }}
          whileTap={reduced ? undefined : { scale: 0.98 }}
        >
          <span>SET SAIL</span>
        </motion.button>
      </motion.div>
    </motion.main>
  );
}
