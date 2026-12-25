import type { RefObject } from "react";
import type {
    Bone,
    Object3D,
    MeshStandardMaterial,
} from "three";

export type Character3DProps = {
    headRef?: RefObject<Bone | null>;
    firstPerson?: boolean;

    moving?: boolean;
    movingBackward?: boolean;
    running?: boolean;
    crouching?: boolean;

    punchTrigger?: number;
    punchHeld?: boolean;

    aiming?: boolean;
    jumpTrigger?: number;
    hitTrigger?: number;

    weaponType?: string;
    hp?: number;
};

export type SegmentProps = {
    root: Object3D;
    start: Bone | null;
    end: Bone | null;
    material: MeshStandardMaterial;
    radius: number;
    depthRatio?: number;
    startInset?: number;
    endInset?: number;
};

export type AccessoryProps = {
    root: Object3D;
    bone: Bone | null;
    material: MeshStandardMaterial;
    scale: [number, number, number];
    offset?: [number, number, number];
};

export type HeldWeaponProps = {
    root: Object3D;
    weaponType: string;
    running: boolean;
    aiming: boolean;
    leftHandGripTargetRef: {
        current: Object3D | null;
    };
};