import type {
    HospitalWall,
} from "../hospital-layout.js";

import type {
    Vec3,
} from "./collision-types.js";

export function canMoveTo(
    x: number,
    z: number,
    collisionBoxes: HospitalWall[],
    mapWidth: number,
    mapDepth: number,
    wallThickness: number,
    radius = 0.35,
    y = 0,
    height = 1.8,
): boolean {
    if (
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        !Number.isFinite(z) ||
        !Number.isFinite(radius) ||
        !Number.isFinite(height) ||
        radius <= 0 ||
        height <= 0
    ) {
        return false;
    }

    const halfWidth = mapWidth / 2;
    const halfDepth = mapDepth / 2;

    const minX = -halfWidth + wallThickness / 2 + radius;
    const maxX = halfWidth - wallThickness / 2 - radius;

    const minZ = -halfDepth + wallThickness / 2 + radius;
    const maxZ = halfDepth - wallThickness / 2 - radius;

    if (
        x < minX ||
        x > maxX ||
        z < minZ ||
        z > maxZ
    ) {
        return false;
    }

    const playerMinY = y;
    const playerMaxY = y + height;

    for (const box of collisionBoxes) {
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
            Math.min(x, boxMaxX),
        );

        const closestZ = Math.max(
            boxMinZ,
            Math.min(z, boxMaxZ),
        );

        const dx = x - closestX;
        const dz = z - closestZ;

        if (dx * dx + dz * dz < radius * radius) {
            return false;
        }
    }

    return true;
}

export function canMoveBetween(
    from: Vec3,
    to: Vec3,
    checkPosition: (
        x: number,
        z: number,
        y: number,
    ) => boolean,
    stepSize = 0.05,
): boolean {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dz = to.z - from.z;

    const distance = Math.hypot(dx, dy, dz);

    const steps = Math.max(
        1,
        Math.ceil(distance / stepSize),
    );

    for (let i = 1; i <= steps; i++) {
        const t = i / steps;

        const x = from.x + dx * t;
        const y = from.y + dy * t;
        const z = from.z + dz * t;

        if (!checkPosition(x, z, y)) {
            return false;
        }
    }

    return true;
}