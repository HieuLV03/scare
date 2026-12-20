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