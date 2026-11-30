import { Canvas } from "@react-three/fiber";
import type { EyeState } from "./Eye";
import Robot from "./Robot";
import CameraRig from "./CameraRig";

interface RobotSceneProps {
  eyeState: EyeState;
  zoomed: boolean;
}

/**
 * The full 3D hero scene: dim, cold ambient light (keeps the robot's own
 * dark blue/black material reading correctly regardless of what's behind
 * it) a single soft rim light from above/behind for a sense of depth,
 * and the robot + camera rig. Deliberately no OrbitControls or other
 * user camera manipulation, the camera is a storytelling device driven
 * by scan state (see CameraRig), not something the viewer should be
 * able to spin away from mid-scan.
 *
 * No solid scene background color: the canvas is left transparent
 * (alpha: true) so the page's own grey-to-white gradient (see ScanFlow)
 * shows through behind the robot, a lighter "studio backdrop" look that
 * also makes the chrome material's specular highlights read more
 * clearly than against a near-black background.
 */
export default function RobotScene({ eyeState, zoomed }: RobotSceneProps) {
  return (
    <Canvas
      // Explicit viewport-unit sizing rather than Tailwind's
      // "absolute inset-0": with that, R3F's own size measurement
      // locked in at the browser's default 300x150 canvas size instead
      // of the real viewport, confirmed by inspecting the live canvas
      // element's actual height (150px) rather than assumed from the
      // CSS alone, every robot/eye render looked tiny and
      // top-of-frame as a direct result.
      style={{ position: "absolute", inset: 0, width: "100vw", height: "100vh" }}
      camera={{ position: [0, 0.3, 5.5], fov: 45 }}
      gl={{ antialias: true, alpha: true }}
    >
      {/* Fog color matches the page gradient's lower/darker end rather
          than the old near-black, so distant geometry fades into the
          new light backdrop instead of fading to a color that no longer
          matches anything behind the canvas. */}
      <fog attach="fog" args={["#26272b", 4, 12]} />
      <ambientLight intensity={0.25} color="#3f5c94" />
      <directionalLight position={[2, 4, 3]} intensity={0.4} color="#6b8fd4" />
      {/* Rim light from the back-left: the chrome material is glossy
          enough now (low roughness, high metalness) that it needs a
          second light behind the robot to pick out its edges, otherwise
          it reads as a flat dark silhouette against the equally dark
          background. */}
      <directionalLight position={[-3, 2.5, -4]} intensity={0.55} color="#8fb4ff" />
      {/* Click-and-drag tilt only makes sense before a scan starts,
          CameraRig takes over framing the eye once zoomed. */}
      <Robot eyeState={eyeState} tiltEnabled={!zoomed} />
      <CameraRig zoomed={zoomed} />
    </Canvas>
  );
}
