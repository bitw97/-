import React, { useState, useEffect, useRef, useCallback } from 'react';
import { PlayerColor } from '../types/nardi';
import { soundManager } from '../utils/audio';
import { DiceSkin, DICE_SKINS } from '../types/themes';

interface PhysicsDiceBoardProps {
  currentTurnPlayer: PlayerColor;
  isRolling: boolean;
  dice: number[];
  remainingDice: number[];
  canRoll: boolean;
  isAITurn: boolean;
  diceSkin?: DiceSkin;
  overrideRoll?: () => [number, number] | null;
  onRollStart?: () => void;
  onRollTriggered: (d1: number, d2: number) => void;
  onDieClick?: (val: number) => void;
}

interface DiePhysics {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  val: number;
}

const DOT_MAP: Record<number, number[][]> = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [0, 2],
    [2, 0],
    [2, 2],
  ],
  5: [
    [0, 0],
    [0, 2],
    [1, 1],
    [2, 0],
    [2, 2],
  ],
  6: [
    [0, 0],
    [0, 2],
    [1, 0],
    [1, 2],
    [2, 0],
    [2, 2],
  ],
};

// Exact Euler rotations that align each cube face cleanly towards the camera (+Z)
const RESTING_ROTATIONS: Record<number, { rotX: number; rotY: number }> = {
  1: { rotX: 0, rotY: 0 },
  6: { rotX: 0, rotY: 180 },
  3: { rotX: 0, rotY: -90 },
  4: { rotX: 0, rotY: 90 },
  2: { rotX: -90, rotY: 0 },
  5: { rotX: 90, rotY: 0 },
};

/**
 * Unbiased cryptographic 1..6 die roll with fallback to Math.random
 */
export function rollFairDie(): number {
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    const maxValid = Math.floor(0xffffffff / 6) * 6;
    let rand = 0;
    do {
      window.crypto.getRandomValues(arr);
      rand = arr[0];
    } while (rand >= maxValid);
    return (rand % 6) + 1;
  }
  return Math.floor(Math.random() * 6) + 1;
}

