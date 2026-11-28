import Eye, { type EyeState } from "./Eye";

interface RobotProps {
  eyeState: EyeState;
}

const METAL = { color: "#0f1626", roughness: 0.35, metalness: 0.85 };
const METAL_LIGHT = { color: "#1f2c4d", roughness: 0.3, metalness: 0.8 };

/**
 * An original humanoid silhouette built entirely from primitive Three.js
 * geometry (boxes, cylinders, spheres with a dark metallic material),
 * deliberately not a reproduction of the I, Robot film's robot design,
 * which is a copyrighted character. Same sci-fi mood (dark chrome, one
 * glowing red eye), nobody's IP: see ADR 0006 once it's written.
 *
 * The right eye (the viewer's left as they face it) is the "scanning"
 * eye and glows red; the left eye stays dark metal, matching the user's
 * own description: one eye is red, and that's the one doing the work.
 */
export default function Robot({ eyeState }: RobotProps) {
  return (
    <group position={[0, -0.4, 0]}>
      {/* Head */}
      <mesh position={[0, 1.7, 0]} castShadow>
        <boxGeometry args={[0.9, 0.8, 0.85]} />
        <meshStandardMaterial {...METAL} />
      </mesh>

      {/* Dark, non-scanning eye */}
      <mesh position={[0.24, 1.75, 0.43]}>
        <sphereGeometry args={[0.16, 24, 24]} />
        <meshStandardMaterial color="#05070d" roughness={0.4} metalness={0.3} />
      </mesh>

      {/* The scanning eye */}
      <Eye position={[-0.24, 1.75, 0.43]} state={eyeState} />

      {/* Neck */}
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.18, 0.22, 0.3, 16]} />
        <meshStandardMaterial {...METAL_LIGHT} />
      </mesh>

      {/* Shoulders / upper torso */}
      <mesh position={[0, 0.75, 0]} castShadow>
        <boxGeometry args={[1.6, 0.5, 0.75]} />
        <meshStandardMaterial {...METAL} />
      </mesh>

      {/* Torso */}
      <mesh position={[0, 0.1, 0]} castShadow>
        <boxGeometry args={[1.25, 1.1, 0.7]} />
        <meshStandardMaterial {...METAL_LIGHT} />
      </mesh>

      {/* Upper arms */}
      <mesh position={[-0.95, 0.5, 0]} rotation={[0, 0, 0.12]}>
        <cylinderGeometry args={[0.16, 0.14, 0.9, 16]} />
        <meshStandardMaterial {...METAL} />
      </mesh>
      <mesh position={[0.95, 0.5, 0]} rotation={[0, 0, -0.12]}>
        <cylinderGeometry args={[0.16, 0.14, 0.9, 16]} />
        <meshStandardMaterial {...METAL} />
      </mesh>

      {/* Chest accent panel, a visual break in the plain torso box */}
      <mesh position={[0, 0.2, 0.36]}>
        <boxGeometry args={[0.5, 0.6, 0.03]} />
        <meshStandardMaterial color="#2a3f6e" roughness={0.25} metalness={0.9} />
      </mesh>
    </group>
  );
}
