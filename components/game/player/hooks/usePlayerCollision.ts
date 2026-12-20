
"use client";

import {
    useCallback,
    type MutableRefObject,
    type RefObject,
} from "react";

import type { Group } from "three";

import {
    HOSPITAL_LAYOUT,
    HOSPITAL_DOORS,
} from "@/shared/maps/hospital-layout";

type UsePlayerCollisionParams = {
    playerRef: RefObject<Group | null>;
    room: any;
    bombEscape: MutableRefObject<Set<string>>;
};

const PLAYER_RADIUS = 0.35;
const PLAYER_HEIGHT = 1.8;
const BOMB_RADIUS = 0.55;

const COLLISION_BOXES = [
    ...HOSPITAL_LAYOUT.walls,
    ...HOSPITAL_LAYOUT.obstacles,
];

export function usePlayerCollision({
    playerRef,
    room,
    bombEscape,
}: UsePlayerCollisionParams) {
    const canMoveAgainstHospital = useCallback((
        targetX: number,
        targetZ: number,
        feetY: number,
        radius = PLAYER_RADIUS,
    ): boolean => {
        const player = playerRef.current;

        if (!player) return false;

        if (
            !Number.isFinite(targetX) ||
            !Number.isFinite(targetZ) ||
            !Number.isFinite(feetY) ||
            !Number.isFinite(radius) ||
            radius <= 0
        ) {
            return false;
        }

        const playerMinY = feetY;
        const playerMaxY = feetY + PLAYER_HEIGHT;

        const halfWidth = HOSPITAL_LAYOUT.width / 2;
        const halfDepth = HOSPITAL_LAYOUT.depth / 2;
        const wallThickness = HOSPITAL_LAYOUT.wallThickness;

        const minX = -halfWidth + wallThickness / 2 + radius;
        const maxX = halfWidth - wallThickness / 2 - radius;
        const minZ = -halfDepth + wallThickness / 2 + radius;
        const maxZ = halfDepth - wallThickness / 2 - radius;

        if (
            targetX < minX ||
            targetX > maxX ||
            targetZ < minZ ||
            targetZ > maxZ
        ) {
            return false;
        }

        // Collision tường và vật cản tĩnh.
        for (const box of COLLISION_BOXES) {
            const boxMinY = box.y - box.height / 2;
            const boxMaxY = box.y + box.height / 2;

            if (
                playerMaxY <= boxMinY ||
                playerMinY >= boxMaxY
            ) {
                continue;
            }

            const boxMinX = box.x - box.width / 2;
            const boxMaxX = box.x + box.width / 2;
            const boxMinZ = box.z - box.depth / 2;
            const boxMaxZ = box.z + box.depth / 2;

            const closestX = Math.max(
                boxMinX,
                Math.min(targetX, boxMaxX),
            );

            const closestZ = Math.max(
                boxMinZ,
                Math.min(targetZ, boxMaxZ),
            );

            const dx = targetX - closestX;
            const dz = targetZ - closestZ;

            if (dx * dx + dz * dz < radius * radius) {
                return false;
            }
        }

        // Collision cửa động.
        const doors = room?.state?.doors;

        for (const doorConfig of HOSPITAL_DOORS) {
            const syncedDoor = doors?.get?.(doorConfig.id);

            // Chưa có trạng thái server: mặc định đóng.
            const isOpen = syncedDoor?.open === true;

            if (isOpen) continue;

            const doorMinY = doorConfig.y;
            const doorMaxY = doorConfig.y + doorConfig.height;

            if (
                playerMaxY <= doorMinY ||
                playerMinY >= doorMaxY
            ) {
                continue;
            }

            // Cửa xoay 90 độ: chiều rộng nằm dọc trục Z.
            const halfDoorWidth = doorConfig.width / 2;
            const halfDoorDepth = doorConfig.depth / 2;

            const closestX = Math.max(
                doorConfig.x - halfDoorDepth,
                Math.min(targetX, doorConfig.x + halfDoorDepth),
            );

            const closestZ = Math.max(
                doorConfig.z - halfDoorWidth,
                Math.min(targetZ, doorConfig.z + halfDoorWidth),
            );

            const dx = targetX - closestX;
            const dz = targetZ - closestZ;

            if (dx * dx + dz * dz < radius * radius) {
                return false;
            }
        }

        return true;
    }, [playerRef, room]);

    const canMoveAroundBombs = useCallback((
        targetX: number,
        targetZ: number,
    ): boolean => {
        const player = playerRef.current;

        if (!player) return false;

        const bombs = room?.state?.bombs;

        if (!bombs) return true;

        const collisionDistance = PLAYER_RADIUS + BOMB_RADIUS;

        for (const bomb of bombs.values()) {
            const bombId = String(bomb.id);

            const bombX = Number(bomb.x ?? 0);
            const bombZ = Number(bomb.z ?? 0);

            const dx = targetX - bombX;
            const dz = targetZ - bombZ;

            const distance = Math.hypot(dx, dz);

            const currentDX = player.position.x - bombX;
            const currentDZ = player.position.z - bombZ;

            const currentDistance = Math.hypot(
                currentDX,
                currentDZ,
            );

            if (currentDistance < collisionDistance) {
                bombEscape.current.add(bombId);

                if (distance > currentDistance + 0.001) {
                    continue;
                }

                return false;
            }

            bombEscape.current.delete(bombId);

            if (distance < collisionDistance) {
                return false;
            }
        }

        return true;
    }, [room, playerRef, bombEscape]);

    return {
        canMoveAgainstHospital,
        canMoveAroundBombs,
    };
}
