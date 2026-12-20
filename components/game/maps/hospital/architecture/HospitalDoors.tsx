
"use client";

import {
    useRef,
    useMemo,
} from "react";

import {
    useFrame,
} from "@react-three/fiber";

import * as THREE from "three";

import {
    HOSPITAL_DOORS,
    type HospitalDoor,
} from "@/shared/maps/hospital-layout";

// ============================================================
// TYPES
// ============================================================

interface HospitalDoorsProps {
    room: any;
}

interface DoorProps {
    config: HospitalDoor;
    room: any;
}

// ============================================================
// MATERIALS
// ============================================================

const frameMaterial = new THREE.MeshStandardMaterial({
    color: "#55595b",
    metalness: 0.65,
    roughness: 0.55,
});

const doorMaterial = new THREE.MeshStandardMaterial({
    color: "#68635c",
    roughness: 0.88,
});

const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: "#687b80",
    roughness: 0.32,
    metalness: 0.1,
    transmission: 0,
});

// ============================================================
// SINGLE DOOR
// ============================================================

function HospitalDoor({
    config,
    room,
}: DoorProps) {
    const {
        id,
        x,
        y,
        z,
        width,
        height,
        rotation,
    } = config;

    const doorLeafRef = useRef<THREE.Group>(null);

    const targetAngleRef = useRef(0);
const lastOpenRef = useRef<boolean | null>(null);
    const pivotOffset = -width / 2 + 0.05;

    // Tránh tạo material lại khi component render.
    const openAngle = useMemo(() => {
        return -1.15;
    }, []);

    useFrame((_, delta) => {
        const leaf = doorLeafRef.current;

        if (!leaf) return;
const doorState = room?.state?.doors?.get(id);

const isOpen = doorState?.open === true;

if (lastOpenRef.current !== isOpen) {
    lastOpenRef.current = isOpen;

    console.log("[DOOR ANIMATION DEBUG]", {
        id,
        hasRoom: Boolean(room),
        roomId: room?.roomId,
        hasDoors: Boolean(room?.state?.doors),
        hasDoorState: Boolean(doorState),
        schemaOpen: doorState?.open,
        isOpen,
        targetAngle: isOpen ? openAngle : 0,
    });
}
        targetAngleRef.current = isOpen
            ? openAngle
            : 0;

        // Animation mượt, không phụ thuộc FPS.
        const alpha = 1 - Math.exp(-8 * delta);

        leaf.rotation.y = THREE.MathUtils.lerp(
            leaf.rotation.y,
            targetAngleRef.current,
            alpha,
        );

        if (isOpen && Math.abs(leaf.rotation.y) > 0.05) {
    // Đang xoay cửa theo trạng thái mở.
}
    });

    return (
        <group
            position={[x, y, z]}
            rotation={[0, rotation, 0]}
            name={`HospitalDoor-${id}`}
            userData={{
                doorId: id,
            }}
        >
            {/* FRAME LEFT */}
            <mesh
                position={[-width / 2, height / 2, 0]}
                material={frameMaterial}
                userData={{ doorId: id }}
            >
                <boxGeometry args={[0.09, height, 0.16]} />
            </mesh>

            {/* FRAME RIGHT */}
            <mesh
                position={[width / 2, height / 2, 0]}
                material={frameMaterial}
                userData={{ doorId: id }}
            >
                <boxGeometry args={[0.09, height, 0.16]} />
            </mesh>

            {/* FRAME TOP */}
            <mesh
                position={[0, height, 0]}
                material={frameMaterial}
                userData={{ doorId: id }}
            >
                <boxGeometry
                    args={[width + 0.18, 0.1, 0.16]}
                />
            </mesh>

            {/* DOOR LEAF PIVOT */}
            <group
                ref={doorLeafRef}
                position={[pivotOffset, 0, 0]}
                userData={{
                    doorId: id,
                }}
            >
                {/* DOOR PANEL */}
                <mesh
                    position={[width / 2, height / 2, 0]}
                    material={doorMaterial}
                    castShadow
                    userData={{ doorId: id }}
                >
                    <boxGeometry
                        args={[width, height, 0.09]}
                    />
                </mesh>

                {/* GLASS WINDOW */}
                <mesh
                    position={[width / 2, 1.65, 0.052]}
                    material={glassMaterial}
                    userData={{ doorId: id }}
                >
                    <boxGeometry
                        args={[0.36, 0.48, 0.012]}
                    />
                </mesh>

                {/* HANDLE */}
                <mesh
                    position={[width - 0.17, 1.05, 0.08]}
                    rotation={[Math.PI / 2, 0, 0]}
                    material={frameMaterial}
                    userData={{ doorId: id }}
                >
                    <cylinderGeometry
                        args={[0.025, 0.025, 0.2, 8]}
                    />
                </mesh>
            </group>
        </group>
    );
}

// ============================================================
// HOSPITAL DOORS
// ============================================================

export default function HospitalDoors({
    room,
}: HospitalDoorsProps) {
    return (
        <group name="HospitalDoors">
            {HOSPITAL_DOORS.map((door) => (
                <HospitalDoor
                    key={door.id}
                    config={door}
                    room={room}
                />
            ))}
        </group>
    );
}
