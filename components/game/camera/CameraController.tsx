
"use client";

import { useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useCameraStore } from "@/stores/camera.store";
import { useCameraViewStore } from "@/stores/camera-view.store";
import { Vector3 } from "three";
import type { RefObject } from "react";
import type { Group } from "three";

type Props = {
    target: RefObject<Group | null>;
};

// ============================================================
// CAMERA SETTINGS
// ============================================================

const CAMERA_FOV = 75;

const FIRST_PERSON_HEIGHT = 1.65;
const FIRST_PERSON_LOOK_DISTANCE = 5;

const MIN_PITCH = -1.2;
const MAX_PITCH = 1.2;

const SMOOTH_SPEED = 15;

// ============================================================
// CAMERA CONTROLLER
// ============================================================

export default function CameraController({ target }: Props) {
    const { camera } = useThree();

    const lookTarget = new Vector3();

    // ========================================================
    // CAMERA FOV
    // ========================================================

    useEffect(() => {
        if ("fov" in camera) {
            camera.fov = CAMERA_FOV;
            camera.updateProjectionMatrix();
        }
    }, [camera]);

    // ========================================================
    // CAMERA UPDATE
    // ========================================================

useFrame(() => {
    const player = target.current;

    if (!player) return;

    const { yaw, pitch } = useCameraStore.getState();

    const safePitch = Math.max(
        MIN_PITCH,
        Math.min(MAX_PITCH, pitch),
    );

    const distance = FIRST_PERSON_LOOK_DISTANCE;

    lookTarget.set(
        camera.position.x -
            Math.sin(yaw) *
            Math.cos(safePitch) *
            distance,

        camera.position.y +
            Math.sin(-safePitch) * distance,

        camera.position.z +
            Math.cos(yaw) *
            Math.cos(safePitch) *
            distance,
    );

    camera.up.set(0, 1, 0);
    camera.lookAt(lookTarget);
});

    return null;
}
