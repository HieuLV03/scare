"use client";

import * as THREE from "three";

import {
    HOSPITAL_LAYOUT,
} from "@/shared/maps/hospital-layout";

interface Props {
    wallMaterial: THREE.Material;
    trimMaterial: THREE.Material;
}

export default function HospitalArchitecture({
    wallMaterial,
    trimMaterial,
}: Props) {
    return (
        <group name="HospitalArchitecture">

            {/* WALLS */}
            <group name="HospitalWalls">
                {HOSPITAL_LAYOUT.walls.map((wall) => (
                    <mesh
                        key={wall.id}
                        name={wall.id}
                        position={[
                            wall.x,
                            wall.y,
                            wall.z,
                        ]}
                        material={wallMaterial}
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

            {/* WALL BASE TRIMS */}
            <group name="HospitalWallTrims">
                {HOSPITAL_LAYOUT.walls.map((wall) => (
                    <mesh
                        key={`trim-${wall.id}`}
                        position={[
                            wall.x,
                            0.12,
                            wall.z,
                        ]}
                        material={trimMaterial}
                    >
                        <boxGeometry
                            args={[
                                wall.width,
                                0.22,
                                wall.depth,
                            ]}
                        />
                    </mesh>
                ))}
            </group>

            {/* CEILING */}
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
                    color="#333437"
                    roughness={0.96}
                    side={THREE.DoubleSide}
                />
            </mesh>

        </group>
    );
}