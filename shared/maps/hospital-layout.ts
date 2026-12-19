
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

// Mặt sàn: X từ -15 đến 15, Z từ -20 đến 20.
// Mặt trên của sàn ở Y = 0.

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
        // Tường bao ngoài
        { id: "outer-left", x: -15, y: 1.5, z: 0, width: 0.3, height: 3, depth: 40 },
        { id: "outer-right", x: 15, y: 1.5, z: 0, width: 0.3, height: 3, depth: 40 },
        { id: "outer-back", x: 0, y: 1.5, z: -20, width: 30, height: 3, depth: 0.3 },
        { id: "outer-front", x: 0, y: 1.5, z: 20, width: 30, height: 3, depth: 0.3 },

        // Hai bên hành lang chính. Chừa cửa vào phòng.
        ...[-16, -8, 0, 8, 16].flatMap((z, i) => [
            {
                id: `corridor-left-${i}`,
                x: -3,
                y: 1.5,
                z,
                width: 0.25,
                height: 3,
                depth: 3.8,
            },
            {
                id: `corridor-right-${i}`,
                x: 3,
                y: 1.5,
                z,
                width: 0.25,
                height: 3,
                depth: 3.8,
            },
        ]),

        // Vách ngăn phòng phía Tây
        ...[-12, -4, 4, 12].flatMap((z, i) => [
            {
                id: `west-room-a-${i}`,
                x: -12,
                y: 1.5,
                z,
                width: 6,
                height: 3,
                depth: 0.25,
            },
        ]),

        // Vách ngăn phòng phía Đông
        ...[-12, -4, 4, 12].flatMap((z, i) => [
            {
                id: `east-room-a-${i}`,
                x: 12,
                y: 1.5,
                z,
                width: 6,
                height: 3,
                depth: 0.25,
            },
        ]),

        // Khu tiếp tân cuối hành lang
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
} as const;