export const PhysicsDiceBoard: React.FC<PhysicsDiceBoardProps> = ({
  currentTurnPlayer,
  isRolling,
  dice,
  remainingDice,
  canRoll,
  isAITurn,
  diceSkin,
  overrideRoll,
  onRollStart,
  onRollTriggered,
  onDieClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const isAnimatingRef = useRef<boolean>(false);

  // Direct DOM refs for zero-React-rerender 60-120fps GPU animation
  const dieWrapRefs = useRef<[HTMLDivElement | null, HTMLDivElement | null]>([null, null]);
  const dieCubeRefs = useRef<[HTMLDivElement | null, HTMLDivElement | null]>([null, null]);
  const dieShadowRefs = useRef<[HTMLDivElement | null, HTMLDivElement | null]>([null, null]);

  const dieSize = 26;
  const halfSize = dieSize / 2;

  const [isInteracting, setIsInteracting] = useState<boolean>(false);
  const [isDeviceShaking, setIsDeviceShaking] = useState<boolean>(false);
  const [isLocallyVisible, setIsLocallyVisible] = useState<boolean>(false);

  const shakeBasePosRef = useRef<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const lastShakeSoundTimeRef = useRef<number>(0);

  const dragInfoRef = useRef<{
    startX: number;
    startY: number;
    initD1: { x: number; y: number };
    initD2: { x: number; y: number };
    lastX: number;
    lastY: number;
    lastTime: number;
    vx: number;
    vy: number;
    hasMoved: boolean;
    lastClackTime: number;
  }>({
    startX: 0,
    startY: 0,
    initD1: { x: 64, y: 84 },
    initD2: { x: 106, y: 92 },
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    vx: 0,
    vy: 0,
    hasMoved: false,
    lastClackTime: 0,
  });

  const dicePhysicsRef = useRef<[DiePhysics, DiePhysics]>([
    {
      x: 64,
      y: 84,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rotX: RESTING_ROTATIONS[dice[0] || 3].rotX,
      rotY: RESTING_ROTATIONS[dice[0] || 3].rotY,
      rotZ: -8,
      val: dice[0] || 3,
    },
    {
      x: 106,
      y: 92,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rotX: RESTING_ROTATIONS[dice[1] || 5].rotX,
      rotY: RESTING_ROTATIONS[dice[1] || 5].rotY,
      rotZ: 10,
      val: dice[1] || 5,
    },
  ]);

  const onRollTriggeredRef = useRef(onRollTriggered);
  onRollTriggeredRef.current = onRollTriggered;
  const onRollStartRef = useRef(onRollStart);
  onRollStartRef.current = onRollStart;
  const overrideRollRef = useRef(overrideRoll);
  overrideRollRef.current = overrideRoll;

  const applyDieTransformsToDOM = useCallback(() => {
    const state = dicePhysicsRef.current;
    for (let i = 0; i < 2; i++) {
      const d = state[i];
      const wrap = dieWrapRefs.current[i];
      const cube = dieCubeRefs.current[i];
      const shadow = dieShadowRefs.current[i];

      if (wrap) {
        const liftScale = 1 + Math.min(0.42, d.z * 0.011);
        const visualY = d.y - halfSize - d.z * 0.72;
        const visualX = d.x - halfSize;
        wrap.style.transform = `translate3d(${visualX.toFixed(2)}px, ${visualY.toFixed(
          2
        )}px, 0) scale(${liftScale.toFixed(3)})`;
      }
      if (cube) {
        cube.style.transform = `rotateX(${d.rotX.toFixed(2)}deg) rotateY(${d.rotY.toFixed(
          2
        )}deg) rotateZ(${d.rotZ.toFixed(2)}deg)`;
      }
      if (shadow) {
        const shadowOffset = 4 + d.z * 0.45;
        const shadowScale = Math.max(0.6, 1 - d.z * 0.01);
        const shadowOpacity = Math.max(0.22, 0.58 - d.z * 0.012);
        shadow.style.transform = `translate3d(0, ${shadowOffset.toFixed(1)}px, 0) scale(${shadowScale.toFixed(
          2
        )})`;
        shadow.style.opacity = `${shadowOpacity.toFixed(2)}`;
      }
    }
  }, [halfSize]);

  const stopAnimations = useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    isAnimatingRef.current = false;
  }, []);

  useEffect(() => {
    return () => {
      stopAnimations();
    };
  }, [currentTurnPlayer, stopAnimations]);

  // Center dice cleanly within this half-board container when turn changes
  useEffect(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    if (w > 60 && h > 60) {
      dicePhysicsRef.current[0].x = w * 0.38;
      dicePhysicsRef.current[0].y = h * 0.5;
      dicePhysicsRef.current[0].z = 0;
      dicePhysicsRef.current[1].x = w * 0.62;
      dicePhysicsRef.current[1].y = h * 0.5;
      dicePhysicsRef.current[1].z = 0;
      applyDieTransformsToDOM();
    }
  }, [currentTurnPlayer, applyDieTransformsToDOM]);

  // Sync resting face when parent provides explicit dice while idle
  useEffect(() => {
    if (dice.length >= 2 && !isAnimatingRef.current && !isRolling) {
      const r1 = RESTING_ROTATIONS[dice[0]] || { rotX: 0, rotY: 0 };
      const r2 = RESTING_ROTATIONS[dice[1]] || { rotX: 0, rotY: 0 };
      dicePhysicsRef.current[0].val = dice[0];
      dicePhysicsRef.current[0].rotX = r1.rotX;
      dicePhysicsRef.current[0].rotY = r1.rotY;
      dicePhysicsRef.current[0].rotZ = -7;
      dicePhysicsRef.current[0].z = 0;

      dicePhysicsRef.current[1].val = dice[1];
      dicePhysicsRef.current[1].rotX = r2.rotX;
      dicePhysicsRef.current[1].rotY = r2.rotY;
      dicePhysicsRef.current[1].rotZ = 9;
      dicePhysicsRef.current[1].z = 0;

      applyDieTransformsToDOM();
    }
  }, [dice, isRolling, applyDieTransformsToDOM]);

  // Ensure initial DOM transform sync once visible
  useEffect(() => {
    if (isRolling || isLocallyVisible || isInteracting || isDeviceShaking) {
      applyDieTransformsToDOM();
    }
  }, [isRolling, isLocallyVisible, isInteracting, isDeviceShaking, applyDieTransformsToDOM]);

  /**
   * Time-based (dt-normalized) silky 60/120fps physics throw with Z-height parabolic bounces,
   * elastic wall & die-to-die collisions, and smooth cubic ease-out onto the exact rolled face.
   */
  const launchDice = useCallback(
    (impulseX: number = 0, impulseY: number = 0) => {
      if (!containerRef.current) return;
      if (isAnimatingRef.current) return;

      stopAnimations();
      isAnimatingRef.current = true;
      setIsLocallyVisible(true);

      const rect = containerRef.current.getBoundingClientRect();
      const w = Math.max(140, rect.width || 240);
      const h = Math.max(180, rect.height || 320);

      soundManager.playDiceRoll();
      soundManager.triggerHaptic('medium');

      const overridden = overrideRollRef.current ? overrideRollRef.current() : null;
      const finalV1 = overridden ? overridden[0] : rollFairDie();
      const finalV2 = overridden ? overridden[1] : rollFairDie();

      const rest1 = RESTING_ROTATIONS[finalV1];
      const rest2 = RESTING_ROTATIONS[finalV2];

      const cur0 = dicePhysicsRef.current[0];
      const cur1 = dicePhysicsRef.current[1];

      const startX1 = Math.max(dieSize, Math.min(w - dieSize, cur0.x || w * 0.36));
      const startY1 = Math.max(dieSize, Math.min(h - dieSize, cur0.y || h * 0.5));
      const startX2 = Math.max(dieSize, Math.min(w - dieSize, cur1.x || w * 0.64));
      const startY2 = Math.max(dieSize, Math.min(h - dieSize, cur1.y || h * 0.5));

      const dir1 = Math.random() > 0.5 ? 1 : -1;
      const dir2 = Math.random() > 0.5 ? 1 : -1;

      // Velocities in px per 16.667ms normalized frame
      const d1: DiePhysics = {
        x: startX1,
        y: startY1,
        z: 18,
        vx: (Math.random() * 4.6 + 3.2) * dir1 + impulseX * 0.16,
        vy: (Math.random() * 4.4 + 3.0) * (Math.random() > 0.5 ? 1 : -1) + impulseY * 0.16,
        vz: 4.8 + Math.random() * 1.4,
        rotX: cur0.rotX % 360,
        rotY: cur0.rotY % 360,
        rotZ: cur0.rotZ % 360,
        val: finalV1,
      };

      const d2: DiePhysics = {
        x: startX2,
        y: startY2,
        z: 22,
        vx: (Math.random() * 4.6 + 3.2) * -dir1 + impulseX * 0.16,
        vy: (Math.random() * 4.4 + 3.0) * dir2 + impulseY * 0.16,
        vz: 5.4 + Math.random() * 1.4,
        rotX: cur1.rotX % 360,
        rotY: cur1.rotY % 360,
        rotZ: cur1.rotZ % 360,
        val: finalV2,
      };

      const initRot1 = { x: d1.rotX, y: d1.rotY, z: d1.rotZ };
      const initRot2 = { x: d2.rotX, y: d2.rotY, z: d2.rotZ };

      // Full multi-axis tumble (2-3 rotations) settling smoothly to exact resting face
      const target1 = {
        x: rest1.rotX + 720 * dir1,
        y: rest1.rotY + 720 * (Math.random() > 0.5 ? 1 : -1),
        z: (Math.random() - 0.5) * 18,
      };
      const target2 = {
        x: rest2.rotX + 1080 * dir2,
        y: rest2.rotY + 720 * (Math.random() > 0.5 ? 1 : -1),
        z: (Math.random() - 0.5) * 18,
      };

      const durationMs = 920; // silky ~0.92s throw regardless of monitor Hz
      const startTime = performance.now();
      let lastTime = startTime;
      const pad = halfSize + 6;
      const bounceE = 0.64;
      const gravity = 0.58; // pulls Z down per normalized 16.67ms frame
      let lastWallSoundTime = 0;

      const step = (now: number) => {
        const elapsed = now - startTime;
        const dtNorm = Math.min(2.2, Math.max(0.25, (now - lastTime) / 16.6667));
        lastTime = now;

        const progress = Math.min(1, elapsed / durationMs);
        // Smooth quartic ease-out for rotation so dice roll smoothly and settle without snap
        const rotEase = 1 - Math.pow(1 - progress, 4);

        // 1. Z-height parabolic bounce physics
        [d1, d2].forEach(d => {
          d.vz -= gravity * dtNorm;
          d.z += d.vz * dtNorm;
          if (d.z <= 0) {
            d.z = 0;
            if (Math.abs(d.vz) > 1.25) {
              d.vz = Math.abs(d.vz) * 0.48;
              if (now - lastWallSoundTime > 65) {
                soundManager.playDiceBounce(Math.min(1.1, d.vz * 0.22));
                lastWallSoundTime = now;
              }
            } else {
              d.vz = 0;
            }
          }
        });

        // 2. 2D planar motion with realistic sliding friction when touching wood (z === 0)
        d1.x += d1.vx * dtNorm;
        d1.y += d1.vy * dtNorm;
        d2.x += d2.vx * dtNorm;
        d2.y += d2.vy * dtNorm;

        const friction1 = d1.z > 0.5 ? Math.pow(0.988, dtNorm) : Math.pow(0.935, dtNorm);
        const friction2 = d2.z > 0.5 ? Math.pow(0.988, dtNorm) : Math.pow(0.935, dtNorm);
        d1.vx *= friction1;
        d1.vy *= friction1;
        d2.vx *= friction2;
        d2.vy *= friction2;

        // 3. Elastic wall rebounds
        [d1, d2].forEach(d => {
          let hit = false;
          if (d.x < pad) {
            d.x = pad;
            d.vx = Math.abs(d.vx) * bounceE;
            hit = true;
          } else if (d.x > w - pad) {
            d.x = w - pad;
            d.vx = -Math.abs(d.vx) * bounceE;
            hit = true;
          }
          if (d.y < pad) {
            d.y = pad;
            d.vy = Math.abs(d.vy) * bounceE;
            hit = true;
          } else if (d.y > h - pad) {
            d.y = h - pad;
            d.vy = -Math.abs(d.vy) * bounceE;
            hit = true;
          }
          if (hit && now - lastWallSoundTime > 70) {
            soundManager.playDiceBounce(Math.min(1, Math.hypot(d.vx, d.vy) * 0.16));
            lastWallSoundTime = now;
          }
        });

        // 4. Die-to-die elastic collision
        const dx = d2.x - d1.x;
        const dy = d2.y - d1.y;
        const dist = Math.hypot(dx, dy);
        const minSep = dieSize + 5;
        if (dist < minSep && dist > 0.001) {
          const overlap = minSep - dist;
          const nx = dx / dist;
          const ny = dy / dist;

          d1.x = Math.max(pad, Math.min(w - pad, d1.x - (nx * overlap) / 2));
          d1.y = Math.max(pad, Math.min(h - pad, d1.y - (ny * overlap) / 2));
          d2.x = Math.max(pad, Math.min(w - pad, d2.x + (nx * overlap) / 2));
          d2.y = Math.max(pad, Math.min(h - pad, d2.y + (ny * overlap) / 2));

          const kx = d1.vx - d2.vx;
          const ky = d1.vy - d2.vy;
          const p = nx * kx + ny * ky;
          if (p > 0) {
            d1.vx -= p * nx * 0.72;
            d1.vy -= p * ny * 0.72;
            d2.vx += p * nx * 0.72;
            d2.vy += p * ny * 0.72;
            if (now - lastWallSoundTime > 75) {
              soundManager.playDiceCollision();
              soundManager.triggerHaptic('light');
              lastWallSoundTime = now;
            }
          }
        }

        // 5. Smooth 3D rotation interpolation
        d1.rotX = initRot1.x + (target1.x - initRot1.x) * rotEase;
        d1.rotY = initRot1.y + (target1.y - initRot1.y) * rotEase;
        d1.rotZ = initRot1.z + (target1.z - initRot1.z) * rotEase;

        d2.rotX = initRot2.x + (target2.x - initRot2.x) * rotEase;
        d2.rotY = initRot2.y + (target2.y - initRot2.y) * rotEase;
        d2.rotZ = initRot2.z + (target2.z - initRot2.z) * rotEase;

        dicePhysicsRef.current[0] = d1;
        dicePhysicsRef.current[1] = d2;
        applyDieTransformsToDOM();

        if (progress < 1) {
          animFrameRef.current = requestAnimationFrame(step);
        } else {
          // Exact resting orientation with zero snap jump
          d1.z = 0;
          d1.vx = 0;
          d1.vy = 0;
          d1.rotX = rest1.rotX;
          d1.rotY = rest1.rotY;
          d1.rotZ = target1.z;

          d2.z = 0;
          d2.vx = 0;
          d2.vy = 0;
          d2.rotX = rest2.rotX;
          d2.rotY = rest2.rotY;
          d2.rotZ = target2.z;

          dicePhysicsRef.current[0] = d1;
          dicePhysicsRef.current[1] = d2;
          applyDieTransformsToDOM();

          soundManager.playDiceBounce(0.35);
          soundManager.triggerHaptic('light');

          // Hold settled dice cleanly for 320ms before moving to tray
          settleTimerRef.current = window.setTimeout(() => {
            isAnimatingRef.current = false;
            setIsLocallyVisible(false);
            onRollTriggeredRef.current(finalV1, finalV2);
          }, 320);
        }
      };

      animFrameRef.current = requestAnimationFrame(step);
    },
    [dieSize, halfSize, stopAnimations, applyDieTransformsToDOM]
  );

  useEffect(() => {
    if (isRolling && !isAnimatingRef.current) {
      launchDice(0, 0);
    } else if (!isRolling && !isAnimatingRef.current) {
      setIsLocallyVisible(false);
    }
  }, [isRolling, launchDice]);

  // Phone shake detection
  useEffect(() => {
    if (!canRoll || isAITurn || isRolling) return;

    let lastX = 0;
    let lastY = 0;
    let lastZ = 0;
    let lastTime = 0;
    let shakeEndTimer: number | null = null;
    let isShakingActive = false;
    let accumImpulseX = 0;
    let accumImpulseY = 0;

    const handleMotion = (event: DeviceMotionEvent) => {
      const current = event.accelerationIncludingGravity;
      if (!current || current.x === null || current.y === null || current.z === null) return;

      const now = Date.now();
      if (lastTime === 0) {
        lastX = current.x;
        lastY = current.y;
        lastZ = current.z;
        lastTime = now;
        return;
      }

      if (now - lastTime > 85) {
        const diffTime = now - lastTime;
        lastTime = now;

        const deltaX = current.x - lastX;
        const deltaY = current.y - lastY;
        const deltaZ = current.z - lastZ;
        const speed =
          ((Math.abs(deltaX) + Math.abs(deltaY) + Math.abs(deltaZ)) / diffTime) * 10000;

        if (speed > 750) {
          isShakingActive = true;
          accumImpulseX += deltaX * 1.4;
          accumImpulseY += deltaY * 1.4;

          if (!shakeBasePosRef.current) {
            shakeBasePosRef.current = {
              x1: dicePhysicsRef.current[0].x,
              y1: dicePhysicsRef.current[0].y,
              x2: dicePhysicsRef.current[1].x,
              y2: dicePhysicsRef.current[1].y,
            };
            setIsDeviceShaking(true);
          }

          const base = shakeBasePosRef.current;
          const jitter = Math.min(20, Math.max(6, speed / 45));

          const d0 = dicePhysicsRef.current[0];
          const d1 = dicePhysicsRef.current[1];
          d0.x = base.x1 + (Math.random() - 0.5) * jitter;
          d0.y = base.y1 + (Math.random() - 0.5) * jitter;
          d0.z = 8;
          d0.rotX += (Math.random() - 0.5) * 40;
          d0.rotY += (Math.random() - 0.5) * 40;
          d0.rotZ += (Math.random() - 0.5) * 30;

          d1.x = base.x2 + (Math.random() - 0.5) * jitter;
          d1.y = base.y2 + (Math.random() - 0.5) * jitter;
          d1.z = 8;
          d1.rotX += (Math.random() - 0.5) * 40;
          d1.rotY += (Math.random() - 0.5) * 40;
          d1.rotZ += (Math.random() - 0.5) * 30;

          applyDieTransformsToDOM();

          if (now - lastShakeSoundTimeRef.current > 120) {
            soundManager.playDiceShake();
            soundManager.triggerHaptic('light');
            lastShakeSoundTimeRef.current = now;
          }

          if (shakeEndTimer) window.clearTimeout(shakeEndTimer);

          shakeEndTimer = window.setTimeout(() => {
            if (isShakingActive && canRoll && !isRolling && !isAnimatingRef.current) {
              isShakingActive = false;
              setIsDeviceShaking(false);
              shakeBasePosRef.current = null;
              const impulseX = Math.max(-14, Math.min(14, accumImpulseX));
              const impulseY = Math.max(-14, Math.min(14, accumImpulseY));
              onRollStartRef.current?.();
              launchDice(impulseX, impulseY);
            }
          }, 360);
        }

        lastX = current.x;
        lastY = current.y;
        lastZ = current.z;
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    return () => {
      window.removeEventListener('devicemotion', handleMotion);
      if (shakeEndTimer) window.clearTimeout(shakeEndTimer);
    };
  }, [canRoll, isAITurn, isRolling, launchDice, applyDieTransformsToDOM]);

  // Pointer Drag-to-Throw (zero React state changes during move)
  const handlePointerDown = (e: React.PointerEvent) => {
    if (!canRoll || isAITurn || isRolling || isAnimatingRef.current) return;

    try {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}

    setIsInteracting(true);
    const now = performance.now();

    dragInfoRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initD1: { x: dicePhysicsRef.current[0].x, y: dicePhysicsRef.current[0].y },
      initD2: { x: dicePhysicsRef.current[1].x, y: dicePhysicsRef.current[1].y },
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: now,
      vx: 0,
      vy: 0,
      hasMoved: false,
      lastClackTime: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isInteracting || isRolling || isAnimatingRef.current) return;
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const w = rect.width || 240;
    const h = rect.height || 320;
    const pad = halfSize + 4;

    const dx = e.clientX - dragInfoRef.current.startX;
    const dy = e.clientY - dragInfoRef.current.startY;

    const now = performance.now();
    const dt = Math.max(now - dragInfoRef.current.lastTime, 8);
    const instVx = ((e.clientX - dragInfoRef.current.lastX) / dt) * 16;
    const instVy = ((e.clientY - dragInfoRef.current.lastY) / dt) * 16;

    dragInfoRef.current.vx = dragInfoRef.current.vx * 0.4 + instVx * 0.6;
    dragInfoRef.current.vy = dragInfoRef.current.vy * 0.4 + instVy * 0.6;
    dragInfoRef.current.lastX = e.clientX;
    dragInfoRef.current.lastY = e.clientY;
    dragInfoRef.current.lastTime = now;

    if (Math.hypot(dx, dy) > 4) {
      dragInfoRef.current.hasMoved = true;
    }

    if (dragInfoRef.current.hasMoved) {
      let newX1 = Math.max(pad, Math.min(w - pad, dragInfoRef.current.initD1.x + dx));
      let newY1 = Math.max(pad, Math.min(h - pad, dragInfoRef.current.initD1.y + dy));
      let newX2 = Math.max(pad, Math.min(w - pad, dragInfoRef.current.initD2.x + dx));
      let newY2 = Math.max(pad, Math.min(h - pad, dragInfoRef.current.initD2.y + dy));

      const sepX = newX2 - newX1;
      const sepY = newY2 - newY1;
      const dist = Math.hypot(sepX, sepY);
      const minDist = dieSize + 4;

      let rotZ1 = -8 + dx * 0.25;
      let rotZ2 = 10 + dx * 0.25;

      if (dist < minDist && dist > 0.001) {
        const overlap = (minDist - dist) / 2;
        const nx = sepX / dist;
        const ny = sepY / dist;
        newX1 -= nx * overlap;
        newY1 -= ny * overlap;
        newX2 += nx * overlap;
        newY2 += ny * overlap;

        rotZ1 += ny * 14;
        rotZ2 -= ny * 14;

        const speed = Math.hypot(instVx, instVy);
        if (speed > 4 && now - dragInfoRef.current.lastClackTime > 120) {
          soundManager.playDiceCollision();
          soundManager.triggerHaptic('light');
          dragInfoRef.current.lastClackTime = now;
        }
      }

      dicePhysicsRef.current[0].x = newX1;
      dicePhysicsRef.current[0].y = newY1;
      dicePhysicsRef.current[0].z = 12;
      dicePhysicsRef.current[0].rotZ = rotZ1;

      dicePhysicsRef.current[1].x = newX2;
      dicePhysicsRef.current[1].y = newY2;
      dicePhysicsRef.current[1].z = 12;
      dicePhysicsRef.current[1].rotZ = rotZ2;

      applyDieTransformsToDOM();
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isInteracting) return;
    setIsInteracting(false);

    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}

    if (!canRoll || isAITurn || isRolling || isAnimatingRef.current) return;

    const { vx, vy, hasMoved } = dragInfoRef.current;
    const speed = Math.hypot(vx, vy);

    let impulseX = 0;
    let impulseY = 0;

    if (hasMoved && speed > 2.5) {
      impulseX = Math.max(-28, Math.min(28, vx * 1.4));
      impulseY = Math.max(-28, Math.min(28, vy * 1.4));
    } else {
      const angle = Math.random() * Math.PI * 2;
      const force = 12 + Math.random() * 8;
      impulseX = Math.cos(angle) * force;
      impulseY = Math.sin(angle) * force;
    }

    onRollStartRef.current?.();
    launchDice(impulseX, impulseY);
  };

  const renderCubeFace = (value: number, transform: string) => {
    const dots = DOT_MAP[value] || [];
    const activeSkin = diceSkin || DICE_SKINS.classic_bone;

    return (
      <div
        className={`absolute inset-0 rounded-[4px] border ${activeSkin.border} flex items-center justify-center select-none`}
        style={{
          width: `${dieSize}px`,
          height: `${dieSize}px`,
          transform,
          backfaceVisibility: 'hidden',
          background: activeSkin.faceBg,
          boxShadow: activeSkin.shadow,
        }}
      >
        <div className="w-[18px] h-[18px] grid grid-cols-3 grid-rows-3 gap-[1.5px] pointer-events-none items-center justify-center">
          {[0, 1, 2].map(r =>
            [0, 1, 2].map(c => {
              const hasDot = dots.some(([dr, dc]) => dr === r && dc === c);
              return (
                <div key={`${r}-${c}`} className="flex items-center justify-center w-full h-full">
                  {hasDot && (
                    <div
                      className={`w-[3.6px] h-[3.6px] rounded-full shadow-inner ${
                        value === 1 ? activeSkin.oneDotColor : activeSkin.dotColor
                      }`}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  const showActiveDiceOnBoard =
    isRolling || isLocallyVisible || isInteracting || isDeviceShaking;

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative w-full h-full rounded-xl overflow-hidden select-none transition-all ${
        canRoll && !isAITurn && !isRolling
          ? 'pointer-events-auto cursor-grab active:cursor-grabbing'
          : 'pointer-events-none'
      }`}
      style={{ touchAction: canRoll && !isAITurn ? 'none' : 'auto' }}
    >
      {isDeviceShaking && (
        <div className="absolute inset-x-2 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center pointer-events-none animate-bounce">
          <div className="py-1.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-stone-950 text-xs font-black shadow-xl border border-yellow-200 flex items-center gap-1.5">
            <span>ТРУСІТЬ... ЗУПИНІТЬ ДЛЯ КИДКА!</span>
          </div>
        </div>
      )}

      {showActiveDiceOnBoard &&
        [0, 1].map(idx => {
          const val = dicePhysicsRef.current[idx].val;
          const isUsed = !remainingDice.includes(val);

          return (
            <div
              key={idx}
              ref={el => {
                dieWrapRefs.current[idx] = el;
              }}
              onClick={() => {
                if (onDieClick && !isUsed && !canRoll) {
                  onDieClick(val);
                }
              }}
              className="absolute top-0 left-0 opacity-100 will-change-transform"
              style={{
                width: `${dieSize}px`,
                height: `${dieSize}px`,
                perspective: '650px',
              }}
            >
              <div
                ref={el => {
                  dieShadowRefs.current[idx] = el;
                }}
                className="absolute inset-0 rounded-full bg-black/60 blur-[3px] -z-10 pointer-events-none will-change-transform"
              />

              <div
                ref={el => {
                  dieCubeRefs.current[idx] = el;
                }}
                className="w-full h-full relative will-change-transform"
                style={{
                  transformStyle: 'preserve-3d',
                }}
              >
                {renderCubeFace(1, `translateZ(${halfSize}px)`)}
                {renderCubeFace(6, `rotateY(180deg) translateZ(${halfSize}px)`)}
                {renderCubeFace(3, `rotateY(90deg) translateZ(${halfSize}px)`)}
                {renderCubeFace(4, `rotateY(-90deg) translateZ(${halfSize}px)`)}
                {renderCubeFace(2, `rotateX(90deg) translateZ(${halfSize}px)`)}
                {renderCubeFace(5, `rotateX(-90deg) translateZ(${halfSize}px)`)}
              </div>
            </div>
          );
        })}
    </div>
  );
};
