
"use client";

import {
    useCallback,
    useEffect,
    useRef,
} from "react";

import type { RefObject } from "react";
import type { Group } from "three";

type UsePlayerRotationParams = {
    playerRef: RefObject<Group | null>;
};

export function usePlayerRotation({
    playerRef,
}: UsePlayerRotationParams) {
    // Góc xoay mục tiêu của nhân vật
    const targetRotation = useRef(0);

    // Thời điểm kết thúc ưu tiên hướng ngắm tấn công
    const attackAimUntilRef = useRef(0);

    // Lắng nghe hướng ngắm khi tấn công
    useEffect(() => {
        const handleAttackAim = (event: Event) => {
            const customEvent = event as CustomEvent<{
                direction?: {
                    x: number;
                    y: number;
                    z: number;
                };
            }>;

            const direction = customEvent.detail?.direction;

            if (
                !direction ||
                !Number.isFinite(direction.x) ||
                !Number.isFinite(direction.z)
            ) {
                return;
            }

            if (
                Math.hypot(direction.x, direction.z) < 0.0001
            ) {
                return;
            }

            targetRotation.current = Math.atan2(
                direction.x,
                direction.z,
            );

            attackAimUntilRef.current = Date.now() + 500;
        };

        window.addEventListener(
            "scare:attack-aim",
            handleAttackAim,
        );

        return () => {
            window.removeEventListener(
                "scare:attack-aim",
                handleAttackAim,
            );
        };
    }, []);

    // Cập nhật hướng xoay nhân vật mỗi frame
    const updateRotation = useCallback((
        moveX: number,
        moveZ: number,
        hasMovementInput: boolean,
        delta: number,
    ) => {
        const player = playerRef.current;

        if (!player) return;

        // Khi không trong thời gian ưu tiên ngắm,
        // nhân vật quay theo hướng di chuyển
        if (
            hasMovementInput &&
            Date.now() > attackAimUntilRef.current
        ) {
            targetRotation.current = Math.atan2(
                moveX,
                moveZ,
            );
        }

        // Nội suy góc xoay để nhân vật quay mượt
        const angleDifference = Math.atan2(
            Math.sin(
                targetRotation.current - player.rotation.y,
            ),
            Math.cos(
                targetRotation.current - player.rotation.y,
            ),
        );

        player.rotation.y +=
            angleDifference * (1 - Math.exp(-12 * delta));
    }, [playerRef]);

    return {
        targetRotation,
        updateRotation,
    };
}
