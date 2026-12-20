
"use client";

import {
    useCallback,
    useRef,
    type RefObject,
    type MutableRefObject,
} from "react";

import {
    Vector3,
    MathUtils,
    type Camera,
    type Group,
} from "three";

import { useMovementStore } from "@/stores/movement.store";

type UsePlayerMovementParams = {
    camera: Camera;
    running: boolean;
    isCrouching: boolean;
    playerRef: RefObject<Group | null>;
    velocityX: MutableRefObject<number>;
    velocityZ: MutableRefObject<number>;
};

export type PlayerMovementResult = {
    x: number;
    y: number;
    strength: number;
    moveX: number;
    moveZ: number;
    dx: number;
    dz: number;
    targetX: number;
    targetZ: number;
};

export const MOVEMENT_DEAD_ZONE = 0.08;

const WALK_SPEED = 3.9;
const RUN_SPEED = 5.1;
const CROUCH_SPEED = 2.1;

const ACCELERATION = 24;
const DECELERATION = 28;

export function usePlayerMovement({
    camera,
    running,
    isCrouching,
    playerRef,
    velocityX,
    velocityZ,
}: UsePlayerMovementParams) {
    const cameraDirectionRef = useRef(new Vector3());

    // Lưu hướng di chuyển cuối cùng trong hệ tọa độ thế giới.
    const lastDirectionRef = useRef({
        x: 0,
        z: -1,
    });

    const updateMovement = useCallback(
        (delta: number): PlayerMovementResult => {
            const player = playerRef.current;

            if (!player) {
                return {
                    x: 0,
                    y: 0,
                    strength: 0,
                    moveX: 0,
                    moveZ: 0,
                    dx: 0,
                    dz: 0,
                    targetX: 0,
                    targetZ: 0,
                };
            }

            const safeDelta = Math.min(
                Math.max(delta, 0),
                0.05,
            );

            let { x, y } = useMovementStore.getState();

            if (!Number.isFinite(x)) x = 0;
            if (!Number.isFinite(y)) y = 0;

            const rawMagnitude = Math.hypot(x, y);

            const hasJoystickInput =
                rawMagnitude > MOVEMENT_DEAD_ZONE;

            if (!hasJoystickInput) {
                x = 0;
                y = 0;
            }

            const inputMagnitude = Math.min(
                1,
                Math.hypot(x, y),
            );

            const joystickStrength = hasJoystickInput
                ? Math.min(
                    1,
                    (inputMagnitude - MOVEMENT_DEAD_ZONE) /
                    (1 - MOVEMENT_DEAD_ZONE),
                )
                : 0;

            const cameraDirection = camera.getWorldDirection(
                cameraDirectionRef.current,
            );

            let forwardX = cameraDirection.x;
            let forwardZ = cameraDirection.z;

            const forwardLength = Math.hypot(
                forwardX,
                forwardZ,
            );

            if (forwardLength > 0.0001) {
                forwardX /= forwardLength;
                forwardZ /= forwardLength;
            } else {
                forwardX = 0;
                forwardZ = -1;
            }

            const rightX = -forwardZ;
            const rightZ = forwardX;

            const inputX = x;
            const inputZ = -y;

            let moveX =
                rightX * inputX +
                forwardX * inputZ;

            let moveZ =
                rightZ * inputX +
                forwardZ * inputZ;

            const directionLength = Math.hypot(
                moveX,
                moveZ,
            );

            if (
                hasJoystickInput &&
                directionLength > 0.0001
            ) {
                moveX /= directionLength;
                moveZ /= directionLength;

                // Cập nhật hướng cuối cùng.
                lastDirectionRef.current.x = moveX;
                lastDirectionRef.current.z = moveZ;
            } else {
                moveX = 0;
                moveZ = 0;
            }

            // Khi bật chạy và thả joystick:
            // tiếp tục theo hướng cuối cùng.
            const autoRunning =
                running &&
                !hasJoystickInput &&
                !isCrouching;

         if (autoRunning) {
    // Auto Run luôn chạy theo hướng camera đang nhìn.
    moveX = forwardX;
    moveZ = forwardZ;

    // Cập nhật hướng mới.
    lastDirectionRef.current.x = moveX;
    lastDirectionRef.current.z = moveZ;
}
            const isMoving =
                hasJoystickInput || autoRunning;

            const strength = hasJoystickInput
                ? joystickStrength
                : autoRunning
                    ? 1
                    : 0;

            const maxSpeed = isCrouching
                ? CROUCH_SPEED
                : running
                    ? RUN_SPEED
                    : WALK_SPEED;

            const targetVelocityX =
                moveX * maxSpeed * strength;

            const targetVelocityZ =
                moveZ * maxSpeed * strength;

            const acceleration =
                isMoving
                    ? ACCELERATION
                    : DECELERATION;

            const smoothing =
                1 - Math.exp(
                    -acceleration * safeDelta,
                );

            velocityX.current = MathUtils.lerp(
                velocityX.current,
                targetVelocityX,
                smoothing,
            );

            velocityZ.current = MathUtils.lerp(
                velocityZ.current,
                targetVelocityZ,
                smoothing,
            );

            if (!isMoving) {
                if (Math.abs(velocityX.current) < 0.01) {
                    velocityX.current = 0;
                }

                if (Math.abs(velocityZ.current) < 0.01) {
                    velocityZ.current = 0;
                }
            }

            const dx = velocityX.current * safeDelta;
            const dz = velocityZ.current * safeDelta;

            return {
                x,
                y,
                strength,
                moveX,
                moveZ,
                dx,
                dz,
                targetX: player.position.x + dx,
                targetZ: player.position.z + dz,
            };
        },
        [
            camera,
            running,
            isCrouching,
            playerRef,
            velocityX,
            velocityZ,
        ],
    );

    return updateMovement;
}
