"use client";

import {
    useRef,
} from "react";

import {
    useFrame,
} from "@react-three/fiber";

import * as THREE from "three";

function FlickerLight({
    position,
    color = "#d5eaff",
    intensity = 2.8,
    distance = 12,
}: {
    position: [number, number, number];
    color?: string;
    intensity?: number;
    distance?: number;
}) {
    const lightRef = useRef<THREE.PointLight>(null);
    const time = useRef(0);

    useFrame((_, delta) => {
        time.current += delta;

        if (!lightRef.current) return;

        const pulse =
            Math.sin(time.current * 2.1) > 0.995
                ? 0.75
                : 1;

        lightRef.current.intensity =
            intensity * pulse;
    });

    return (
        <group position={position}>
            <mesh>
                <boxGeometry args={[1.4, 0.06, 0.3]} />

                <meshBasicMaterial
                    color={color}
                    toneMapped={false}
                />
            </mesh>

            <pointLight
                ref={lightRef}
                color={color}
                intensity={intensity}
                distance={distance}
                decay={1.5}
                castShadow={false}
            />
        </group>
    );
}

export default function HospitalLighting() {
    const corridorLights: [number, number, number][] = [
        [0, 2.85, -20],
        [0, 2.85, -12],
        [0, 2.85, -4],
        [0, 2.85, 4],
        [0, 2.85, 12],
        [0, 2.85, 20],
    ];

    const roomLights: [number, number, number][] = [
        [-10.5, 2.75, -16],
        [10.5, 2.75, -16],
        [-10.5, 2.75, 0],
        [10.5, 2.75, 0],
        [-10.5, 2.75, 16],
        [10.5, 2.75, 16],
    ];

    return (
        <group name="HospitalLighting">

            {/* MAIN CORRIDOR */}
            {corridorLights.map((position, index) => (
                <FlickerLight
                    key={`corridor-${index}`}
                    position={position}
                    intensity={index === 2 ? 2.2 : 2.8}
                    distance={13}
                />
            ))}

            {/* SIDE ROOMS */}
            {roomLights.map((position, index) => (
                <FlickerLight
                    key={`room-${index}`}
                    position={position}
                    intensity={1.4}
                    distance={9}
                />
            ))}

            {/* EMERGENCY RED LIGHT */}
            <pointLight
                position={[0, 2.6, -22]}
                color="#ff2020"
                intensity={2}
                distance={9}
                decay={1.5}
            />

            <mesh position={[0, 2.95, -22]}>
                <boxGeometry args={[0.7, 0.08, 0.25]} />

                <meshBasicMaterial
                    color="#ff2424"
                    toneMapped={false}
                />
            </mesh>

        </group>
    );
}