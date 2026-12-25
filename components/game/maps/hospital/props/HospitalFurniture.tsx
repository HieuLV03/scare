
"use client";

import * as THREE from "three";
import { HOSPITAL_LAYOUT } from "@/shared/maps/hospital-layout";

const metal = new THREE.MeshStandardMaterial({
    color: "#555b5c",
    metalness: 0.65,
    roughness: 0.65,
});

const mattress = new THREE.MeshStandardMaterial({
    color: "#aaa397",
    roughness: 0.96,
});

const dirtyWhite = new THREE.MeshStandardMaterial({
    color: "#c0b9aa",
    roughness: 0.95,
});

const cabinetMaterial = new THREE.MeshStandardMaterial({
    color: "#53585a",
    metalness: 0.35,
    roughness: 0.75,
});

const receptionMaterial = new THREE.MeshStandardMaterial({
    color: "#45413d",
    roughness: 0.82,
});

type Obstacle = (typeof HOSPITAL_LAYOUT.obstacles)[number];

function HospitalBed({ obstacle }: { obstacle: Obstacle }) {
    const width = obstacle.width;
    const depth = obstacle.depth;

    // Giữ nội thất thấp, gọn và đúng kích thước obstacle.
    const bedWidth = width * 0.9;
    const bedDepth = depth * 0.88;

    return (
        <group
            name={`HospitalBed-${obstacle.id}`}
            position={[obstacle.x, 0, obstacle.z]}
        >
            {/* Khung giường */}
            <mesh position={[0, 0.38, 0]} material={metal}>
                <boxGeometry args={[bedWidth, 0.1, bedDepth]} />
            </mesh>

            {/* Nệm */}
            <mesh position={[0, 0.51, 0]} material={mattress}>
                <boxGeometry args={[
                    bedWidth * 0.94,
                    0.16,
                    bedDepth * 0.94,
                ]} />
            </mesh>

            {/* Gối */}
            <mesh
                position={[0, 0.62, -bedDepth * 0.31]}
                material={dirtyWhite}
            >
                <boxGeometry args={[
                    bedWidth * 0.55,
                    0.07,
                    bedDepth * 0.16,
                ]} />
            </mesh>

            {/* Đầu giường */}
            <mesh
                position={[0, 0.68, -bedDepth / 2]}
                material={metal}
            >
                <boxGeometry args={[bedWidth, 0.3, 0.06]} />
            </mesh>

            {/* Chân giường */}
            {[-1, 1].map((x) =>
                [-1, 1].map((z) => (
                    <mesh
                        key={`${x}-${z}`}
                        position={[
                            x * bedWidth * 0.4,
                            0.19,
                            z * bedDepth * 0.4,
                        ]}
                        material={metal}
                    >
                        <boxGeometry args={[0.07, 0.38, 0.07]} />
                    </mesh>
                )),
            )}
        </group>
    );
}

function OperationTable({ obstacle }: { obstacle: Obstacle }) {
    return (
        <group
            name="OperationTable"
            position={[obstacle.x, 0, obstacle.z]}
        >
            <mesh position={[0, 0.82, 0]} material={metal}>
                <boxGeometry args={[
                    obstacle.width * 0.95,
                    0.14,
                    obstacle.depth * 0.95,
                ]} />
            </mesh>

            <mesh position={[0, 0.94, 0]}>
                <boxGeometry args={[
                    obstacle.width * 0.9,
                    0.1,
                    obstacle.depth * 0.9,
                ]} />
                <meshStandardMaterial
                    color="#888e8d"
                    roughness={0.6}
                    metalness={0.25}
                />
            </mesh>

            <mesh position={[0, 0.4, 0]} material={metal}>
                <boxGeometry args={[0.14, 0.8, 0.14]} />
            </mesh>

            <mesh position={[0, 0.08, 0]} material={metal}>
                <boxGeometry args={[
                    obstacle.width * 0.5,
                    0.12,
                    obstacle.depth * 0.5,
                ]} />
            </mesh>
        </group>
    );
}

function StorageCabinet({ obstacle }: { obstacle: Obstacle }) {
    return (
        <group
            name="StorageCabinet"
            position={[obstacle.x, obstacle.height / 2, obstacle.z]}
        >
            <mesh material={cabinetMaterial}>
                <boxGeometry args={[
                    obstacle.width,
                    obstacle.height,
                    obstacle.depth,
                ]} />
            </mesh>

            {/* Tay nắm */}
            <mesh
                position={[obstacle.width / 2 + 0.02, 0, 0]}
                material={metal}
            >
                <boxGeometry args={[0.035, 0.12, 0.06]} />
            </mesh>
        </group>
    );
}

function ReceptionCounter({ obstacle }: { obstacle: Obstacle }) {
    return (
        <group
            name="ReceptionCounter"
            position={[obstacle.x, 0, obstacle.z]}
        >
            <mesh
                position={[0, obstacle.height / 2, 0]}
                material={receptionMaterial}
            >
                <boxGeometry args={[
                    obstacle.width,
                    obstacle.height,
                    obstacle.depth,
                ]} />
            </mesh>

            <mesh
                position={[0, obstacle.height + 0.04, 0]}
                material={metal}
            >
                <boxGeometry args={[
                    obstacle.width + 0.08,
                    0.08,
                    obstacle.depth + 0.08,
                ]} />
            </mesh>
        </group>
    );
}

function OtherObstacle({ obstacle }: { obstacle: Obstacle }) {
    return (
        <mesh
            name={obstacle.id}
            position={[obstacle.x, obstacle.y, obstacle.z]}
        >
            <boxGeometry args={[
                obstacle.width,
                obstacle.height,
                obstacle.depth,
            ]} />
            <meshStandardMaterial
                color="#62615c"
                roughness={0.85}
            />
        </mesh>
    );
}

export default function HospitalFurniture() {
    return (
        <group name="HospitalFurniture">
            {HOSPITAL_LAYOUT.obstacles.map((obstacle) => {
                const id = obstacle.id.toLowerCase();

                if (id.includes("bed")) {
                    return (
                        <HospitalBed
                            key={obstacle.id}
                            obstacle={obstacle}
                        />
                    );
                }

                if (
                    id.includes("operation") ||
                    id.includes("surgery")
                ) {
                    return (
                        <OperationTable
                            key={obstacle.id}
                            obstacle={obstacle}
                        />
                    );
                }

                if (
                    id.includes("cabinet") ||
                    id.includes("storage")
                ) {
                    return (
                        <StorageCabinet
                            key={obstacle.id}
                            obstacle={obstacle}
                        />
                    );
                }

                if (
                    id.includes("reception") ||
                    id.includes("counter")
                ) {
                    return (
                        <ReceptionCounter
                            key={obstacle.id}
                            obstacle={obstacle}
                        />
                    );
                }

                return (
                    <OtherObstacle
                        key={obstacle.id}
                        obstacle={obstacle}
                    />
                );
            })}
        </group>
    );
}
