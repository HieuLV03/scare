
"use client";

import {
    useCallback,
    useRef,
} from "react";

import type { Camera } from "three";

import {
    Vector2,
    Vector3,
    Raycaster,
} from "three";

import { useAimStore } from "@/stores/aim.store";
import { useCrosshairStore } from "@/stores/crosshair.store";

type UsePlayerAimParams = {
    camera: Camera;
    isDead: boolean;
};

export function usePlayerAim({
    camera,
    isDead,
}: UsePlayerAimParams) {
    const raycasterRef = useRef(new Raycaster());
    const crosshairNdcRef = useRef(new Vector2());
    const shotOriginRef = useRef(new Vector3());

    const updateAim = useCallback(() => {
        // Vị trí crosshair trên màn hình.
        const CROSSHAIR_X = 0.54;
        const CROSSHAIR_Y = 0.70;

        // Offset phải giống vị trí hiển thị trong GameHUD.
        const CROSSHAIR_OFFSET_X = 0.039;
        const CROSSHAIR_OFFSET_Y = 0.039;

        const effectiveX =
            CROSSHAIR_X - CROSSHAIR_OFFSET_X;

        const effectiveY =
            CROSSHAIR_Y - CROSSHAIR_OFFSET_Y;

        useCrosshairStore.getState().setPosition(
            CROSSHAIR_X,
            CROSSHAIR_Y,
            !isDead,
        );

        // Chuyển tọa độ crosshair sang NDC.
        const crosshairNdc = crosshairNdcRef.current.set(
            effectiveX * 2 - 1,
            1 - effectiveY * 2,
        );

        // Tạo ray từ camera qua vị trí crosshair.
        const raycaster = raycasterRef.current;

        raycaster.setFromCamera(
            crosshairNdc,
            camera,
        );

        // Lấy origin và direction của tia ngắm.
        const shotOrigin = camera.getWorldPosition(
            shotOriginRef.current,
        );

        const shotDirection = raycaster.ray.direction;

        // Cập nhật Aim Store.
        useAimStore.getState().setAim(
            {
                x: shotOrigin.x,
                y: shotOrigin.y,
                z: shotOrigin.z,
            },
            {
                x: shotDirection.x,
                y: shotDirection.y,
                z: shotDirection.z,
            },
        );
    }, [camera, isDead]);

    return updateAim;
}
