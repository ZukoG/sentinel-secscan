import { RoundedBox } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type * as THREE from "three";
import Eye, { type EyeState } from "./Eye";

interface RobotProps {
  eyeState: EyeState;
  tiltEnabled: boolean;
}

const CHROME = { color: "#283a5e", roughness: 0.16, metalness: 0.95 };
const CHROME_DARK = { color: "#141b2e", roughness: 0.22, metalness: 0.92 };
const ACCENT = { color: "#4a6bab", roughness: 0.12, metalness: 0.95 };

// How far the click-and-drag tilt is allowed to turn the robot, in
// radians. Kept small ("slightly turned", per the brief) rather than a
// free orbit, which would fight with CameraRig's own scan-driven framing.
const MAX_YAW = 0.35;
const MAX_PITCH = 0.15;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

interface DragState {
  startX: number;
  startY: number;
  baseX: number;
  baseY: number;
}

/**
 * Click-and-hold on the idle robot and drag: it turns slightly toward
 * the cursor, a small "it's watching you" touch. Listens on the canvas
 * element directly (not the whole window) so it only fires for drags
 * that actually start on the 3D scene, not on the URL form/buttons
 * layered on top of it. Eases back to centered on release, and is
 * disabled entirely once a scan starts (tiltEnabled=false), since the
 * camera takes over framing the eye at that point.
 */
