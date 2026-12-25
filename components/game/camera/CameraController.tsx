
"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useCameraStore } from "@/stores/camera.store";
import { Vector3 } from "three";
import { useCameraViewStore } from "@/stores/camera-view.store";
import type { RefObject } from "react";
import type { Group } from "three";

type Props = {
    target: RefObject<Group | null>;
};

// ============================================================
// CAMERA SETTINGS
// ============================================================

const CAMERA_FOV = 75;
const FIRST_PERSON_LOOK_DISTANCE = 5;

const MIN_PITCH = -1.2;
const MAX_PITCH = 1.2;

// ============================================================
// CAMERA CONTROLLER
// ============================================================

export default function CameraController({ target }: Props) {
    const { camera } = useThree();

    const lookTarget = useMemo(
        () => new Vector3(),
        []
    );

    // ========================================================
    // CAMERA FOV
    // ========================================================

    useEffect(() => {
        if ("fov" in camera) {
            camera.fov = CAMERA_FOV;
            camera.updateProjectionMatrix();
        }
    }, [camera]);
useEffect(() => {
    useCameraViewStore
        .getState()
        .setFirstPerson(true);
}, []);
    // ========================================================
    // CAMERA ROTATION ONLY
    // ========================================================

    useFrame(() => {
        if (!target.current) return;

        const { yaw, pitch } = useCameraStore.getState();

        const safePitch = Math.max(
            MIN_PITCH,
            Math.min(MAX_PITCH, pitch)
        );

        // Không thay đổi camera.position ở đây.
        // Vị trí camera do LocalPlayerController quản lý.

        lookTarget.set(
            camera.position.x -
                Math.sin(yaw) *
                Math.cos(safePitch) *
                FIRST_PERSON_LOOK_DISTANCE,

            camera.position.y +
                Math.sin(-safePitch) *
                FIRST_PERSON_LOOK_DISTANCE,

            camera.position.z +
                Math.cos(yaw) *
                Math.cos(safePitch) *
                FIRST_PERSON_LOOK_DISTANCE
        );

        camera.up.set(0, 1, 0);
        camera.lookAt(lookTarget);
    });

    return null;
}
