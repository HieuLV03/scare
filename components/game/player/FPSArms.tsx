
"use client";

import { useMemo } from "react";
import { createPortal,useThree  } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";

import * as THREE from "three";
import type { Group, SkinnedMesh } from "three";

// ============================================================
// CONFIG
// ============================================================

const MODEL_PATH = "/models/character/character.glb";

// Vị trí model trong không gian local của camera.
// Sẽ tinh chỉnh sau khi xem kết quả trong game.
const ARMS_POSITION: [number, number, number] = [
    0,
    -1.25,
    -0.35,
];

const ARMS_ROTATION: [number, number, number] = [
    0,
    Math.PI,
    0,
];

// ============================================================
// MIXAMO ARM BONES
// ============================================================

function isArmBone(name: string) {
    return /mixamorig:?(Left|Right)(Arm|ForeArm|Hand)/i.test(name);
}
// ============================================================
// FILTER ARM GEOMETRY
// Giữ lại các triangle có ảnh hưởng từ xương hai tay.
// ============================================================

function createArmGeometry(mesh: SkinnedMesh) {
    const source = mesh.geometry;
    const skinIndex = source.getAttribute("skinIndex");
    const skinWeight = source.getAttribute("skinWeight");

    if (!skinIndex || !skinWeight) {
        return null;
    }

    const armBoneIndices = new Set<number>();

    mesh.skeleton.bones.forEach((bone, index) => {
        if (isArmBone(bone.name)) {
            armBoneIndices.add(index);
        }
    });

    const indexAttribute = source.index;

    const vertexCount = source.getAttribute("position").count;

    const indices = indexAttribute
        ? Array.from(indexAttribute.array as ArrayLike<number>)
        : Array.from({ length: vertexCount }, (_, i) => i);

    const getArmWeight = (vertexIndex: number) => {
        let total = 0;

        for (let i = 0; i < 4; i++) {
            const boneIndex = skinIndex.getComponent(
                vertexIndex,
                i,
            );

            const weight = skinWeight.getComponent(
                vertexIndex,
                i,
            );

            if (armBoneIndices.has(boneIndex)) {
                total += weight;
            }
        }

        return total;
    };

    const filteredIndices: number[] = [];

    for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i];
        const b = indices[i + 1];
        const c = indices[i + 2];

        if (c === undefined) continue;

        const weightA = getArmWeight(a);
        const weightB = getArmWeight(b);
        const weightC = getArmWeight(c);

        const average = (
            weightA +
            weightB +
            weightC
        ) / 3;

        // Giữ vùng tay, loại phần lớn thân người.
        if (
            weightA >= 0.08 &&
            weightB >= 0.08 &&
            weightC >= 0.08 &&
            average >= 0.28
        ) {
            filteredIndices.push(a, b, c);
        }
    }

    if (filteredIndices.length === 0) {
        return null;
    }

    const geometry = source.clone();

    geometry.setIndex(filteredIndices);
    geometry.clearGroups();
    geometry.addGroup(
        0,
        filteredIndices.length,
        0,
    );

    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();

    return geometry;
}

// ============================================================
// FPS ARMS
// ============================================================

export default function FPSArms() {
const {
    scene: originalScene,
    animations,
} = useGLTF(MODEL_PATH);
    const { camera } = useThree();

    const arms = useMemo(() => {
        const root = SkeletonUtils.clone(
            originalScene,
        ) as Group;
console.log("[FPS ARMS] MODEL MESHES:");

root.traverse((object) => {
    if (object instanceof THREE.SkinnedMesh) {
        console.log("[FPS ARMS] MESH:", object.name);

        console.log(
            "[FPS ARMS] BONES:",
            object.skeleton.bones.map((bone) => bone.name),
        );
    }
});
        root.traverse((object) => {
            if (!(object instanceof THREE.SkinnedMesh)) {
                return;
            }

            const mesh = object as SkinnedMesh;
const shouldKeep =
    mesh.name === "Ch16_Body1" ||
    mesh.name === "Ch16_Shirt";

console.log("[FPS ARMS] MESH CHECK:", {
    name: mesh.name,
    shouldKeep,
});

            if (!shouldKeep) {
                mesh.visible = false;
                return;
            }

const filtered = createArmGeometry(mesh);

console.log("[FPS ARMS] FILTER RESULT:", {
    mesh: mesh.name,
    filtered: !!filtered,
    originalTriangles: mesh.geometry.index
        ? mesh.geometry.index.count / 3
        : mesh.geometry.getAttribute("position").count / 3,
    filteredTriangles: filtered
        ? filtered.index?.count
            ? filtered.index.count / 3
            : 0
        : 0,
});
            if (!filtered) {
                mesh.visible = false;
                return;
            }

            mesh.geometry = filtered;
            mesh.visible = true;
            mesh.frustumCulled = false;
        });
const leftArm = root.getObjectByName(
    "mixamorig:LeftArm",
) as THREE.Bone | undefined;

const rightArm = root.getObjectByName(
    "mixamorig:RightArm",
) as THREE.Bone | undefined;

if (leftArm) {
    leftArm.rotation.y -= 1.1;
}

if (rightArm) {
    rightArm.rotation.y += 1.1;
}

        return root;
    }, [originalScene]);

    return createPortal(
        <group
            position={ARMS_POSITION}
            rotation={ARMS_ROTATION}
        >
            <primitive object={arms} />
        </group>,
        camera,
    );
}

useGLTF.preload(MODEL_PATH);
