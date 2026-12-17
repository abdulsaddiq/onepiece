import { useEffect, useRef, useState } from "react";

function getCenter(el) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, rect: r };
}

function buildRubberArmPath(sx, sy, hx, hy, side, sway, tension) {
  const dx = hx - sx;
  const dy = hy - sy;
  const dist = Math.hypot(dx, dy) || 1;

  // Outward bow so arms curve around the sides of the chat window rather than straight lines
  const bow = Math.min(115, Math.max(38, dist * 0.22)) * (side === "left" ? -1 : 1);
  const droop = Math.min(54, Math.max(16, dist * 0.08)) + tension * 10;

  const c1x = sx + dx * 0.22 + bow * 0.95 + sway * (side === "left" ? -6 : 6);
  const c1y = sy + dy * 0.08 + droop;

  const c2x = sx + dx * 0.86 + bow * 0.42 - sway * 4;
  const c2y = sy + dy * 0.72 + Math.sin(sway) * 5;

  return `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${hx.toFixed(1)} ${hy.toFixed(1)}`;
}

/**
 * Renders Luffy's elastic rubber arms (behind the chat window) and
 * gripping hands + cartoon impact puff (above the chat window corners)
 * so his body physically connects to the Den Den Mushi interface.
 */
export default function LuffyRubberArms({
  state,
  reaction = "idle",
  chatRef,
  leftShoulderRef,
  rightShoulderRef,
  headRef,
  reduced = false,
}) {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth <= 720 : false
  );

  const leftOutlineRef = useRef(null);
  const leftFillRef = useRef(null);
  const rightOutlineRef = useRef(null);
  const rightFillRef = useRef(null);
  const leftHandRef = useRef(null);
  const rightHandRef = useRef(null);
  const impactRef = useRef(null);
  const closeStartRef = useRef(null);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 720);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (state === "closing") {
      closeStartRef.current = performance.now();
    } else {
      closeStartRef.current = null;
    }
  }, [state]);

  useEffect(() => {
    if (isMobile || state === "sleeping") return;

    let rafId = 0;

    const updateFrame = (now) => {
      const ls = getCenter(leftShoulderRef?.current);
      const rs = getCenter(rightShoulderRef?.current);
      const chatEl = chatRef?.current;
      const head = getCenter(headRef?.current);

      if (ls && rs && chatEl) {
        const cr = chatEl.getBoundingClientRect();
        const t = now * 0.001;

        // Corner targets slightly inset onto the wooden frame corners
        const leftCornerX = cr.left + 14;
        const leftCornerY = cr.top + 8;
        const rightCornerX = cr.right - 14;
        const rightCornerY = cr.top + 8;

        let progress = 1;
        let showHands = true;
        let showImpact = false;

        if (state === "closing" && closeStartRef.current !== null) {
          const elapsed = now - closeStartRef.current;
          // Hands release quickly (0 -> 180ms) while arms recoil back to shoulders
          progress = Math.max(0, 1 - elapsed / 210);
          showHands = elapsed < 150;
          showImpact = elapsed >= 180 && elapsed <= 540;
        }

        const sway = reduced
          ? 0
          : reaction === "thinking"
          ? Math.sin(t * 3.4) * 1.15
          : reaction === "responded"
          ? Math.sin(t * 5.2) * 1.35
          : Math.sin(t * 1.9) * 0.75;

        const tension = reaction === "thinking" ? 0.65 : reaction === "sent" ? 0.45 : 0;

        const lhx = ls.x + (leftCornerX - ls.x) * progress;
        const lhy = ls.y + (leftCornerY - ls.y) * progress;
        const rhx = rs.x + (rightCornerX - rs.x) * progress;
        const rhy = rs.y + (rightCornerY - rs.y) * progress;

        const leftPath = buildRubberArmPath(ls.x, ls.y, lhx, lhy, "left", sway, tension);
        const rightPath = buildRubberArmPath(rs.x, rs.y, rhx, rhy, "right", -sway, tension);

        if (leftOutlineRef.current) leftOutlineRef.current.setAttribute("d", leftPath);
        if (leftFillRef.current) leftFillRef.current.setAttribute("d", leftPath);
        if (rightOutlineRef.current) rightOutlineRef.current.setAttribute("d", rightPath);
        if (rightFillRef.current) rightFillRef.current.setAttribute("d", rightPath);

        if (leftHandRef.current) {
          leftHandRef.current.style.opacity = showHands ? "1" : "0";
          leftHandRef.current.setAttribute(
            "transform",
            `translate(${lhx.toFixed(1)}, ${lhy.toFixed(1)}) rotate(${(-8 + sway * 2.5).toFixed(1)})`
          );
        }

        if (rightHandRef.current) {
          rightHandRef.current.style.opacity = showHands ? "1" : "0";
          rightHandRef.current.setAttribute(
            "transform",
            `translate(${rhx.toFixed(1)}, ${rhy.toFixed(1)}) rotate(${(8 - sway * 2.5).toFixed(1)})`
          );
        }

        if (impactRef.current) {
          if (showImpact && head) {
            const elapsed = now - (closeStartRef.current || now);
            const pop = Math.min(1, (elapsed - 180) / 140);
            const scale = 0.7 + Math.sin(pop * Math.PI) * 0.55;
            impactRef.current.style.opacity = String(Math.max(0, 1 - (elapsed - 240) / 300));
            impactRef.current.setAttribute(
              "transform",
              `translate(${head.x.toFixed(1)}, ${(head.y - 16).toFixed(1)}) scale(${scale.toFixed(2)})`
            );
          } else {
            impactRef.current.style.opacity = "0";
          }
        }
      }

      if (!reduced || state === "waking" || state === "closing") {
        rafId = requestAnimationFrame(updateFrame);
      }
    };

    rafId = requestAnimationFrame(updateFrame);

    const onResize = () => {
      if (reduced) updateFrame(performance.now());
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
    };
  }, [isMobile, state, reaction, chatRef, leftShoulderRef, rightShoulderRef, headRef, reduced]);

  if (isMobile || state === "sleeping") return null;

  return (
    <>
      {/* Behind chat window: elastic rubber arms sweeping from Luffy's shoulders */}
      <svg className="luffy-arms-layer" aria-hidden="true">
        <path
          ref={leftOutlineRef}
          fill="none"
          stroke="#6e462a"
          strokeWidth="13.5"
          strokeLinecap="round"
        />
        <path
          ref={leftFillRef}
          fill="none"
          stroke="#f2c49b"
          strokeWidth="9.5"
          strokeLinecap="round"
        />
        <path
          ref={rightOutlineRef}
          fill="none"
          stroke="#6e462a"
          strokeWidth="13.5"
          strokeLinecap="round"
        />
        <path
          ref={rightFillRef}
          fill="none"
          stroke="#f2c49b"
          strokeWidth="9.5"
          strokeLinecap="round"
        />
      </svg>

      {/* Above chat window: Luffy's hands gripping the upper corners + cartoon bonk star */}
      <svg className="luffy-hands-layer" aria-hidden="true">
        <g ref={leftHandRef} style={{ transition: "opacity 120ms ease" }}>
          <ellipse cx="0" cy="0" rx="11" ry="8" fill="#f2c49b" stroke="#6e462a" strokeWidth="2.2" />
          {/* Fingers wrapping over top frame */}
          <rect x="-7" y="-2" width="4.5" height="9" rx="2.2" fill="#f2c49b" stroke="#6e462a" strokeWidth="1.6" />
          <rect x="-2" y="-1" width="4.5" height="9.5" rx="2.2" fill="#f2c49b" stroke="#6e462a" strokeWidth="1.6" />
          <rect x="3" y="-2" width="4.5" height="9" rx="2.2" fill="#f2c49b" stroke="#6e462a" strokeWidth="1.6" />
          <ellipse cx="8" cy="2" rx="4.5" ry="3.2" fill="#f2c49b" stroke="#6e462a" strokeWidth="1.6" />
        </g>

        <g ref={rightHandRef} style={{ transition: "opacity 120ms ease" }}>
          <ellipse cx="0" cy="0" rx="11" ry="8" fill="#f2c49b" stroke="#6e462a" strokeWidth="2.2" />
          <rect x="-7.5" y="-2" width="4.5" height="9" rx="2.2" fill="#f2c49b" stroke="#6e462a" strokeWidth="1.6" />
          <rect x="-2.5" y="-1" width="4.5" height="9.5" rx="2.2" fill="#f2c49b" stroke="#6e462a" strokeWidth="1.6" />
          <rect x="2.5" y="-2" width="4.5" height="9" rx="2.2" fill="#f2c49b" stroke="#6e462a" strokeWidth="1.6" />
          <ellipse cx="-8" cy="2" rx="4.5" ry="3.2" fill="#f2c49b" stroke="#6e462a" strokeWidth="1.6" />
        </g>

        {/* Harmless One Piece cartoon bonk star/puff */}
        <g ref={impactRef} style={{ opacity: 0 }}>
          <polygon
            points="0,-24 6,-9 22,-13 11,0 22,12 6,8 0,24 -6,8 -22,12 -11,0 -22,-13 -6,-9"
            fill="#fff3b0"
            stroke="#c9362b"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="0" r="6" fill="#ff9f43" />
          <circle cx="-18" cy="-16" r="3.5" fill="#fff8df" stroke="#6e462a" strokeWidth="1.4" />
          <circle cx="19" cy="-14" r="3" fill="#fff8df" stroke="#6e462a" strokeWidth="1.4" />
        </g>
      </svg>
    </>
  );
}
