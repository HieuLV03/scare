
export interface HospitalVec3 {
    x: number;
    y: number;
    z: number;
}

export interface HospitalWall {
    id: string;
    x: number;
    y: number;
    z: number;
    width: number;
    height: number;
    depth: number;
}

export interface HospitalSpawn {
    name: string;
    position: HospitalVec3;
}

export interface HospitalDoor {
    id: string;
    x: number;
    y: number;
    z: number;
    width: number;
    height: number;
    depth: number;
    rotation: number;
}

// ======================================================
// HOSPITAL DOORS
// ======================================================

export const HOSPITAL_DOORS: HospitalDoor[] = [
    {
        id: "hospital-door-1",
        x: -3,
        y: 0,
        z: -7.5,
        width: 1.35,
        height: 2.35,
        depth: 0.12,
        rotation: Math.PI / 2,
    },
    {
        id: "hospital-door-2",
        x: 3,
        y: 0,
        z: -7.5,
        width: 1.35,
        height: 2.35,
        depth: 0.12,
        rotation: -Math.PI / 2,
    },
    {
        id: "hospital-door-3",
        x: -3,
        y: 0,
        z: -1.5,
        width: 1.35,
        height: 2.35,
        depth: 0.12,
        rotation: Math.PI / 2,
    },
    {
        id: "hospital-door-4",
        x: 3,
        y: 0,
        z: -1.5,
        width: 1.35,
        height: 2.35,
        depth: 0.12,
        rotation: -Math.PI / 2,
    },
    {
        id: "hospital-door-5",
        x: -3,
        y: 0,
        z: 6,
        width: 1.35,
        height: 2.35,
        depth: 0.12,
        rotation: Math.PI / 2,
    },
    {
        id: "hospital-door-6",
        x: 3,
        y: 0,
        z: 6,
        width: 1.35,
        height: 2.35,
        depth: 0.12,
        rotation: -Math.PI / 2,
    },
];

// Khoảng trống tường lớn hơn cánh cửa một chút để nhân vật đi qua.
const DOOR_OPENING_WIDTH = 1.55;

// ======================================================
// SPLIT WALLS AROUND DOORS
// ======================================================

function createCorridorWalls(): HospitalWall[] {
    const result: HospitalWall[] = [];

    const wallZPositions = [-16, -8, 0, 8, 16];

    for (let i = 0; i < wallZPositions.length; i++) {
        const centerZ = wallZPositions[i];

        for (const side of ["left", "right"] as const) {
            const wall: HospitalWall = {
                id: `corridor-${side}-${i}`,
                x: side === "left" ? -3 : 3,
                y: 1.5,
                z: centerZ,
                width: 0.25,
                height: 3,
                depth: 3.8,
            };

            const wallMinZ = wall.z - wall.depth / 2;
            const wallMaxZ = wall.z + wall.depth / 2;

            const openings = HOSPITAL_DOORS
                .filter((door) => (
                    Math.abs(door.x - wall.x) < 0.001
                ))
                .map((door) => ({
                    min: door.z - DOOR_OPENING_WIDTH / 2,
                    max: door.z + DOOR_OPENING_WIDTH / 2,
                }))
                .filter((opening) => (
                    opening.max > wallMinZ &&
                    opening.min < wallMaxZ
                ))
                .sort((a, b) => a.min - b.min);

            let cursor = wallMinZ;
            let segmentIndex = 0;

            for (const opening of openings) {
                const openingMin = Math.max(opening.min, wallMinZ);
                const openingMax = Math.min(opening.max, wallMaxZ);

                if (openingMin > cursor) {
                    const depth = openingMin - cursor;

                    result.push({
                        ...wall,
                        id: `${wall.id}-segment-${segmentIndex++}`,
                        z: cursor + depth / 2,
                        depth,
                    });
                }

                cursor = Math.max(cursor, openingMax);
            }

            if (cursor < wallMaxZ) {
                const depth = wallMaxZ - cursor;

                result.push({
                    ...wall,
                    id: `${wall.id}-segment-${segmentIndex}`,
                    z: cursor + depth / 2,
                    depth,
                });
            }
        }
    }

    return result;
}

// ======================================================
// HOSPITAL LAYOUT
// ======================================================

export const HOSPITAL_LAYOUT = {
    id: "hospital",

    width: 30,
    depth: 40,

    wallHeight: 3,
    wallThickness: 0.3,

    spawns: [
        {
            name: "SPAWN_1",
            position: { x: -9, y: 0, z: -16 },
        },
        {
            name: "SPAWN_2",
            position: { x: 9, y: 0, z: -16 },
        },
        {
            name: "SPAWN_3",
            position: { x: -9, y: 0, z: 16 },
        },
        {
            name: "SPAWN_4",
            position: { x: 9, y: 0, z: 16 },
        },
    ] satisfies HospitalSpawn[],

    walls: [
        {
            id: "outer-left",
            x: -15,
            y: 1.5,
            z: 0,
            width: 0.3,
            height: 3,
            depth: 40,
        },
        {
            id: "outer-right",
            x: 15,
            y: 1.5,
            z: 0,
            width: 0.3,
            height: 3,
            depth: 40,
        },
        {
            id: "outer-back",
            x: 0,
            y: 1.5,
            z: -20,
            width: 30,
            height: 3,
            depth: 0.3,
        },
        {
            id: "outer-front",
            x: 0,
            y: 1.5,
            z: 20,
            width: 30,
            height: 3,
            depth: 0.3,
        },

        ...createCorridorWalls(),

        ...[-12, -4, 4, 12].map((z, i) => ({
            id: `west-room-a-${i}`,
            x: -12,
            y: 1.5,
            z,
            width: 6,
            height: 3,
            depth: 0.25,
        })),

        ...[-12, -4, 4, 12].map((z, i) => ({
            id: `east-room-a-${i}`,
            x: 12,
            y: 1.5,
            z,
            width: 6,
            height: 3,
            depth: 0.25,
        })),

        {
            id: "reception-back",
            x: 0,
            y: 1.5,
            z: -18,
            width: 6,
            height: 3,
            depth: 0.25,
        },
    ] satisfies HospitalWall[],

    obstacles: [
        ...[-12, 0, 12].map((z, i) => ({
            id: `bed-left-${i}`,
            x: -10,
            y: 0.55,
            z,
            width: 2,
            height: 1.1,
            depth: 3.1,
        })),

        ...[-12, 0, 12].map((z, i) => ({
            id: `bed-right-${i}`,
            x: 10,
            y: 0.55,
            z,
            width: 2,
            height: 1.1,
            depth: 3.1,
        })),

        {
            id: "reception-counter",
            x: 0,
            y: 0.6,
            z: -17,
            width: 7,
            height: 1.2,
            depth: 1.2,
        },
    ] satisfies HospitalWall[],
} as const;
