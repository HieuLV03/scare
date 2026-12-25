
import {
    HOSPITAL_LAYOUT,
    HOSPITAL_DOORS,
} from "../hospital-layout.js";

import type {
    HospitalWall,
} from "../hospital-layout.js";

import type {
    Vec3,
    CollisionTriangle,
    CollisionResult,
    HospitalSpawnPoint,
} from "./collision-types.js";

import {
    makeBoxTriangles,
} from "./collision-geometry.js";

import {
    resolveHospitalPlayerCollision,
} from "./collision-resolve.js";

import {
    canMoveTo,
    canMoveBetween,
} from "./collision-check.js";

import {
    getHospitalGroundY,
} from "./ground-check.js";

import {
    getHospitalSpawnPoints,
    getValidHospitalSpawnPosition,
} from "./spawn-check.js";

export type {
    Vec3,
    CollisionTriangle,
    CollisionResult,
    HospitalSpawnPoint,
} from "./collision-types.js";

export {
    makeBoxTriangles,
    closestPointOnTriangle,
} from "./collision-geometry.js";

export {
    resolveHospitalPlayerCollision,
} from "./collision-resolve.js";

export {
    canMoveTo,
    canMoveBetween,
} from "./collision-check.js";

export class HospitalCollision {
    private readonly staticCollisionBoxes: HospitalWall[];

    private collisionBoxes: HospitalWall[];

    private triangles: CollisionTriangle[];

    private readonly openDoors = new Set<string>();

    private constructor() {
        this.staticCollisionBoxes = [
            ...HOSPITAL_LAYOUT.walls,
            ...HOSPITAL_LAYOUT.obstacles,
        ];

        this.collisionBoxes = [
            ...this.staticCollisionBoxes,
        ];

        // Tất cả cửa mặc định đóng.
        for (const door of HOSPITAL_DOORS) {
            this.collisionBoxes.push(
                this.createDoorCollision(door),
            );
        }

        this.triangles = this.collisionBoxes.flatMap(
            (box) => makeBoxTriangles(box),
        );
    }

    private createDoorCollision(
        door: typeof HOSPITAL_DOORS[number],
    ): HospitalWall {
        return {
            id: `door-collision-${door.id}`,
            x: door.x,
            y: door.y + door.height / 2,
            z: door.z,
            width: door.depth,
            height: door.height,
            depth: door.width,
        };
    }

    private rebuildCollision(): void {
        this.triangles = this.collisionBoxes.flatMap(
            (box) => makeBoxTriangles(box),
        );
    }

    /**
     * Cập nhật collision cửa.
     * open = true: bỏ collision.
     * open = false: thêm collision.
     */
    setDoorOpen(
        doorId: string,
        open: boolean,
    ): boolean {
        const door = HOSPITAL_DOORS.find(
            (item: typeof HOSPITAL_DOORS[number]) =>
                item.id === doorId,
        );

        if (!door) return false;

        const collisionId = `door-collision-${doorId}`;

        this.collisionBoxes = this.collisionBoxes.filter(
            (box) => box.id !== collisionId,
        );

        if (open) {
            this.openDoors.add(doorId);
        } else {
            this.openDoors.delete(doorId);

            this.collisionBoxes.push(
                this.createDoorCollision(door),
            );
        }

        this.rebuildCollision();

        return true;
    }

    isDoorOpen(doorId: string): boolean {
        return this.openDoors.has(doorId);
    }

    static async load(): Promise<HospitalCollision> {
        const collision = new HospitalCollision();

        console.log("[HospitalCollision] Loaded:", {
            mapId: HOSPITAL_LAYOUT.id,
            width: HOSPITAL_LAYOUT.width,
            depth: HOSPITAL_LAYOUT.depth,
            walls: HOSPITAL_LAYOUT.walls.length,
            obstacles: HOSPITAL_LAYOUT.obstacles.length,
            doors: HOSPITAL_DOORS.length,
            triangles: collision.triangles.length,
        });

        for (const spawn of collision.getSpawnPoints()) {
            const { x, y, z } = spawn.position;

            console.log("[SPAWN COLLISION TEST]", {
                name: spawn.name,
                position: { x, y, z },

                canMoveTo: collision.canMoveTo(
                    x,
                    z,
                    0.35,
                    0,
                    1.8,
                ),

                groundY: collision.getGroundY(
                    x,
                    z,
                    0.05,
                    12,
                ),
            });
        }

        return collision;
    }

    getSpawnPoints(): HospitalSpawnPoint[] {
        return getHospitalSpawnPoints(
            HOSPITAL_LAYOUT.spawns,
        );
    }

    getSpawnGroundPosition(
        spawn: HospitalSpawnPoint,
        maxDrop = 8,
    ): Vec3 | null {
        return getValidHospitalSpawnPosition(
            spawn,

            (
                x: number,
                z: number,
                maxY: number,
                drop: number,
            ) => this.getGroundY(x, z, maxY, drop),

            (
                x: number,
                z: number,
                radius: number,
                y: number,
                height: number,
            ) => this.canMoveTo(
                x,
                z,
                radius,
                y,
                height,
            ),

            maxDrop,
        );
    }

    getTriangleCount(): number {
        return this.triangles.length;
    }

    getCollisionBoxes(): CollisionTriangle[] {
        return this.triangles;
    }

    getGroundY(
        x: number,
        z: number,
        maxY: number,
        maxDrop = 8,
        _minSupportedSamples = 5,
    ): number | null {
        return getHospitalGroundY(
            x,
            z,
            maxY,
            HOSPITAL_LAYOUT,
            maxDrop,
        );
    }

    canMoveBetween(
        from: Vec3,
        to: Vec3,
        radius = 0.35,
        height = 1.8,
    ): boolean {
        return canMoveBetween(
            from,
            to,

            (
                x: number,
                z: number,
                y: number,
            ) => this.canMoveTo(
                x,
                z,
                radius,
                y,
                height,
            ),
        );
    }

    canMoveTo(
        x: number,
        z: number,
        radius = 0.35,
        y = 0,
        height = 1.8,
    ): boolean {
        return canMoveTo(
            x,
            z,
            this.collisionBoxes,
            HOSPITAL_LAYOUT.width,
            HOSPITAL_LAYOUT.depth,
            HOSPITAL_LAYOUT.wallThickness,
            radius,
            y,
            height,
        );
    }
}
