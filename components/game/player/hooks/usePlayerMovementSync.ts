
"use client";

import { useCallback } from "react";
import type { MutableRefObject, RefObject } from "react";
import type { Group } from "three";

type Room = {
    send: (type: string, message?: any) => void;
} | null;

type UsePlayerMovementSyncParams = {
    room: Room;
    playerRef: RefObject<Group | null>;

    running: boolean;
    isCrouching: boolean;
    aiming: boolean;

    lastSentRotation: MutableRefObject<number | null>;
    lastSentMoving: MutableRefObject<boolean | null>;
    lastSentRunning: MutableRefObject<boolean | null>;
    lastSentBackward: MutableRefObject<boolean | null>;
    lastSentAiming: MutableRefObject<boolean | null>;
    lastSentCrouch: MutableRefObject<boolean | null>;
};

type MovementSyncState = {
    nextMoving: boolean;
    nextMovingBackward: boolean;
    actualSpeed: number;
};

export function usePlayerMovementSync({
    room,
    playerRef,
    running,
    isCrouching,
    aiming,
    lastSentRotation,
    lastSentMoving,
    lastSentRunning,
    lastSentBackward,
    lastSentAiming,
    lastSentCrouch,
}: UsePlayerMovementSyncParams) {
    return useCallback(
        ({
            nextMoving,
            nextMovingBackward,
            actualSpeed,
        }: MovementSyncState) => {
            const player = playerRef.current;

            if (!room || !player) {
                return;
            }

            const currentRotation = player.rotation.y;

            const rotationDifference =
                lastSentRotation.current === null
                    ? Infinity
                    : Math.abs(
                          Math.atan2(
                              Math.sin(
                                  currentRotation -
                                      lastSentRotation.current,
                              ),
                              Math.cos(
                                  currentRotation -
                                      lastSentRotation.current,
                              ),
                          ),
                      );

            const nextRunning =
                running && nextMoving && !isCrouching;

            const movementStateChanged =
                lastSentMoving.current !== nextMoving ||
                lastSentRunning.current !== nextRunning ||
                lastSentBackward.current !== nextMovingBackward ||
                lastSentCrouch.current !== isCrouching ||
                lastSentAiming.current !== aiming;

            const shouldSendMovement =
                actualSpeed > 0.001 ||
                movementStateChanged ||
                rotationDifference > 0.02;

            if (!shouldSendMovement) {
                return;
            }

            room.send("move", {
                x: player.position.x,
                z: player.position.z,
                rotation: currentRotation,
                moving: nextMoving,
                running: nextRunning,
                movingBackward: nextMovingBackward,
                crouching: isCrouching,
                aiming,
            });

            lastSentMoving.current = nextMoving;
            lastSentRunning.current = nextRunning;
            lastSentBackward.current = nextMovingBackward;
            lastSentCrouch.current = isCrouching;
            lastSentAiming.current = aiming;
            lastSentRotation.current = currentRotation;
        },
        [
            room,
            playerRef,
            running,
            isCrouching,
            aiming,
            lastSentRotation,
            lastSentMoving,
            lastSentRunning,
            lastSentBackward,
            lastSentAiming,
            lastSentCrouch,
        ],
    );
}
