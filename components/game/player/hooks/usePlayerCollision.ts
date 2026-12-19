
"use client";

import {
    useCallback,
    useEffect,
    useRef,
    type MutableRefObject,
    type RefObject,
} from "react";

import type {
    Group,
    Object3D,
} from "three";

import {
    Mesh,
    Raycaster,
    Vector3,
} from "three";

type UsePlayerCollisionParams = {
    scene: Object3D;
    playerRef: RefObject<Group | null>;
    room: any;
    bombEscape: MutableRefObject<Set<string>>;
};

export function usePlayerCollision({
    scene,
    playerRef,
    room,
    bombEscape,
}: UsePlayerCollisionParams) {
    const collisionRaycasterRef = useRef(
        new Raycaster(),
    );

    const hospitalModelRef = useRef<Object3D | null>(
        null,
    );

    // Tìm model bệnh viện trong scene.
    useEffect(() => {
        let hospital: Object3D | null = null;

        scene.traverse((object) => {
            if (object.userData.isHospitalModel === true) {
                hospital = object;
            }
        });

        hospitalModelRef.current = hospital;

        console.log(
            "[Collision] Hospital found:",
            hospitalModelRef.current !== null,
        );

        return () => {
            hospitalModelRef.current = null;
        };
    }, [scene]);

    // Kiểm tra va chạm với bệnh viện.
    const canMoveAgainstHospital = useCallback((
        targetX: number,
        targetZ: number,
        feetY: number,
        radius = 0.4,
    ): boolean => {
        const hospital = hospitalModelRef.current;
        const player = playerRef.current;

        if (!hospital || !player) {
            return true;
        }

        hospital.updateMatrixWorld(true);

        const dx = targetX - player.position.x;
        const dz = targetZ - player.position.z;
        const distance = Math.hypot(dx, dz);

        if (distance < 0.0001) {
            return true;
        }

        const direction = new Vector3(
            dx / distance,
            0,
            dz / distance,
        );

        const perpendicular = new Vector3(
            -direction.z,
            0,
            direction.x,
        );

        const raycaster = collisionRaycasterRef.current;

        const sideOffsets = [-radius, 0, radius];
        const heights = [0.35, 0.9, 1.45];

        for (const side of sideOffsets) {
            for (const height of heights) {
                const origin = new Vector3(
                    player.position.x + perpendicular.x * side,
                    feetY + height,
                    player.position.z + perpendicular.z * side,
                );

                raycaster.set(origin, direction);
                raycaster.near = 0.01;
                raycaster.far = distance + radius;

                const hits = raycaster.intersectObject(
                    hospital,
                    true,
                );

                // Bỏ qua các mesh nằm dưới chân nhân vật.
                const wallHit = hits.some((hit) => {
                    const object = hit.object;

                    if (!(object instanceof Mesh)) {
                        return false;
                    }

                    return (
                        Math.abs(
                            hit.point.y - (feetY + height),
                        ) < 0.8
                    );
                });

                if (wallHit) {
                    return false;
                }
            }
        }

        return true;
    }, [playerRef]);

    // Kiểm tra va chạm với bom.

    // Kiểm tra va chạm với bom.
    const canMoveAroundBombs = useCallback((
        targetX: number,
        targetZ: number,
    ): boolean => {
        const player = playerRef.current;

        if (!player) {
            return true;
        }

        const bombs = room?.state?.bombs;

        if (!bombs) {
            return true;
        }

        const PLAYER_RADIUS = 0.35;
        const BOMB_RADIUS = 0.55;

        const BOMB_COLLISION_DISTANCE =
            PLAYER_RADIUS + BOMB_RADIUS;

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

            if (
                currentDistance <
                BOMB_COLLISION_DISTANCE
            ) {
                bombEscape.current.add(bombId);
                continue;
            }

            if (bombEscape.current.has(bombId)) {
                if (
                    currentDistance >
                    BOMB_COLLISION_DISTANCE + 0.05
                ) {
                    bombEscape.current.delete(bombId);
                }
            }

            if (
                !bombEscape.current.has(bombId) &&
                distance < BOMB_COLLISION_DISTANCE
            ) {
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
