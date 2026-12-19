
"use client";

import { useEffect, useRef, type RefObject } from "react";
import {
        Camera,
    Object3D,
    Raycaster,
    Vector3,
    type Group,
} from "three";

type Props = {
    playerRef: RefObject<Group | null>;
    scene: Object3D;
        camera: Camera;

};

type BulletRequest = {
    origin?: { x: number; y: number; z: number };
    direction?: { x: number; y: number; z: number };
    range?: number;
    weapon?: string;
};

const MUZZLE_NAMES = new Set([
    "muzzlepoint",
    "muzzletip",
    "muzzleend",
    "barrelend",
    "firepoint",
    "muzzle",
]);

function findMuzzle(root: Object3D): Object3D | null {
    const candidates: Object3D[] = [];

    root.traverse((object) => {
        const normalizedName = object.name
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");

        if (MUZZLE_NAMES.has(normalizedName)) {
            candidates.push(object);
        }
    });

    return candidates[0] ?? null;
}

export function usePlayerShooting({
    playerRef,
    scene,
        camera,

}: Props) {
    const raycasterRef = useRef(new Raycaster());

    useEffect(() => {
        const handleRequestBullet = (event: Event) => {
            const customEvent =
                event as CustomEvent<BulletRequest>;

            const data = customEvent.detail;
            const player = playerRef.current;

            if (
                !player ||
                !data?.origin ||
                !data?.direction
            ) {
                return;
            }

            const values = [
                data.origin.x,
                data.origin.y,
                data.origin.z,
                data.direction.x,
                data.direction.y,
                data.direction.z,
            ];

            if (!values.every(Number.isFinite)) {
                return;
            }

            const maxRange = Math.max(
                0.01,
                Math.min(Number(data.range ?? 51), 51),
            );

            const cameraOrigin = new Vector3(
                data.origin.x,
                data.origin.y,
                data.origin.z,
            );

            const cameraDirection = new Vector3(
                data.direction.x,
                data.direction.y,
                data.direction.z,
            );

            if (cameraDirection.lengthSq() < 0.000001) {
                return;
            }

            cameraDirection.normalize();

            // Raycast từ camera theo hướng tâm ngắm.
           const aimRay = raycasterRef.current;

aimRay.camera = camera;

aimRay.set(cameraOrigin, cameraDirection);
aimRay.near = 0;
aimRay.far = maxRange;
            player.updateMatrixWorld(true);
            scene.updateMatrixWorld(true);

            const hits = aimRay.intersectObjects(
                scene.children,
                true,
            );

            // Không cho tia ngắm va chạm vào chính người chơi.
            const firstHit = hits.find((hit) => {
                let object: Object3D | null = hit.object;

                while (object) {
                    if (object === player) {
                        return false;
                    }

                    object = object.parent;
                }

                return true;
            });

            const aimPoint = firstHit
                ? firstHit.point.clone()
                : cameraOrigin
                    .clone()
                    .addScaledVector(cameraDirection, maxRange);

            if (firstHit && firstHit.distance < 2) {
                aimPoint.addScaledVector(
                    cameraDirection,
                    -0.015,
                );
            }

            // Tìm nòng súng trên nhân vật.
            const muzzle = findMuzzle(player);
            const origin = new Vector3();

            if (muzzle) {
                muzzle.getWorldPosition(origin);
            } else {
                // Giữ nguyên fallback cũ.
                const yaw = player.rotation.y;

                origin.set(
                    player.position.x + Math.sin(yaw) * 0.65,
                    player.position.y + 1.35,
                    player.position.z + Math.cos(yaw) * 0.65,
                );
            }

            const direction = aimPoint.clone().sub(origin);

            if (direction.lengthSq() < 0.000001) {
                return;
            }

            direction.normalize();

            const trajectory = {
                origin: {
                    x: origin.x,
                    y: origin.y,
                    z: origin.z,
                },
                direction: {
                    x: direction.x,
                    y: direction.y,
                    z: direction.z,
                },
                target: {
                    x: aimPoint.x,
                    y: aimPoint.y,
                    z: aimPoint.z,
                },
                distance: maxRange,
                range: maxRange,
                weapon: data.weapon ?? "rifle",
            };

            window.dispatchEvent(
                new CustomEvent("scare:bullet-fired", {
                    detail: trajectory,
                }),
            );

            window.dispatchEvent(
                new CustomEvent("scare:bullet-trajectory", {
                    detail: trajectory,
                }),
            );
        };

        window.addEventListener(
            "scare:request-bullet",
            handleRequestBullet,
        );

        return () => {
            window.removeEventListener(
                "scare:request-bullet",
                handleRequestBullet,
            );
        };
    }, [playerRef, scene]);
}
