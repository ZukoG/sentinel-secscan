import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

export type EyeState = "idle" | "scanning" | "off";

interface EyeProps {
  position: [number, number, number];
  state: EyeState;
  radius?: number;
}

const WHITE = new THREE.Color("#eaf2ff");
const HEARTBEAT_BLUE = new THREE.Color("#2ea7ff");
const OFF_COLOR = new THREE.Color("#15171c");

const TUBE_RADIUS = 0.045;

/**
 * A ring-light "eye", a torus rather than a filled sphere, with a dark
 * disc recessed in its hole so it reads as a projector/angel-eye style
 * headlight ring (reference: a white LED ring on a black center) instead
 * of a glowing ball. Both of the robot's eyes use this same component
 * at the same radius, so they match in idle: identity ("same size")
 * matters more here than which one is "the" scanning eye.
 *
 * Only the eye CameraRig actually zooms into (state driven from
 * ScanFlow) changes behavior: while state === "scanning" it pulses a
 * heartbeat-style blue (two quick beats then a pause, not a smooth
 * sine) rather than cycling through colors, "actively working" read as
 * a pulse monitor rather than a gentle breathing glow. The other eye is
 * always passed state="idle" and just stays a steady white ring.
 */
export default function Eye({ position, state, radius = 0.17 }: EyeProps) {
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const heartbeat = useRef(0);

  useFrame((_, delta) => {
    const material = materialRef.current;
    const light = lightRef.current;
    if (!material || !light) return;

    if (state === "scanning") {
      heartbeat.current += delta;
      const t = heartbeat.current % 1.1;
      const beat =
        t < 0.15
          ? Math.sin((t / 0.15) * Math.PI)
          : t < 0.3
            ? Math.sin(((t - 0.15) / 0.15) * Math.PI) * 0.7
            : 0;
      material.emissive.copy(HEARTBEAT_BLUE);
      material.emissiveIntensity = 1.6 + beat * 2.4;
      light.color.copy(HEARTBEAT_BLUE);
      light.intensity = 1.2 + beat * 2.2;
    } else if (state === "idle") {
      material.emissive.copy(WHITE);
      material.emissiveIntensity = 1.8;
      light.color.copy(WHITE);
      light.intensity = 1.6;
    } else {
      material.emissive.copy(OFF_COLOR);
      material.emissiveIntensity = 0.2;
      light.intensity = 0.05;
    }
  });

  return (
    <group position={position}>
      <mesh>
        <torusGeometry args={[radius, TUBE_RADIUS, 16, 48]} />
        <meshStandardMaterial
          ref={materialRef}
          color="#1a1c22"
          emissive={WHITE}
          emissiveIntensity={1.8}
          roughness={0.3}
          metalness={0.2}
        />
      </mesh>
      {/* Recessed dark disc in the ring's hole, matching the reference's
          near-black center rather than letting the head's own (lighter)
          chrome show through. */}
      <mesh position={[0, 0, -0.012]}>
        <circleGeometry args={[radius - TUBE_RADIUS * 0.3, 32]} />
        <meshStandardMaterial color="#05070a" roughness={0.6} metalness={0.1} />
      </mesh>
      <pointLight ref={lightRef} color={WHITE} intensity={1.6} distance={3} />
    </group>
  );
}
