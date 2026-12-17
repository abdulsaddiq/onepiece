import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { BookOpen, Compass, Crosshair, Crown, Flame, Lock, Swords, UserRound } from "lucide-react";
import { CompassRose } from "../assets/illustrations";
import { apiFetch, setAuthSession } from "../config/api";

export const PIRATE_AVATARS = [
  { id: "navigator", label: "Navigator", Icon: Compass },
  { id: "swordsman", label: "Swordsman", Icon: Swords },
  { id: "captain", label: "Captain", Icon: Crown },
  { id: "scholar", label: "Scholar", Icon: BookOpen },
  { id: "chef", label: "Blaze", Icon: Flame },
  { id: "sniper", label: "Marksman", Icon: Crosshair },
];

export default function AuthScreen({ onAuthenticated, onBackToIntro }) {
  const reduced = useReducedMotion();
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [title, setTitle] = useState("Rookie Navigator");
  const [avatar, setAvatar] = useState("navigator");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const switchMode = nextMode => {
    setMode(nextMode);
    setError("");
  };

  const handleSubmit = async event => {
    event.preventDefault();
    if (loading) return;
    setError("");

    const trimmedUsername = username.trim();
    if (trimmedUsername.length < 2) {
      setError("Pirate username must be at least 2 characters.");
      return;
    }
    if (!password) {
      setError("Password is required.");
      return;
    }
    if (mode === "register") {
      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = mode === "register" ? "/auth/register" : "/auth/login";
      const payload =
        mode === "register"
          ? {
              username: trimmedUsername,
              password,
              title: title.trim() || "Rookie Navigator",
              avatar,
            }
          : {
              username: trimmedUsername,
              password,
            };

      const data = await apiFetch(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
        skipUnauthorizedCallback: true,
      });
      setAuthSession(data.access_token, data.user);
      onAuthenticated(data.user);
    } catch (err) {
      setError(err?.message || "Authentication failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="intro auth-screen">
      <div className="intro-stars" />
      <div className="intro-horizon" />

      <motion.section
        className="auth-card parchment-sheet"
        initial={reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="auth-header">
          <div className="auth-crest">
            <CompassRose size={32} />
          </div>
          <small>GRAND LINE PORT AUTHORITY</small>
          <h1>{mode === "login" ? "Board the Thousand Sunny" : "Register New Pirate"}</h1>
          <p>
            {mode === "login"
              ? "Sign in with your pirate username and password to resume your voyage."
              : "Claim your own Log Pose, Wanted Poster, and private ship journal with just a username and password."}
          </p>
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Authentication Mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={mode === "login" ? "active" : ""}
            onClick={() => switchMode("login")}
          >
            Log In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={mode === "register" ? "active" : ""}
            onClick={() => switchMode("register")}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-field">
            <span>
              <UserRound size={13} /> Pirate Username
            </span>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="e.g. Straw Voyager"
              autoComplete="username"
              maxLength={48}
              minLength={2}
              required
            />
          </label>

          {mode === "register" && (
            <>
              <label className="auth-field">
                <span>
                  <Crown size={13} /> Pirate Epithet / Title (Optional)
                </span>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Rookie Navigator"
                  maxLength={64}
                />
              </label>

              <div className="auth-field">
                <span>Choose Crew Emblem</span>
                <div className="avatar-grid">
                  {PIRATE_AVATARS.map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      className={`avatar-choice ${avatar === id ? "selected" : ""}`}
                      onClick={() => setAvatar(id)}
                    >
                      <Icon size={15} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <label className="auth-field">
            <span>
              <Lock size={13} /> Password {mode === "register" ? "(min 8 characters)" : ""}
            </span>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter password"
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              required
            />
          </label>

          {mode === "register" && (
            <label className="auth-field">
              <span>
                <Lock size={13} /> Confirm Password
              </span>
              <input
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                autoComplete="new-password"
                required
              />
            </label>
          )}

          <button type="submit" className="primary auth-submit" disabled={loading}>
            {loading ? "Charting Course..." : mode === "login" ? "Board Ship" : "Set Sail & Register"}
          </button>
        </form>

        {onBackToIntro && (
          <button type="button" className="auth-back-link" onClick={onBackToIntro}>
            Return to Harbor Screen
          </button>
        )}
      </motion.section>
    </main>
  );
}
