
"use client";

import * as THREE from "three";

const metal = new THREE.MeshStandardMaterial({
    color: "#555b5c",
    metalness: 0.78,
    roughness: 0.48,
});

const mattress = new THREE.MeshStandardMaterial({
    color: "#aaa397",
    roughness: 0.96,
});

const dirtyWhite = new THREE.MeshStandardMaterial({
    color: "#c0b9aa",
    roughness: 0.95,
});

function HospitalBed({
    position,
}: {
    position: [number, number, number];
}) {
    return (
        <group position={position} name="HospitalBed">

            {/* METAL FRAME */}
            <mesh position={[0, 0.48, 0]} material={metal}>
                <boxGeometry args={[1.9, 0.12, 2.9]} />
            </mesh>

            {/* MATTRESS */}
            <mesh position={[0, 0.62, 0]} material={mattress}>
                <boxGeometry args={[1.8, 0.2, 2.75]} />
            </mesh>

            {/* PILLOW */}
            <mesh
                position={[0, 0.76, -0.95]}
                material={dirtyWhite}
            >
                <boxGeometry args={[1.1, 0.12, 0.48]} />
            </mesh>

            {/* HEADBOARD */}
            <mesh position={[0, 0.82, -1.45]} material={metal}>
                <boxGeometry args={[1.95, 0.45, 0.08]} />
            </mesh>

            {/* FOOTBOARD */}
            <mesh position={[0, 0.75, 1.45]} material={metal}>
                <boxGeometry args={[1.95, 0.32, 0.08]} />
            </mesh>

            {/* LEGS */}
            {[-0.82, 0.82].map((x) =>
                [-1.25, 1.25].map((z) => (
                    <mesh
                        key={`${x}-${z}`}
                        position={[x, 0.22, z]}
                        material={metal}
                    >
                        <boxGeometry args={[0.09, 0.44, 0.09]} />
                    </mesh>
                )),
            )}
        </group>
    );
}

function OperationTable() {
    return (
        <group position={[-7.2, 0, 7]}>
            <mesh position={[0, 0.95, 0]} material={metal}>
                <boxGeometry args={[2.1, 0.18, 3]} />
            </mesh>

            <mesh position={[0, 1.08, 0]}>
                <boxGeometry args={[1.95, 0.12, 2.85]} />
                <meshStandardMaterial
                    color="#888e8d"
                    roughness={0.55}
                    metalness={0.3}
                />
            </mesh>

            <mesh position={[0, 0.45, 0]} material={metal}>
                <boxGeometry args={[0.16, 0.9, 0.16]} />
            </mesh>

            <mesh position={[0, 0.1, 0]} material={metal}>
                <boxGeometry args={[1.1, 0.12, 1.1]} />
            </mesh>
        </group>
    );
}

function StorageCabinet() {
    return (
        <group position={[8.8, 1, 7]}>
            <mesh>
                <boxGeometry args={[1.2, 2, 2.2]} />
                <meshStandardMaterial
                    color="#53585a"
                    metalness={0.55}
                    roughness={0.7}
                />
            </mesh>

            {[0.4, 1, 1.6].map((y) => (
                <mesh key={y} position={[0.61, y - 1, 0]}>
                    <boxGeometry args={[0.035, 0.045, 0.08]} />
                    <meshStandardMaterial color="#b2a58b" metalness={0.7}/>
                </mesh>
            ))}
        </group>
    );
}

function ReceptionCounter() {
    return (
        <group position={[0, 0.6, 12]}>
            <mesh>
                <boxGeometry args={[5, 1.2, 0.9]} />
                <meshStandardMaterial
                    color="#45413d"
                    roughness={0.82}
                />
            </mesh>

            <mesh position={[0, 0.62, -0.05]}>
                <boxGeometry args={[5.1, 0.08, 1]} />
                <meshStandardMaterial
                    color="#77716a"
                    roughness={0.5}
                />
            </mesh>

            <mesh position={[0, 1.08, -0.18]}>
                <boxGeometry args={[0.8, 0.5, 0.08]} />
                <meshStandardMaterial
                    color="#171c20"
                    metalness={0.3}
                />
            </mesh>
        </group>
    );
}

export default function HospitalFurniture() {
    return (
        <group name="HospitalFurniture">
            <HospitalBed position={[-7.2, 0, -6.5]} />
            <HospitalBed position={[7.2, 0, -6.5]} />

            <OperationTable />

            <StorageCabinet />

            <ReceptionCounter />
        </group>
    );
}
