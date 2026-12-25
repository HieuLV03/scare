"use client";

import { useEffect, useMemo } from "react";

import { createPortal } from "@react-three/fiber";

import type { Object3D } from "three";

import WeaponModel from "../../../weapons/WeaponModel";

import {
    HELD_WEAPON_POSES,
} from "../character.constants";

import { findBone } from "../character.helpers";

import type {
    HeldWeaponProps,
} from "../character.types";

export default function HeldWeapon({
    root,
    weaponType,
    running,
    aiming,
    leftHandGripTargetRef,
}: HeldWeaponProps) {
    const normalizedWeaponType = String(weaponType ?? "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

    const isRifle =
        normalizedWeaponType === "rifle" ||
        normalizedWeaponType === "assault_rifle" ||
        normalizedWeaponType === "ak47" ||
        normalizedWeaponType === "ak_47";

    const rightHand = useMemo(
        () => findBone(root, [
            "mixamorigRightHand",
            "mixamorig:RightHand",
            "RightHand",
        ]),
        [root],
    );

    const pose = aiming
        ? HELD_WEAPON_POSES.aim
        : running
            ? HELD_WEAPON_POSES.run
            : HELD_WEAPON_POSES.idle;

    useEffect(() => {
        if (!isRifle) return;

        console.log("[HELD WEAPON]", {
            rightHand: rightHand?.name ?? "NOT FOUND",
            pose: aiming ? "aim" : running ? "run" : "idle",
            position: pose.position,
            rotationDeg: pose.rotationDeg,
            scale: HELD_WEAPON_POSES.modelScale,
        });
    }, [isRifle, rightHand, aiming, running, pose]);

    if (!isRifle || !rightHand) return null;

    const [rx, ry, rz] = pose.rotationDeg;

    return createPortal(
        <group
            name="HeldRifleMount"
            position={pose.position}
            rotation={[
                (rx * Math.PI) / 180,
                (ry * Math.PI) / 180,
                (rz * Math.PI) / 180,
            ]}
            scale={HELD_WEAPON_POSES.mountScale}
        >
            <WeaponModel
                weaponType="rifle"
                modelPath="/models/gun/rifle/ak47.glb"
                scale={HELD_WEAPON_POSES.modelScale}
                leftHandGripTargetRef={leftHandGripTargetRef}
            />
        </group>,
        rightHand,
    );
}