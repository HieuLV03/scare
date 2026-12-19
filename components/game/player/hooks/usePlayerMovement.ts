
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
import {
    useMovementStore,
} from "@/stores/movement.store";

// ============================================================
// TYPES
// ============================================================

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

// ============================================================
// CONSTANTS
// ============================================================

export const MOVEMENT_DEAD_ZONE = 0.08;

const WALK_SPEED = 4.2;
const RUN_SPEED = 6.9;
const CROUCH_SPEED = 2.1;

const ACCELERATION = 24;
const DECELERATION = 28;

// ============================================================
// HOOK
// ============================================================

export function usePlayerMovement({
    camera,
    running,
    isCrouching,
    playerRef,
    velocityX,
    velocityZ,
}: UsePlayerMovementParams) {

    const cameraDirectionRef = useRef(
        new Vector3(),
    );

    const updateMovement = useCallback(
        (delta: number): PlayerMovementResult => {

            const player = playerRef.current;

            // ------------------------------------------------
            // DEFAULT RESULT
            // ------------------------------------------------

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

            // ------------------------------------------------
            // JOYSTICK INPUT
            // ------------------------------------------------

            let { x, y } =
                useMovementStore.getState();

            const rawMagnitude =
                Math.hypot(x, y);

            // Chạy tự động khi không kéo joystick.
            if (
                running &&
                rawMagnitude <= MOVEMENT_DEAD_ZONE
            ) {
                x = 0;
                y = -1;
            }

            const inputMagnitude = Math.min(
                1,
                Math.hypot(x, y),
            );

            const strength =
                inputMagnitude > MOVEMENT_DEAD_ZONE
                    ? (
                        inputMagnitude -
                        MOVEMENT_DEAD_ZONE
                    ) / (1 - MOVEMENT_DEAD_ZONE)
                    : 0;

            // ------------------------------------------------
            // CAMERA DIRECTION
            // ------------------------------------------------

            const cameraDirection =
                camera.getWorldDirection(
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

            // ------------------------------------------------
            // CAMERA-RELATIVE MOVEMENT
            // ------------------------------------------------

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
                directionLength > 0.0001 &&
                strength > 0
            ) {
                moveX /= directionLength;
                moveZ /= directionLength;
            } else {
                moveX = 0;
                moveZ = 0;
            }

            // ------------------------------------------------
            // SPEED
            // ------------------------------------------------

            const maxSpeed = isCrouching
                ? CROUCH_SPEED
                : running
                    ? RUN_SPEED
                    : WALK_SPEED;

            const targetSpeed =
                maxSpeed * strength;

            const targetVelocityX =
                moveX * targetSpeed;

            const targetVelocityZ =
                moveZ * targetSpeed;

            // ------------------------------------------------
            // ACCELERATION / DECELERATION
            // ------------------------------------------------

            const acceleration = strength > 0
                ? ACCELERATION
                : DECELERATION;

            const smoothing =
                1 - Math.exp(-acceleration * delta);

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

            // ------------------------------------------------
            // POSITION DELTA
            // ------------------------------------------------

            const dx =
                velocityX.current * delta;

            const dz =
                velocityZ.current * delta;

            const targetX =
                player.position.x + dx;

            const targetZ =
                player.position.z + dz;

            return {
                x,
                y,
                strength,
                moveX,
                moveZ,
                dx,
                dz,
                targetX,
                targetZ,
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
