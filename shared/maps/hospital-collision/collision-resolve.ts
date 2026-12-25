import type {
    Vec3,
    CollisionTriangle,
    CollisionResult,
} from "./collision-types.js";

import {
    closestPointOnTriangle,
    triangleNormal,
} from "./collision-geometry.js";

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

function resolveSphere(
    center: Vec3,
    radius: number,
    triangles: CollisionTriangle[],
) {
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