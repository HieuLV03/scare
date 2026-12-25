
"use client";

import { useMemo } from "react";
import * as THREE from "three";

// ======================================================
// WATER MATERIAL
// ======================================================

function createWaterMaterial() {
    return new THREE.MeshPhysicalMaterial({
        color: "#89999d",
        roughness: 0.24,
        metalness: 0.04,

        clearcoat: 0.65,
        clearcoatRoughness: 0.18,

        transparent: true,
        opacity: 0.32,

        depthWrite: false,
        side: THREE.DoubleSide,
    });
}

// ======================================================
// PUDDLE GEOMETRY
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
            {puddles.map((puddle, index) => (
                <mesh
                    key={index}
                    geometry={geometries[index]}
                    position={[
                        puddle.x,
                        0.035,
                        puddle.z,
                    ]}
                    rotation={[
                        -Math.PI / 2,
                        0,
                        puddle.rotation,
                    ]}
                    material={waterMaterial}
                    receiveShadow
                />
            ))}
        </group>
    );
}