function useDragTilt(tiltEnabled: boolean) {
  const { gl } = useThree();
  const current = useRef({ x: 0, y: 0 });
  const target = useRef({ x: 0, y: 0 });
  const drag = useRef<DragState | null>(null);

  useEffect(() => {
    const canvas = gl.domElement;

    function handlePointerDown(event: PointerEvent) {
      if (!tiltEnabled || event.button !== 0) return;
      drag.current = {
        startX: event.clientX,
        startY: event.clientY,
        baseX: current.current.x,
        baseY: current.current.y,
      };
    }

    function handlePointerMove(event: PointerEvent) {
      if (!drag.current) return;
      const dx = (event.clientX - drag.current.startX) / window.innerWidth;
      const dy = (event.clientY - drag.current.startY) / window.innerHeight;
      target.current = {
        y: clamp(drag.current.baseY + dx * MAX_YAW * 2, -MAX_YAW, MAX_YAW),
        x: clamp(drag.current.baseX - dy * MAX_PITCH * 2, -MAX_PITCH, MAX_PITCH),
      };
    }

    function handlePointerUp() {
      drag.current = null;
      target.current = { x: 0, y: 0 };
    }

    canvas.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      canvas.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [gl, tiltEnabled]);

  useFrame((_, delta) => {
    if (!tiltEnabled) {
      target.current = { x: 0, y: 0 };
      drag.current = null;
    }
    const t = 1 - Math.exp(-6 * delta);
    current.current.x += (target.current.x - current.current.x) * t;
    current.current.y += (target.current.y - current.current.y) * t;
  });

  return current;
}

/**
 * One arm, built as shoulder/elbow joint spheres plus two capsule
 * segments rather than a single straight cylinder, so the silhouette
 * reads as an articulated android limb instead of a rigid rod. `side`
 * is -1 for the left arm, 1 for the right, mirroring every x offset and
 * the outward lean so both arms match.
 */
function Arm({ side }: { side: 1 | -1 }) {
  const tilt = side * 0.12;
  return (
    <group>
      <mesh position={[side * 0.95, 0.66, 0]}>
        <sphereGeometry args={[0.17, 24, 24]} />
        <meshStandardMaterial {...CHROME} />
      </mesh>
      <mesh position={[side * 0.98, 0.32, 0.03]} rotation={[0, 0, tilt]}>
        <capsuleGeometry args={[0.14, 0.46, 8, 16]} />
        <meshStandardMaterial {...CHROME} />
      </mesh>
      <mesh position={[side * 1.01, 0.02, 0.06]}>
        <sphereGeometry args={[0.13, 20, 20]} />
        <meshStandardMaterial {...CHROME_DARK} />
      </mesh>
      <mesh position={[side * 1.03, -0.28, 0.09]} rotation={[0, 0, tilt * 0.5]}>
        <capsuleGeometry args={[0.11, 0.42, 8, 16]} />
        <meshStandardMaterial {...CHROME_DARK} />
      </mesh>
      <mesh position={[side * 1.05, -0.56, 0.11]}>
        <capsuleGeometry args={[0.1, 0.12, 8, 16]} />
        <meshStandardMaterial {...CHROME_DARK} />
      </mesh>
    </group>
  );
}

/**
 * An original humanoid silhouette built entirely from primitive Three.js
 * geometry (rounded boxes, capsules, spheres with a glossy dark-chrome
 * material), deliberately not a reproduction of any existing android
 * character design (film or stage production) — same sci-fi mood (dark
 * chrome, one glowing red eye), nobody's IP. See ADR 0006.
 *
 * Favors rounded forms and jointed, segmented limbs over flat boxes and
 * single rigid cylinders so it reads as a sleek articulated android
 * rather than a blocky stand-in, while staying in the dark blue/black
 * palette the rest of the site already commits to.
 *
 * The right eye (the viewer's left as they face it) is the "scanning"
 * eye and glows red; the left eye stays dark metal, matching the user's
 * own description: one eye is red, and that's the one doing the work.
 */
export default function Robot({ eyeState, tiltEnabled }: RobotProps) {
  const tilt = useDragTilt(tiltEnabled);
  const tiltRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!tiltRef.current) return;
    tiltRef.current.rotation.x = tilt.current.x;
    tiltRef.current.rotation.y = tilt.current.y;
  });

  return (
    <group position={[0, -0.4, 0]} ref={tiltRef}>
      {/* Head */}
      <RoundedBox args={[0.88, 0.8, 0.85]} radius={0.14} smoothness={4} position={[0, 1.7, 0]} castShadow>
        <meshStandardMaterial {...CHROME} />
      </RoundedBox>

      {/* Dark, non-scanning eye */}
      <mesh position={[0.24, 1.75, 0.43]}>
        <sphereGeometry args={[0.16, 24, 24]} />
        <meshStandardMaterial color="#05070d" roughness={0.4} metalness={0.3} />
      </mesh>

      {/* The scanning eye */}
      <Eye position={[-0.24, 1.75, 0.43]} state={eyeState} />

      {/* Small temple sensor nodes, a bit of head detail beyond a plain block */}
      <mesh position={[-0.45, 1.68, 0]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.05, 0.12, 6, 12]} />
        <meshStandardMaterial {...ACCENT} />
      </mesh>
      <mesh position={[0.45, 1.68, 0]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.05, 0.12, 6, 12]} />
        <meshStandardMaterial {...ACCENT} />
      </mesh>

      {/* Neck */}
      <mesh position={[0, 1.22, 0]}>
        <capsuleGeometry args={[0.18, 0.14, 8, 16]} />
        <meshStandardMaterial {...CHROME_DARK} />
      </mesh>

      {/* Shoulders / upper torso */}
      <RoundedBox args={[1.6, 0.5, 0.75]} radius={0.12} smoothness={4} position={[0, 0.75, 0]} castShadow>
        <meshStandardMaterial {...CHROME} />
      </RoundedBox>

      {/* Torso */}
      <RoundedBox args={[1.25, 1.1, 0.7]} radius={0.16} smoothness={4} position={[0, 0.1, 0]} castShadow>
        <meshStandardMaterial {...CHROME_DARK} />
      </RoundedBox>

      <Arm side={-1} />
      <Arm side={1} />

      {/* Chest accent panel, a visual break in the plain torso box */}
      <RoundedBox args={[0.5, 0.6, 0.04]} radius={0.04} smoothness={4} position={[0, 0.2, 0.36]}>
        <meshStandardMaterial {...ACCENT} />
      </RoundedBox>
    </group>
  );
}
