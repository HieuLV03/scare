
"use client";

import { useMemo } from "react";
import * as THREE from "three";

import { HOSPITAL_LAYOUT } from "@/shared/maps/hospital-layout";

// ======================================================
// MATERIALS
// ======================================================

function createMaterial(
    color: string,
    roughness = 0.95,
) {
    return new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness: 0,
    });
}

// ======================================================
// WALLS - DÙNG CHUNG HOSPITAL_LAYOUT
// ======================================================

function HospitalWalls() {
    const material = useMemo(
        () => createMaterial("#77747b"),
        [],
    );

    return (
        <group name="HospitalWalls">
            {HOSPITAL_LAYOUT.walls.map((wall) => (
                <mesh
                    key={wall.id}
                    position={[wall.x, wall.y, wall.z]}
                    material={material}
                    castShadow
                    receiveShadow
                >
                    <boxGeometry
                        args={[
                            wall.width,
                            wall.height,
                            wall.depth,
                        ]}
                    />
                </mesh>
            ))}
        </group>
    );
}

// ======================================================
// FLOOR
// ======================================================

function Floor() {
    const material = useMemo(
        () => createMaterial("#45434a"),
        [],
    );

    return (
        <mesh
            name="HospitalFloor"
            position={[0, -0.1, 0]}
            material={material}
            receiveShadow
        >
            <boxGeometry
                args={[
                    HOSPITAL_LAYOUT.width,
                    0.2,
                    HOSPITAL_LAYOUT.depth,
                ]}
            />
        </mesh>
    );
}

// ======================================================
// CEILING
// ======================================================

function Ceiling() {
    return (
        <mesh
            name="HospitalCeiling"
            position={[
                0,
                HOSPITAL_LAYOUT.wallHeight + 0.1,
                0,
            ]}
        >
            <boxGeometry
                args={[
                    HOSPITAL_LAYOUT.width,
                    0.2,
                    HOSPITAL_LAYOUT.depth,
                ]}
            />
            <meshStandardMaterial
                color="#28272d"
                roughness={1}
                side={THREE.DoubleSide}
            />
        </mesh>
    );
}

// ======================================================
// LIGHTS
// ======================================================

function HospitalLights() {
    const lightPositions = [-14, -7, 0, 7, 14];

    return (
        <group name="HospitalLights">
            {lightPositions.map((z) => (
                <group key={z}>
                    <mesh position={[0, 3.05, z]}>
                        <boxGeometry
                            args={[2, 0.08, 0.35]}
                        />
                        <meshBasicMaterial
                            color="#b9d5e5"
                        />
                    </mesh>

                    <pointLight
                        position={[0, 2.8, z]}
                        color="#9dbbd0"
                        intensity={1.2}
                        distance={8}
                        decay={2}
                    />
                </group>
            ))}
        </group>
    );
}

// ======================================================
// HOSPITAL BEDS
// ======================================================

function HospitalBed({
    position,
}: {
    position: [number, number, number];
}) {
    return (
        <group position={position}>
            {/* Bed frame */}
            <mesh position={[0, 0.5, 0]}>
                <boxGeometry args={[2, 0.25, 3]} />
                <meshStandardMaterial color="#777b80" />
            </mesh>

            {/* Mattress */}
            <mesh position={[0, 0.68, 0]}>
                <boxGeometry args={[1.8, 0.15, 2.7]} />
                <meshStandardMaterial color="#d5d1c8" />
            </mesh>

            {/* Pillow */}
            <mesh position={[0, 0.8, -1.05]}>
                <boxGeometry args={[1.3, 0.12, 0.55]} />
                <meshStandardMaterial color="#eeeae1" />
            </mesh>

            {/* Headboard */}
            <mesh position={[0, 0.85, -1.48]}>
                <boxGeometry args={[2, 0.5, 0.12]} />
                <meshStandardMaterial color="#a9a7a3" />
            </mesh>

            {/* Legs */}
            {[-0.8, 0.8].map((x) =>
                [-1.2, 1.2].map((z) => (
                    <mesh
                        key={`${x}-${z}`}
                        position={[x, 0.2, z]}
                    >
                        <boxGeometry
                            args={[0.12, 0.5, 0.12]}
                        />
                        <meshStandardMaterial
                            color="#45474a"
                        />
                    </mesh>
                )),
            )}
        </group>
    );
}

// ======================================================
// FURNITURE
// ======================================================

function HospitalDetails() {
    return (
        <group name="HospitalDetails">
            {[-10, 10].map((x) =>
                [-12, 0, 12].map((z) => (
                    <HospitalBed
                        key={`${x}-${z}`}
                        position={[x, 0, z]}
                    />
                )),
            )}

            {/* Reception counter */}
            <mesh position={[0, 0.6, -17]}>
                <boxGeometry args={[7, 1.2, 1.2]} />
                <meshStandardMaterial color="#51494a" />
            </mesh>

            {/* Reception computer */}
            <mesh position={[0, 1.25, -17]}>
                <boxGeometry args={[0.8, 0.45, 0.12]} />
                <meshStandardMaterial
                    color="#20252a"
                    metalness={0.3}
                />
            </mesh>
        </group>
    );
}

// ======================================================
// SPAWN DEBUG MARKERS
// Chỉ hiển thị khi bật SHOW_SPAWN_MARKERS
// ======================================================

const SHOW_SPAWN_MARKERS = false;

function SpawnMarkers() {
    if (!SHOW_SPAWN_MARKERS) return null;

    return (
        <group name="SpawnMarkers">
            {HOSPITAL_LAYOUT.spawns.map((spawn) => (
                <mesh
                    key={spawn.name}
                    position={[
                        spawn.position.x,
                        0.08,
                        spawn.position.z,
                    ]}
                >
                    <cylinderGeometry
                        args={[0.45, 0.45, 0.12, 24]}
                    />
                    <meshBasicMaterial
                        color="#00ff66"
                        wireframe
                    />
                </mesh>
            ))}
        </group>
    );
}

// ======================================================
// COMPLETE MAP
// ======================================================

export default function HospitalMap() {
    return (
        <group name="HospitalMap">
            <Floor />
            <HospitalWalls />
            <Ceiling />
            <HospitalLights />
            <HospitalDetails />
            <SpawnMarkers />
        </group>
    );
}
