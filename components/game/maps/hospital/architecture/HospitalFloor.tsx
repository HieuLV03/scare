"use client";

import * as THREE from "three";

import {
    HOSPITAL_LAYOUT,
} from "@/shared/maps/hospital-layout";

interface Props {
    floorMaterial: THREE.Material;
    groutMaterial: THREE.Material;
}

export default function HospitalFloor({
    floorMaterial,
    groutMaterial,
}: Props) {
    const tileSize = 2;

    const columns = Math.floor(
        HOSPITAL_LAYOUT.width / tileSize,
    );

    const rows = Math.floor(
        HOSPITAL_LAYOUT.depth / tileSize,
    );

    return (
        <group name="HospitalFloor">

            {/* FLOOR BASE */}
            <mesh
                position={[0, -0.12, 0]}
                receiveShadow
                material={floorMaterial}
            >
                <boxGeometry
                    args={[
                        HOSPITAL_LAYOUT.width,
                        0.24,
                        HOSPITAL_LAYOUT.depth,
                    ]}
                />
            </mesh>

            {/* TILE GROUT */}
            <group name="FloorGrout">

                {Array.from({ length: columns + 1 }).map(
                    (_, index) => {
                        const x =
                            -HOSPITAL_LAYOUT.width / 2 +
                            index * tileSize;

                        return (
                            <mesh
                                key={`x-${index}`}
                                position={[x, 0.006, 0]}
                                material={groutMaterial}
                            >
                                <boxGeometry
                                    args={[
                                        0.018,
                                        0.008,
                                        HOSPITAL_LAYOUT.depth,
                                    ]}
                                />
                            </mesh>
                        );
                    },
                )}

                {Array.from({ length: rows + 1 }).map(
                    (_, index) => {
                        const z =
                            -HOSPITAL_LAYOUT.depth / 2 +
                            index * tileSize;

                        return (
                            <mesh
                                key={`z-${index}`}
                                position={[0, 0.006, z]}
                                material={groutMaterial}
                            >
                                <boxGeometry
                                    args={[
                                        HOSPITAL_LAYOUT.width,
                                        0.008,
                                        0.018,
                                    ]}
                                />
                            </mesh>
                        );
                    },
                )}

            </group>
        </group>
    );
}