import type {
    HospitalWall,
} from "../hospital-layout.js";

import type {
    Vec3,
    CollisionTriangle,
} from "./collision-types.js";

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

export function triangleNormal(
    a: Vec3,
    b: Vec3,
    c: Vec3,
): Vec3 {
    return cross(
        subtract(b, a),
        subtract(c, a),
    );
}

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

export function closestPointOnTriangle(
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
// BOX -> 12 TRIANGLES
// ======================================================

export function makeBoxTriangles(
    box: HospitalWall,
): CollisionTriangle[] {
    const x0 = box.x - box.width / 2;
    const x1 = box.x + box.width / 2;

    const y0 = box.y - box.height / 2;
    const y1 = box.y + box.height / 2;

    const z0 = box.z - box.depth / 2;
    const z1 = box.z + box.depth / 2;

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