
"use client";

import { useMemo } from "react";
import * as THREE from "three";

import { HOSPITAL_LAYOUT } from "@/shared/maps/hospital-layout";

// ======================================================
// WET FLOOR MATERIAL
// ======================================================

function createWetFloorMaterial() {
    return new THREE.MeshPhysicalMaterial({
        color: "#747b7c",

        roughness: 0.16,
        metalness: 0.08,

        clearcoat: 1,
        clearcoatRoughness: 0.08,

        envMapIntensity: 1.2,

        transparent: false,
    });
}

// ======================================================
// WATER PUDDLE MATERIAL
// ======================================================

function createWaterMaterial() {
    return new THREE.MeshPhysicalMaterial({
        color: "#a5b1b5",

        roughness: 0.08,
        metalness: 0.12,

        clearcoat: 1,
        clearcoatRoughness: 0.04,

        transparent: true,
        opacity: 0.42,

        depthWrite: false,
    });
}

// ======================================================
// PROCEDURAL WATER PUDDLES
// ======================================================

function createPuddleGeometry(
    width: number,
    depth: number,
) {
    const geometry = new THREE.CircleGeometry(1, 48);

    geometry.scale(width / 2, depth / 2, 1);

    return geometry;
}

// ======================================================
// WET FLOOR
// ======================================================

export default function WetFloor() {
    const wetMaterial = useMemo(
        () => createWetFloorMaterial(),
        [],
    );

    const waterMaterial = useMemo(
        () => createWaterMaterial(),
        [],
    );

    const puddles = useMemo(
        () => [
            {
                x: -1.2,
                z: -9,
                width: 2.8,
                depth: 1.1,
                rotation: 0.2,
            },
            {
                x: 0.8,
                z: -2,
                width: 3.2,
                depth: 0.9,
                rotation: -0.3,
            },
            {
                x: -0.7,
                z: 5,
                width: 2.2,
                depth: 1.3,
                rotation: 0.4,
            },
            {
                x: 1.1,
                z: 10,
                width: 2.8,
                depth: 1,
                rotation: -0.2,
            },
            {
                x: -7,
                z: -7,
                width: 1.8,
                depth: 1.2,
                rotation: 0.5,
            },
            {
                x: 7,
                z: -7,
                width: 2,
                depth: 1.1,
                rotation: -0.4,
            },
        ],
        [],
    );

    const geometries = useMemo(
        () =>
            puddles.map((puddle) =>
                createPuddleGeometry(
                    puddle.width,
                    puddle.depth,
                ),
            ),
        [puddles],
    );

    return (
        <group name="HospitalWetFloor">

            {/* WET SURFACE */}
            <mesh
                name="WetFloorSurface"
                position={[0, 0.012, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                material={wetMaterial}
            >
                <planeGeometry
                    args={[
                        HOSPITAL_LAYOUT.width - 0.5,
                        HOSPITAL_LAYOUT.depth - 0.5,
                    ]}
                />
            </mesh>

            {/* WATER PUDDLES */}
            <group name="WaterPuddles">
                {puddles.map((puddle, index) => (
                    <mesh
                        key={index}
                        geometry={geometries[index]}
                        position={[
                            puddle.x,
                            0.023,
                            puddle.z,
                        ]}
                        rotation={[
                            -Math.PI / 2,
                            0,
                            puddle.rotation,
                        ]}
                        material={waterMaterial}
                    />
                ))}
            </group>

        </group>
    );
}
