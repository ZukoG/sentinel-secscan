import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

export type EyeState = "idle" | "scanning" | "off";

interface EyeProps {
  position: [number, number, number];
  state: EyeState;
  radius?: number;
}

const IDLE_COLOR = new THREE.Color("#ff2b2b");
const OFF_COLOR = new THREE.Color("#1a0d0d");

/**
 * The scanning eye: an emissive sphere plus a point light so it actually
 * lights the surrounding robot geometry, not just looks bright itself.
 * While state === "scanning" (a real scan is in flight, polled from the
 * backend, see ScanFlow.tsx), the emissive color cycles through the
 * red/ember/white-hot range on every frame, "busy" feedback with no
 * fixed duration since the real scan's length isn't known in advance.
 */
export default function Eye({ position, state, radius = 0.22 }: EyeProps) {
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const cycle = useRef(0);

  useFrame((_, delta) => {
    const material = materialRef.current;
    const light = lightRef.current;
    if (!material || !light) return;

    if (state === "scanning") {
      cycle.current += delta * 2.2;
      // Hue cycles across a narrow red-to-deep-orange band (0 to ~0.035
      // on the HSL wheel, under 15 degrees) rather than the full rainbow,
      // it should still read as "the same red eye, working hard", not
      // change identity. Kept well short of yellow (~0.08) deliberately:
      // with no renderer tone mapping configured, emissiveIntensity above
      // 1 pushes RGB channels past 1.0 and they clip, so a hue that lets
      // the green channel rise alongside red clips to a washed-out
      // cream/white up close instead of staying red/orange.
      const hue = ((Math.sin(cycle.current) + 1) / 2) * 0.035;
      const color = new THREE.Color().setHSL(hue, 1, 0.5);
      material.emissive.copy(color);
      material.emissiveIntensity = 1.6 + Math.sin(cycle.current * 3) * 0.4;
      light.color.copy(color);
      light.intensity = 2.2 + Math.sin(cycle.current * 3) * 0.6;
    } else if (state === "idle") {
      material.emissive.copy(IDLE_COLOR);
      material.emissiveIntensity = 1.4;
      light.color.copy(IDLE_COLOR);
      light.intensity = 1.8;
    } else {
      material.emissive.copy(OFF_COLOR);
      material.emissiveIntensity = 0.2;
      light.intensity = 0.05;
    }
  });

  return (
    <group position={position}>
      <mesh>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshStandardMaterial
          ref={materialRef}
          color="#120404"
          emissive={IDLE_COLOR}
          emissiveIntensity={1.4}
          roughness={0.2}
          metalness={0.1}
        />
      </mesh>
      <pointLight ref={lightRef} color={IDLE_COLOR} intensity={1.8} distance={3} />
    </group>
  );
}
