import { Canvas } from "@react-three/fiber";
import type { EyeState } from "./Eye";
import Robot from "./Robot";
import CameraRig from "./CameraRig";

interface RobotSceneProps {
  eyeState: EyeState;
  zoomed: boolean;
}

/**
 * The full 3D hero scene: dim, cold ambient light (keeps the dark
 * blue/black mood even where the eye isn't lighting things directly) a
 * single soft rim light from above/behind for a sense of depth, and the
 * robot + camera rig. Deliberately no OrbitControls or other user camera
 * manipulation, the camera is a storytelling device driven by scan
 * state (see CameraRig), not something the viewer should be able to spin
 * away from mid-scan.
 */
export default function RobotScene({ eyeState, zoomed }: RobotSceneProps) {
  return (
    <Canvas
      className="absolute inset-0"
      camera={{ position: [0, 1.3, 4.2], fov: 45 }}
      gl={{ antialias: true }}
    >
      <color attach="background" args={["#05070d"]} />
      <fog attach="fog" args={["#05070d", 4, 12]} />
      <ambientLight intensity={0.25} color="#3f5c94" />
      <directionalLight position={[2, 4, 3]} intensity={0.4} color="#6b8fd4" />
      <Robot eyeState={eyeState} />
      <CameraRig zoomed={zoomed} />
    </Canvas>
  );
}
