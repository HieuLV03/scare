
import {
    HOSPITAL_LAYOUT,
    type HospitalWall,
} from "./hospital-layout.js";

// ======================================================
// TYPES
// ======================================================

export interface Vec3 {
    x: number;
    y: number;
    z: number;
}

export interface CollisionTriangle {
    a: Vec3;
    b: Vec3;
    c: Vec3;
}

export interface CollisionResult {
    position: Vec3;
    collided: boolean;
    contacts: number;
}

export interface HospitalSpawnPoint {
    name: string;
    position: Vec3;
}

// ======================================================
// VECTOR HELPERS
// ======================================================

function subtract(a: Vec3, b: Vec3): Vec3 {
    return {
        x: a.x - b.x,
        y: a.y - b.y,
        z: a.z - b.z,
    };
}

function add(a: Vec3, b: Vec3): Vec3 {
    return {
        x: a.x + b.x,
        y: a.y + b.y,
        z: a.z + b.z,
    };
}

function scale(v: Vec3, s: number): Vec3 {
    return {
        x: v.x * s,
        y: v.y * s,
        z: v.z * s,
    };
}

function dot(a: Vec3, b: Vec3): number {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

function cross(a: Vec3, b: Vec3): Vec3 {
    return {
        x: a.y * b.z - a.z * b.y,
        y: a.z * b.x - a.x * b.z,
        z: a.x * b.y - a.y * b.x,
    };
}

function triangleNormal(
    a: Vec3,
    b: Vec3,
    c: Vec3,
): Vec3 {
    return cross(subtract(b, a), subtract(c, a));
}

// ======================================================
// CLOSEST POINT
// ======================================================

function closestPointOnSegment(
    p: Vec3,
    a: Vec3,
    b: Vec3,
): Vec3 {
    const ab = subtract(b, a);
    const denominator = dot(ab, ab);

    if (denominator <= 1e-12) return a;

    const t = Math.max(
        0,
        Math.min(
            1,
            dot(subtract(p, a), ab) / denominator,
        ),
    );

    return add(a, scale(ab, t));
}

function closestPointOnTriangle(
    p: Vec3,
    a: Vec3,
    b: Vec3,
    c: Vec3,
): Vec3 {
    const ab = subtract(b, a);
    const ac = subtract(c, a);
    const ap = subtract(p, a);

    const d1 = dot(ab, ap);
    const d2 = dot(ac, ap);

    if (d1 <= 0 && d2 <= 0) return a;

    const bp = subtract(p, b);
    const d3 = dot(ab, bp);
    const d4 = dot(ac, bp);

    if (d3 >= 0 && d4 <= d3) return b;

    const vc = d1 * d4 - d3 * d2;

    if (vc <= 0 && d1 >= 0 && d3 <= 0) {
        return add(
            a,
            scale(ab, d1 / (d1 - d3)),
        );
    }

    const cp = subtract(p, c);
    const d5 = dot(ab, cp);
    const d6 = dot(ac, cp);

    if (d6 >= 0 && d5 <= d6) return c;

    const vb = d5 * d2 - d1 * d6;

    if (vb <= 0 && d2 >= 0 && d6 <= 0) {
        return add(
            a,
            scale(ac, d2 / (d2 - d6)),
        );
    }

    const va = d3 * d6 - d5 * d4;

    if (
        va <= 0 &&
        d4 - d3 >= 0 &&
        d5 - d6 >= 0
    ) {
        const edge = subtract(c, b);
        const denominator = (d4 - d3) + (d5 - d6);

        if (Math.abs(denominator) < 1e-12) {
            return closestPointOnSegment(p, b, c);
        }

        return add(
            b,
            scale(edge, (d4 - d3) / denominator),
        );
    }

    const denominator = va + vb + vc;

    if (Math.abs(denominator) < 1e-12) {
        const candidates = [
            closestPointOnSegment(p, a, b),
            closestPointOnSegment(p, b, c),
            closestPointOnSegment(p, c, a),
        ];

        return candidates.reduce((best, point) => {
            const d = dot(
                subtract(p, point),
                subtract(p, point),
            );

            const bestD = dot(
                subtract(p, best),
                subtract(p, best),
            );

            return d < bestD ? point : best;
        });
    }

    const v = vb / denominator;
    const w = vc / denominator;

    return add(
        a,
        add(
            scale(ab, v),
            scale(ac, w),
        ),
    );
}

// ======================================================
// CREATE WALL COLLISION TRIANGLES
// ======================================================

function makeBoxTriangles(
    wall: HospitalWall,
): CollisionTriangle[] {
    const x0 = wall.x - wall.width / 2;
    const x1 = wall.x + wall.width / 2;

    const y0 = wall.y - wall.height / 2;
    const y1 = wall.y + wall.height / 2;

    const z0 = wall.z - wall.depth / 2;
    const z1 = wall.z + wall.depth / 2;

    const p = {
        lbf: { x: x0, y: y0, z: z1 },
        rbf: { x: x1, y: y0, z: z1 },
        ltf: { x: x0, y: y1, z: z1 },
        rtf: { x: x1, y: y1, z: z1 },

        lbb: { x: x0, y: y0, z: z0 },
        rbb: { x: x1, y: y0, z: z0 },
        ltb: { x: x0, y: y1, z: z0 },
        rtb: { x: x1, y: y1, z: z0 },
    };

    const faces: Vec3[][] = [
        [p.lbf, p.rbf, p.rtf, p.ltf],
        [p.rbb, p.lbb, p.ltb, p.rtb],
        [p.lbb, p.lbf, p.ltf, p.ltb],
        [p.rbf, p.rbb, p.rtb, p.rtf],
        [p.ltf, p.rtf, p.rtb, p.ltb],
        [p.lbb, p.rbb, p.rbf, p.lbf],
    ];

    const triangles: CollisionTriangle[] = [];

    for (const [a, b, c, d] of faces) {
        triangles.push(
            { a, b, c },
            { a, b: c, c: d },
        );
    }

    return triangles;
}

// ======================================================
// SPHERE COLLISION
// ======================================================

function resolveSphere(
    center: Vec3,
    radius: number,
    triangles: CollisionTriangle[],
): {
    center: Vec3;
    collided: boolean;
    contacts: number;
} {
    let result = { ...center };
    let collided = false;
    let contacts = 0;

    for (let iteration = 0; iteration < 4; iteration++) {
        let changed = false;

        for (const triangle of triangles) {
            const closest = closestPointOnTriangle(
                result,
                triangle.a,
                triangle.b,
                triangle.c,
            );

            const delta = subtract(result, closest);
            const distanceSquared = dot(delta, delta);

            if (distanceSquared >= radius * radius) {
                continue;
            }

            let normal: Vec3;
            let distance: number;

            if (distanceSquared > 1e-12) {
                distance = Math.sqrt(distanceSquared);
                normal = scale(delta, 1 / distance);
            } else {
                normal = triangleNormal(
                    triangle.a,
                    triangle.b,
                    triangle.c,
                );

                const length = Math.sqrt(dot(normal, normal));

                if (length <= 1e-12) continue;

                normal = scale(normal, 1 / length);
                distance = 0;
            }

            result = add(
                result,
                scale(normal, radius - distance + 1e-5),
            );

            collided = true;
            contacts++;
            changed = true;
        }

        if (!changed) break;
    }

    return {
        center: result,
        collided,
        contacts,
    };
}

// ======================================================
// PLAYER COLLISION RESOLUTION
// ======================================================

export function resolveHospitalPlayerCollision(
    position: Vec3,
    triangles: CollisionTriangle[],
    radius = 0.35,
    height = 1.8,
): CollisionResult {
    let feet = { ...position };
    let collided = false;
    let contacts = 0;

    const offsets = [
        radius,
        Math.max(radius, height / 2),
        Math.max(radius, height - radius),
    ];

    for (let iteration = 0; iteration < 4; iteration++) {
        let changed = false;

        for (const offset of offsets) {
            const center = {
                x: feet.x,
                y: feet.y + offset,
                z: feet.z,
            };

            const result = resolveSphere(
                center,
                radius,
                triangles,
            );

            if (!result.collided) continue;

            feet.x += result.center.x - center.x;
            feet.y += result.center.y - center.y;
            feet.z += result.center.z - center.z;

            collided = true;
            contacts += result.contacts;
            changed = true;
        }

        if (!changed) break;
    }

    return {
        position: feet,
        collided,
        contacts,
    };
}

// ======================================================
// HOSPITAL COLLISION - PROCEDURAL THREE.JS MAP
// Không đọc GLB, không dùng NodeIO, không tìm marker.
// ======================================================

export class HospitalCollision {
    private readonly triangles: CollisionTriangle[];

    private constructor() {
        this.triangles = HOSPITAL_LAYOUT.walls.flatMap(
            (wall) => makeBoxTriangles(wall),
        );
    }

    // ==================================================
    // LOAD PROCEDURAL MAP
    // ==================================================

    static async load(): Promise<HospitalCollision> {
        console.log(
            "========== PROCEDURAL HOSPITAL COLLISION V2 ==========",
        );

        const collision = new HospitalCollision();

        const spawnPoints = collision.getSpawnPoints();

        console.log("[HospitalCollision] Procedural map loaded:", {
            mapId: HOSPITAL_LAYOUT.id,
            width: HOSPITAL_LAYOUT.width,
            depth: HOSPITAL_LAYOUT.depth,
            walls: HOSPITAL_LAYOUT.walls.length,
            triangles: collision.triangles.length,
            spawnPoints,
        });

        // Kiểm tra layout ngay khi tạo collision.
        if (spawnPoints.length === 0) {
            throw new Error(
                "[HospitalCollision] HOSPITAL_LAYOUT has no spawn points.",
            );
        }

        return collision;
    }

    // ==================================================
    // SPAWN POINTS
    // ==================================================

    getSpawnPoints(): HospitalSpawnPoint[] {
        return HOSPITAL_LAYOUT.spawns.map((spawn) => ({
            name: spawn.name,
            position: {
                x: spawn.position.x,
                y: spawn.position.y,
                z: spawn.position.z,
            },
        }));
    }

    getSpawnGroundPosition(
        spawn: HospitalSpawnPoint,
        maxDrop = 8,
    ): Vec3 | null {
        const { x, y, z } = spawn.position;

        if (
            !Number.isFinite(x) ||
            !Number.isFinite(y) ||
            !Number.isFinite(z)
        ) {
            console.warn(
                "[HospitalCollision] Invalid spawn coordinates:",
                spawn,
            );

            return null;
        }

        const groundY = this.getGroundY(
            x,
            z,
            y + 0.01,
            maxDrop,
        );

        if (groundY === null) {
            console.warn(
                "[HospitalCollision] No ground at spawn:",
                spawn,
            );

            return null;
        }

        const canStand = this.canMoveTo(
            x,
            z,
            0.35,
            groundY,
            1.8,
        );

        if (!canStand) {
            console.warn(
                "[HospitalCollision] Spawn blocked:",
                spawn,
            );

            return null;
        }

        return {
            x,
            y: groundY,
            z,
        };
    }

    // ==================================================
    // COLLISION DATA
    // ==================================================

    getTriangleCount(): number {
        return this.triangles.length;
    }

    getCollisionBoxes(): CollisionTriangle[] {
        return this.triangles;
    }

    // ==================================================
    // GROUND
    // ==================================================

    getGroundY(
        x: number,
        z: number,
        maxY: number,
        maxDrop = 8,
        _minSupportedSamples = 5,
    ): number | null {
        if (
            !Number.isFinite(x) ||
            !Number.isFinite(z) ||
            !Number.isFinite(maxY)
        ) {
            return null;
        }

        const groundY = 0;

        const halfWidth = HOSPITAL_LAYOUT.width / 2;
        const halfDepth = HOSPITAL_LAYOUT.depth / 2;

        // Trừ độ dày tường và một khoảng an toàn.
        const margin = 0.5;

        const inside =
            Math.abs(x) <= halfWidth - margin &&
            Math.abs(z) <= halfDepth - margin;

        if (!inside) return null;

        if (maxY < groundY) return null;

        if (maxY - groundY > maxDrop) return null;

        return groundY;
    }

    // ==================================================
    // MOVEMENT BETWEEN TWO POSITIONS
    // ==================================================

    canMoveBetween(
        from: Vec3,
        to: Vec3,
        radius = 0.35,
        height = 1.8,
    ): boolean {
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const dz = to.z - from.z;

        const distance = Math.hypot(dx, dy, dz);

        const stepSize = Math.max(radius * 0.25, 0.05);

        const steps = Math.max(
            1,
            Math.ceil(distance / stepSize),
        );

        for (let i = 1; i <= steps; i++) {
            const t = i / steps;

            const x = from.x + dx * t;
            const y = from.y + dy * t;
            const z = from.z + dz * t;

            if (
                !this.canMoveTo(
                    x,
                    z,
                    radius,
                    y,
                    height,
                )
            ) {
                return false;
            }
        }

        return true;
    }

    // ==================================================
    // CHECK PLAYER POSITION
    // ==================================================

    canMoveTo(
        x: number,
        z: number,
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

        const halfWidth = HOSPITAL_LAYOUT.width / 2;
        const halfDepth = HOSPITAL_LAYOUT.depth / 2;

        const wallThickness = HOSPITAL_LAYOUT.wallThickness;

        // Giới hạn bên trong tường bao.
        const minBoundaryX = -halfWidth + wallThickness / 2;
        const maxBoundaryX = halfWidth - wallThickness / 2;

        const minBoundaryZ = -halfDepth + wallThickness / 2;
        const maxBoundaryZ = halfDepth - wallThickness / 2;

        if (
            x - radius < minBoundaryX ||
            x + radius > maxBoundaryX ||
            z - radius < minBoundaryZ ||
            z + radius > maxBoundaryZ
        ) {
            return false;
        }

        const minX = x - radius;
        const maxX = x + radius;

        const minY = y;
        const maxY = y + height;

        const minZ = z - radius;
        const maxZ = z + radius;

        const collisionRadius = Math.max(
            0.01,
            radius - 0.02,
        );

        const radiusSquared =
            collisionRadius * collisionRadius;

        const centers = [
            y + Math.min(radius, height / 2),
            y + height / 2,
            y + Math.max(height - radius, height / 2),
        ];

        for (const triangle of this.triangles) {
            const { a, b, c } = triangle;

            // Broad phase: loại triangle nằm ngoài player bounds.
            if (
                Math.max(a.x, b.x, c.x) < minX ||
                Math.min(a.x, b.x, c.x) > maxX ||
                Math.max(a.y, b.y, c.y) < minY ||
                Math.min(a.y, b.y, c.y) > maxY ||
                Math.max(a.z, b.z, c.z) < minZ ||
                Math.min(a.z, b.z, c.z) > maxZ
            ) {
                continue;
            }

            const normal = triangleNormal(a, b, c);

            const normalLength = Math.hypot(
                normal.x,
                normal.y,
                normal.z,
            );

            if (normalLength < 1e-8) continue;

            // Bỏ mặt nằm ngang, chỉ kiểm tra mặt tường đứng.
            if (
                Math.abs(normal.y) / normalLength > 0.65
            ) {
                continue;
            }

            for (const centerY of centers) {
                const closest = closestPointOnTriangle(
                    { x, y: centerY, z },
                    a,
                    b,
                    c,
                );

                const dx = x - closest.x;
                const dy = centerY - closest.y;
                const dz = z - closest.z;

                const distanceSquared =
                    dx * dx + dy * dy + dz * dz;

                if (distanceSquared < radiusSquared) {
                    return false;
                }
            }
        }

        return true;
    }
}
