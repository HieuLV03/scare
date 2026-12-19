
"use client";

import { HOSPITAL_LAYOUT } from "@/shared/maps/hospital-layout";

type HospitalProceduralMapProps = {
    showSpawnMarkers?: boolean;
};

export default function HospitalProceduralMap({
    showSpawnMarkers = false,
}: HospitalProceduralMapProps) {
    return (
        <group name="hospital-procedural-map">
            {/* ÁNH SÁNG TỔNG THỂ */}
            <ambientLight intensity={0.28} color="#9aabc0" />

            <hemisphereLight
                args={["#a8b9d0", "#171923", 0.35]}
            />

            {/* SÀN BỆNH VIỆN */}
            <mesh
                name="hospital-floor"
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, -0.06, 0]}
                receiveShadow
            >
                <planeGeometry
                    args={[
                        HOSPITAL_LAYOUT.width,
                        HOSPITAL_LAYOUT.depth,
                    ]}
                />
                <meshStandardMaterial
                    color="#34383c"
                    roughness={0.92}
                    metalness={0.05}
                />
            </mesh>

            {/* TRẦN BỆNH VIỆN */}
            <mesh
                name="hospital-ceiling"
                rotation={[Math.PI / 2, 0, 0]}
                position={[0, HOSPITAL_LAYOUT.wallHeight, 0]}
            >
                <planeGeometry
                    args={[
                        HOSPITAL_LAYOUT.width,
                        HOSPITAL_LAYOUT.depth,
                    ]}
                />
                <meshStandardMaterial
                    color="#24272d"
                    roughness={0.95}
                    side={2}
                />
            </mesh>

            {/* TƯỜNG TỪ HOSPITAL_LAYOUT */}
            {HOSPITAL_LAYOUT.walls.map((wall) => (
                <mesh
                    key={wall.id}
                    name={`hospital-wall-${wall.id}`}
                    position={[wall.x, wall.y, wall.z]}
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
                    <meshStandardMaterial
                        color="#777b7e"
                        roughness={0.88}
                        metalness={0.02}
                    />
                </mesh>
            ))}

            {/* ĐÈN TRẦN HÀNH LANG */}
            {[-15, -7, 1, 9, 16].map((z, index) => (
                <group key={`light-${index}`}>
                    <mesh position={[0, 2.94, z]}>
                        <boxGeometry args={[1.5, 0.07, 0.35]} />
                        <meshStandardMaterial
                            color="#dce8ed"
                            emissive="#b8d9ed"
                            emissiveIntensity={0.8}
                        />
                    </mesh>

                    <pointLight
                        position={[0, 2.65, z]}
                        color="#b9d9ef"
                        intensity={index === 2 ? 1.2 : 0.75}
                        distance={9}
                        decay={2}
                    />
                </group>
            ))}

            {/* ĐÈN KHU PHÒNG HAI BÊN */}
            {[-12, -4, 4, 12].map((z, index) => (
                <group key={`room-light-${index}`}>
                    <pointLight
                        position={[-10, 2.5, z]}
                        color="#9bb4c8"
                        intensity={0.45}
                        distance={7}
                    />

                    <pointLight
                        position={[10, 2.5, z]}
                        color="#9bb4c8"
                        intensity={0.45}
                        distance={7}
                    />
                </group>
            ))}

            {/* SPAWN MARKERS - CHỈ HIỆN KHI DEBUG */}
            {showSpawnMarkers &&
                HOSPITAL_LAYOUT.spawns.map((spawn) => (
                    <group
                        key={spawn.name}
                        position={[
                            spawn.position.x,
                            spawn.position.y,
                            spawn.position.z,
                        ]}
                    >
                        <mesh position={[0, 0.08, 0]}>
                            <cylinderGeometry
                                args={[0.45, 0.45, 0.12, 24]}
                            />
                            <meshStandardMaterial
                                color="#00ff88"
                                emissive="#00ff66"
                                emissiveIntensity={1.5}
                            />
                        </mesh>

                        <pointLight
                            position={[0, 1, 0]}
                            color="#00ff88"
                            intensity={0.7}
                            distance={3}
                        />
                    </group>
                ))}
        </group>
    );
}
