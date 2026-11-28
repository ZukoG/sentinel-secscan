import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

// The robot's visible vertical extent runs roughly from y=-0.85 (torso
// bottom) to y=1.7 (head top), center of mass around y=0.4, not y=1.1,
// a first guess that framed only the head with the rest of the robot
// out of frame, caught by actually looking at a screenshot rather than
// trusting the numbers on paper.
const IDLE_POSITION = new THREE.Vector3(0, 0.3, 5.5);
const IDLE_TARGET = new THREE.Vector3(0, 0.5, 0);

// The scanning eye's world position (Robot's group offset [0, -0.4, 0]
// plus Eye's own [-0.24, 1.75, 0.43]), computed once here rather than
// threading a ref through Robot/Eye just for this, the geometry is
// static.
const EYE_POSITION = new THREE.Vector3(-0.24, 1.35, 0.43);
const ZOOMED_POSITION = new THREE.Vector3(-0.24, 1.35, 0.95);

interface CameraRigProps {
  zoomed: boolean;
}

/**
 * Smoothly lerps the camera between the idle framing (the whole robot
 * visible) and a close-up on the scanning eye, driven by the `zoomed`
 * prop (true once a scan is triggered, see ScanFlow.tsx). A plain
 * useFrame lerp rather than a spring/animation library: this is one
 * continuous transition between two fixed states, not a sequence of
 * keyframes or physics-based motion, so the extra dependency wouldn't
 * earn its complexity here.
 */
export default function CameraRig({ zoomed }: CameraRigProps) {
  const { camera } = useThree();
  const currentTarget = useRef(IDLE_TARGET.clone());

  useFrame((_, delta) => {
    const targetPosition = zoomed ? ZOOMED_POSITION : IDLE_POSITION;
    const targetLookAt = zoomed ? EYE_POSITION : IDLE_TARGET;

    // Frame-rate independent smoothing: higher speed while zooming in
    // (the dramatic beat) than easing back out.
    const speed = zoomed ? 1.6 : 1.1;
    const t = 1 - Math.exp(-speed * delta);

    camera.position.lerp(targetPosition, t);
    currentTarget.current.lerp(targetLookAt, t);
    camera.lookAt(currentTarget.current);
  });

  return null;
}
