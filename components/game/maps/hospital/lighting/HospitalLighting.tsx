
"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

function FlickerLight({
    position,
    color = "#d5eaff",
    intensity = 3.5,
}: {
    position: [number, number, number];
    color?: string;
    intensity?: number;
}) {
    const lightRef = useRef<THREE.PointLight>(null);
    const time = useRef(0);

    useFrame((_, delta) => {
        time.current += delta;

        if (!lightRef.current) return;

        // Nhấp nháy nhẹ, không làm tối cả hành lang.
        const pulse =
            Math.sin(time.current * 2.1) > 0.995
                ? 0.75
                : 1;

        lightRef.current.intensity = intensity * pulse;
    });

    return (
        <group position={position}>
            {/* Bóng đèn */}
            <mesh>
                <boxGeometry args={[1.4, 0.06, 0.3]} />
                <meshBasicMaterial
                    color={color}
                    toneMapped={false}
                />
            </mesh>

            {/* Ánh sáng thực */}
            <pointLight
                ref={lightRef}
                color={color}
                intensity={intensity}
                distance={13}
                decay={1.5}
            />
        </group>
    );
}

export default function HospitalLighting() {
    const lights: [number, number, number][] = [
        [0, 2.9, -10],
        [0, 2.9, -3],
        [0, 2.9, 4],
        [0, 2.9, 11],
    ];

    return (
        <group name="HospitalLighting">
            {lights.map((position, index) => (
                <FlickerLight
                    key={index}
                    position={position}
                    intensity={index === 1 ? 2.8 : 3.5}
                />
            ))}

            {/* Đèn đỏ khẩn cấp */}
            <pointLight
                position={[0, 2.6, -12.2]}
                color="#ff2020"
                intensity={2}
                distance={8}
                decay={1.5}
            />

            <mesh position={[0, 2.95, -12.2]}>
                <boxGeometry args={[0.7, 0.08, 0.25]} />
                <meshBasicMaterial
                    color="#ff2424"
                    toneMapped={false}
                />
            </mesh>
        </group>
    );
}
