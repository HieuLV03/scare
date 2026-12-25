import type {
    HospitalSpawn,
} from "../hospital-layout.js";

import type {
    HospitalSpawnPoint,
    Vec3,
} from "./collision-types.js";

export function getHospitalSpawnPoints(
    spawns: readonly HospitalSpawn[],
): HospitalSpawnPoint[] {
    return spawns.map((spawn) => ({
        name: spawn.name,
        position: {
            x: spawn.position.x,
            y: spawn.position.y,
            z: spawn.position.z,
        },
    }));
}

export function getValidHospitalSpawnPosition(
    spawn: HospitalSpawnPoint,
    getGroundY: (
        x: number,
        z: number,
        maxY: number,
        maxDrop: number,
    ) => number | null,
    canMoveTo: (
        x: number,
        z: number,
        radius: number,
        y: number,
        height: number,
    ) => boolean,
    maxDrop = 8,
): Vec3 | null {
    const { x, y, z } = spawn.position;

    if (
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        !Number.isFinite(z)
    ) {
        return null;
    }

    const groundY = getGroundY(
        x,
        z,
        y + 0.01,
        maxDrop,
    );

    if (groundY === null) return null;

    if (!canMoveTo(x, z, 0.35, groundY, 1.8)) {
        return null;
    }

    return {
        x,
        y: groundY,
        z,
    };
}