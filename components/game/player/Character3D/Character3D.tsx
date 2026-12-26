
"use client";

import {
    useEffect,
    useMemo,
    useRef,
} from "react";

import {
    useFrame,
} from "@react-three/fiber";

import {
    useAnimations,
    useGLTF,
} from "@react-three/drei";

import { SkeletonUtils } from "three-stdlib";
import * as THREE from "three";

import {
    Box3,
    LoopOnce,
    LoopRepeat,
    Mesh,
    Vector3,
} from "three";

import type {
    AnimationAction,
    Bone,
    Object3D,
} from "three";

import { useLeftHandRifleIK } from "../LeftHandRifleIK";

import CharacterClothing from "./clothing/CharacterClothing";
import HeldWeapon from "./weapon/HeldWeapon";

import {
    MODEL_PATH,
    MODEL_SCALE,
} from "./character.constants";

import {
    findBone,
} from "./character.helpers";

import type {
    Character3DProps,
} from "./character.types";

// ============================================================
// CHARACTER
// ============================================================

export default function Character3D({
    headRef,
    firstPerson = false,

    moving = false,
    movingBackward = false,
    running = false,
    crouching = false,

    aiming = false,

    punchTrigger = 0,
    punchHeld = false,

    jumpTrigger = 0,
    weaponType = "",
    hitTrigger = 0,
    hp = 100,
}: Character3DProps) {
    const { scene, animations } = useGLTF(MODEL_PATH);

    // ========================================================
    // CLONE MODEL
    // ========================================================

    const clonedScene = useMemo(
        () => SkeletonUtils.clone(scene),
        [scene],
    );
const modelRootRef = useRef<THREE.Group | null>(null);
const groundOffsetRef = useRef(0);
const groundInitializedRef = useRef(false);
    // ========================================================
    // FIND HEAD / NECK
    // ========================================================

    const headBone = useMemo(
        () =>
            findBone(clonedScene, [
                "mixamorigHead",
                "mixamorig:Head",
                "Head",
            ]),
        [clonedScene],
    );

    const neckBone = useMemo(
        () =>
            findBone(clonedScene, [
                "mixamorigNeck",
                "mixamorig:Neck",
                "Neck",
            ]),
        [clonedScene],
    );

    // ========================================================
    // FIRST PERSON: HIDE HEAD AND NECK
    // ========================================================

    const originalUpperBodyScalesRef = useRef<{
        neck: Vector3 | null;
        head: Vector3 | null;
    }>({
        neck: null,
        head: null,
    });

    useEffect(() => {
        originalUpperBodyScalesRef.current = {
            neck: neckBone?.scale.clone() ?? null,
            head: headBone?.scale.clone() ?? null,
        };

        console.log("[FPS UPPER BODY]", {
            neck: neckBone?.name ?? "NOT FOUND",
            head: headBone?.name ?? "NOT FOUND",
        });

        return () => {
            if (
                neckBone &&
                originalUpperBodyScalesRef.current.neck
            ) {
                neckBone.scale.copy(
                    originalUpperBodyScalesRef.current.neck,
                );
            }

            if (
                headBone &&
                originalUpperBodyScalesRef.current.head
            ) {
                headBone.scale.copy(
                    originalUpperBodyScalesRef.current.head,
                );
            }
        };
    }, [neckBone, headBone]);

    // Ép scale sau khi animation cập nhật.
    useFrame(() => {
        const neckScale =
            originalUpperBodyScalesRef.current.neck;

        const headScale =
            originalUpperBodyScalesRef.current.head;

        if (firstPerson) {
            if (neckBone) {
                neckBone.scale.set(
                    0.001,
                    0.001,
                    0.001,
                );
            }

            if (headBone) {
                headBone.scale.set(
                    0.001,
                    0.001,
                    0.001,
                );
            }
        } else {
            if (neckBone && neckScale) {
                neckBone.scale.copy(neckScale);
            }

            if (headBone && headScale) {
                headBone.scale.copy(headScale);
            }
        }
    });

    // ========================================================
    // MODEL DEBUG
    // ========================================================

    useEffect(() => {
        clonedScene.traverse((object) => {
            if ((object as Mesh).isMesh) {
                const mesh = object as Mesh;

                console.log("[FPS MESH CHECK]", {
                    name: mesh.name,
                    parent: mesh.parent?.name,
                    type: mesh.type,
                    skinned:
                        (mesh as any).isSkinnedMesh ?? false,
                });
            }
        });
    }, [clonedScene]);

    useEffect(() => {
        clonedScene.traverse((object) => {
            if ((object as Bone).isBone) {
                console.log(
                    "[FPS BONE CHECK]",
                    object.name,
                );
            }
        });
    }, [clonedScene]);

    // ========================================================
    // HEAD REF
    // ========================================================

    useEffect(() => {
        if (!headRef) return;

        headRef.current = headBone;

        console.log(
            "[FIRST PERSON] Head bone:",
            headBone?.name ?? "NOT FOUND",
        );

        return () => {
            if (headRef.current === headBone) {
                headRef.current = null;
            }
        };
    }, [headBone, headRef]);

    // ========================================================
    // LEFT HAND IK REFERENCES
    // ========================================================

    const leftHandGripTargetRef =
        useRef<Object3D | null>(null);

    const leftHandTargetRef =
        useRef<Object3D | null>(null);

    // Lấy marker LeftHandTarget từ GLB nhân vật.
    useEffect(() => {
        const marker =
            clonedScene.getObjectByName("LeftHandTarget");

        leftHandTargetRef.current = marker ?? null;

        if (!marker) {
            console.error(
                '[Character3D] Không tìm thấy marker "LeftHandTarget" trong model nhân vật.',
            );
        }

        return () => {
            leftHandTargetRef.current = null;
        };
    }, [clonedScene]);

    // ========================================================
    // LEFT ARM BONES
    // ========================================================

    const leftArmBones = useMemo(
        () => ({
            shoulder: findBone(clonedScene, [
                "mixamorigLeftArm",
                "mixamorig:LeftArm",
                "LeftArm",
            ]),

            forearm: findBone(clonedScene, [
                "mixamorigLeftForeArm",
                "mixamorig:LeftForeArm",
                "LeftForeArm",
                "LeftForearm",
            ]),

            hand: findBone(clonedScene, [
                "mixamorigLeftHand",
                "mixamorig:LeftHand",
                "LeftHand",
            ]),
        }),
        [clonedScene],
    );

    // ========================================================
    // LEFT HAND IK DEBUG
    // ========================================================

    useEffect(() => {
        const marker =
            clonedScene.getObjectByName("LeftHandTarget");

        const hand = leftArmBones.hand;

        let parent = marker?.parent;
        let markerUnderHand = false;

        while (parent) {
            if (parent === hand) {
                markerUnderHand = true;
                break;
            }

            parent = parent.parent;
        }

        console.log("[LEFT HAND IK CHECK]", {
            markerFound: Boolean(marker),
            markerName: marker?.name,
            markerParent: marker?.parent?.name,
            leftHandBone: hand?.name,
            markerUnderHand,
        });

        if (!marker) {
            console.error(
                '[Character3D] Không tìm thấy marker "LeftHandTarget".',
            );
        } else if (!markerUnderHand) {
            console.error(
                '[Character3D] LeftHandTarget phải nằm trong hierarchy của xương LeftHand.',
            );
        }

        console.table({
            leftShoulder:
                leftArmBones.shoulder?.name ?? "NOT FOUND",

            leftForearm:
                leftArmBones.forearm?.name ?? "NOT FOUND",

            leftHand:
                hand?.name ?? "NOT FOUND",
        });

        return () => {
            leftHandTargetRef.current = null;
        };
    }, [clonedScene, leftArmBones]);

    useEffect(() => {
        const marker =
            clonedScene.getObjectByName("LeftHandTarget");

        const hand = leftArmBones.hand;

        let parent = marker?.parent;
        let belongsToLeftHand = false;

        while (parent) {
            if (parent === hand) {
                belongsToLeftHand = true;
                break;
            }

            parent = parent.parent;
        }

        console.log("[LEFT HAND IK CHECK]", {
            markerFound: Boolean(marker),
            markerName: marker?.name,
            markerParent: marker?.parent?.name,
            leftHandBone: hand?.name,
            markerUnderLeftHandBone: belongsToLeftHand,
        });
    }, [clonedScene, leftArmBones.hand]);

    useEffect(() => {
        const marker =
            clonedScene.getObjectByName("LeftHandTarget");

        const hand = leftArmBones.hand;

        let parent = marker?.parent;
        let belongsToLeftHand = false;

        while (parent) {
            if (parent === hand) {
                belongsToLeftHand = true;
                break;
            }

            parent = parent.parent;
        }

        console.log("[LEFT HAND IK CHECK]", {
            markerFound: Boolean(marker),
            markerParent: marker?.parent?.name,
            leftHandBone: hand?.name,
            markerUnderLeftHandBone: belongsToLeftHand,
        });
    }, [clonedScene, leftArmBones.hand]);

    useEffect(() => {
        console.table({
            leftShoulder:
                leftArmBones.shoulder?.name ?? "NOT FOUND",

            leftForearm:
                leftArmBones.forearm?.name ?? "NOT FOUND",

            leftHand:
                leftArmBones.hand?.name ?? "NOT FOUND",
        });
    }, [leftArmBones]);

    // ========================================================
    // ANIMATION REFERENCES
    // ========================================================

    const activeActionRef =
        useRef<AnimationAction | null>(null);

    const locomotionActionRef =
        useRef<AnimationAction | null>(null);

    const punchingRef = useRef(false);
    const punchComboRef = useRef(false);
    const jumpingRef = useRef(false);
    const hitReactRef = useRef(false);

    const punchHeldRef = useRef(punchHeld);

    useEffect(() => {
        punchHeldRef.current = punchHeld;
    }, [punchHeld]);

    const hitActionRef =
        useRef<AnimationAction | null>(null);

    const hitTimeoutRef =
        useRef<ReturnType<typeof setTimeout> | null>(null);

    const lastPunchTriggerRef = useRef(punchTrigger);
    const lastJumpTriggerRef = useRef(jumpTrigger);

    // Theo dõi HP để nhận biết một lần mất máu thực sự.
    const lastHpRef = useRef(hp);

    const HIT_REACTION_MS = 450;

    const { actions, mixer } = useAnimations(
        animations,
        clonedScene,
    );

    // ========================================================
    // LEFT HAND RIFLE IK
    // ========================================================

    useLeftHandRifleIK({
        root: clonedScene,
        bones: leftArmBones,
        weaponType,
        moving,
        aiming,
        leftHandTargetRef,
        leftHandGripTargetRef,
    });

    // ========================================================
    // RIFLE ARM BONES
    // ========================================================

    const rifleArmBones = useMemo(
        () => ({
            rightArm: findBone(clonedScene, [
                "mixamorigRightArm",
                "mixamorig:RightArm",
                "RightArm",
            ]),

            rightForeArm: findBone(clonedScene, [
                "mixamorigRightForeArm",
                "mixamorig:RightForeArm",
                "RightForeArm",
                "RightForearm",
            ]),

            leftArm: findBone(clonedScene, [
                "mixamorigLeftArm",
                "mixamorig:LeftArm",
                "LeftArm",
            ]),

            leftForeArm: findBone(clonedScene, [
                "mixamorigLeftForeArm",
                "mixamorig:LeftForeArm",
                "LeftForeArm",
                "LeftForearm",
            ]),
        }),
        [clonedScene],
    );

    // ========================================================
    // MODEL DIMENSIONS DEBUG
    // ========================================================

    useEffect(() => {
        clonedScene.updateMatrixWorld(true);

        const box = new Box3().setFromObject(clonedScene);
        const size = new Vector3();

        box.getSize(size);

        const rightHand = findBone(clonedScene, [
            "RightHand",
            "mixamorig:RightHand",
            "mixamorigRightHand",
        ]);

        console.log("[Character3D] MODEL DIMENSIONS:", {
            width: size.x,
            height: size.y,
            depth: size.z,

            minY: box.min.y,
            maxY: box.max.y,

            modelScale: MODEL_SCALE,
            actualHeight: size.y * MODEL_SCALE,
        });

        console.log(
            "[Character3D] Right hand:",
            rightHand?.name ?? "NOT FOUND",
        );

        console.log(
            "[Character3D] Animation clips:",
            animations.map((clip) => ({
                name: clip.name,
                duration: clip.duration,
                tracks: clip.tracks.length,
            })),
        );
    }, [clonedScene, animations]);

    // ========================================================
    // FIND ANIMATION ACTION
    // ========================================================

    const findAction = (
        pattern: RegExp,
    ): AnimationAction | null => {
        for (const [name, action] of Object.entries(actions)) {
            if (action && pattern.test(name)) {
                return action;
            }
        }

        // Dự phòng nếu key trong actions không trùng tên clip.
        const clip = animations.find(
            (item) => pattern.test(item.name),
        );

        if (!clip) return null;

        return mixer.clipAction(clip, clonedScene);
    };

    // ========================================================
    // CHOOSE LOCOMOTION
    // ========================================================

    const getLocomotionAction = (): AnimationAction | null => {
        const normalizedWeaponType = String(weaponType ?? "")
            .trim()
            .toLowerCase()
            .replace(/[\s-]+/g, "_");

        const hasRifle =
            normalizedWeaponType.includes("rifle") ||
            normalizedWeaponType === "ak47" ||
            normalizedWeaponType === "ak_47";

        // Animation ngắm súng.
        const aimIdleAction =
            findAction(/^male_aim_idle$/i);

        const aimWalkAction =
            findAction(/^male_aim_walk$/i);

        // Animation cầm súng.
        const rifleIdleAction =
            findAction(/^male_rifle_idle$/i);

        const rifleWalkingAction =
            findAction(/^male_rifle_walking$/i);

        const rifleWalkBackAction =
            findAction(/^male_rifle_walk_back$/i);

        // Animation mặc định.
        const idleAction =
            findAction(/^male_idle$/i) ??
            findAction(/^idle$/i) ??
            findAction(/idle/i);

        const walkingAction =
            findAction(/^male_walking$/i) ??
            findAction(/walking|walk/i);

        const runAction =
            findAction(/^male_run$/i) ??
            findAction(/running|run/i);

        const crouchIdleAction =
            findAction(/^male_crouch_idle$/i) ??
            findAction(/crouch.*idle|idle.*crouch/i);

        const crouchWalkingAction =
            findAction(/^male_crouch_walking$/i) ??
            findAction(/crouch.*walk|walk.*crouch/i);

        // 1. Đang ngắm súng.
        if (hasRifle && aiming) {
            if (moving) {
                return (
                    aimWalkAction ??
                    rifleWalkingAction ??
                    walkingAction ??
                    idleAction
                );
            }

            return (
                aimIdleAction ??
                rifleIdleAction ??
                idleAction ??
                walkingAction
            );
        }

        // 2. Cúi người.
        if (crouching) {
            return moving
                ? crouchWalkingAction ??
                    walkingAction ??
                    idleAction
                : crouchIdleAction ??
                    idleAction;
        }

        // 3. Cầm súng và đi lùi.
        if (hasRifle && moving && movingBackward) {
            return (
                rifleWalkBackAction ??
                rifleWalkingAction ??
                walkingAction ??
                idleAction
            );
        }

        // 4. Chạy.
        if (moving && running) {
            if (hasRifle) {
                return (
                    rifleWalkingAction ??
                    runAction ??
                    walkingAction ??
                    idleAction
                );
            }

            return runAction ?? walkingAction ?? idleAction;
        }

        // 5. Cầm súng nhưng không ngắm.
        if (hasRifle) {
            return moving
                ? rifleWalkingAction ??
                    walkingAction ??
                    idleAction
                : rifleIdleAction ??
                    idleAction ??
                    walkingAction;
        }

        // 6. Không cầm súng.
        return moving
            ? walkingAction ?? runAction ?? idleAction
            : idleAction ?? walkingAction ?? runAction;
    };

    // ========================================================
    // HIT ANIMATION
    // ========================================================

    useEffect(() => {
        const previousHp = lastHpRef.current;

        // Cập nhật HP đã ghi nhận trước khi xử lý.
        lastHpRef.current = hp;

        // Chỉ phản ứng khi HP thực sự giảm.
        if (hp >= previousHp) {
            return;
        }

        // Đang phản ứng với một đòn đánh thì bỏ qua.
        if (hitReactRef.current) {
            console.log(
                "[HIT] Bỏ qua sát thương trong thời gian khóa:",
                {
                    previousHp,
                    currentHp: hp,
                },
            );

            return;
        }

        const hitAction =
            actions["male_hit"] ??
            findAction(/^male_hit$/i);

        if (!hitAction) {
            console.error(
                "[HIT] Không tìm thấy animation male_hit",
            );

            return;
        }

        // Khóa trước khi phát animation để tránh kích hoạt trùng.
        hitReactRef.current = true;
        hitActionRef.current = hitAction;

        punchingRef.current = false;
        jumpingRef.current = false;

        for (const action of Object.values(actions)) {
            if (!action || action === hitAction) continue;

            action.stopFading();
            action.fadeOut(0.05);
        }

        hitAction.stopFading();
        hitAction.stop();
        hitAction.reset();

        hitAction.enabled = true;
        hitAction.setLoop(LoopOnce, 1);
        hitAction.clampWhenFinished = true;
        hitAction.setEffectiveWeight(1);
        hitAction.setEffectiveTimeScale(1);
        hitAction.fadeIn(0.05);
        hitAction.play();

        activeActionRef.current = hitAction;

        console.log("[HIT] Phát male_hit một lần:", {
            previousHp,
            currentHp: hp,
            duration: hitAction.getClip().duration,
        });

        if (hitTimeoutRef.current !== null) {
            clearTimeout(hitTimeoutRef.current);
        }

        hitTimeoutRef.current = setTimeout(() => {
            hitTimeoutRef.current = null;

            hitReactRef.current = false;
            hitActionRef.current = null;

            hitAction.stopFading();
            hitAction.fadeOut(0.1);

            const nextAction = getLocomotionAction();

            if (!nextAction) {
                console.warn(
                    "[HIT] Không tìm thấy animation để trở về.",
                );

                return;
            }

            for (const action of Object.values(actions)) {
                if (!action || action === nextAction) continue;

                action.stopFading();
                action.fadeOut(0.1);
            }

            nextAction.stopFading();
            nextAction.enabled = true;
            nextAction.reset();
            nextAction.setLoop(LoopRepeat, Infinity);
            nextAction.clampWhenFinished = false;
            nextAction.setEffectiveWeight(1);
            nextAction.setEffectiveTimeScale(1);
            nextAction.fadeIn(0.12).play();

            activeActionRef.current = nextAction;

            console.log("[HIT] Kết thúc phản ứng, trở về:", {
                clip: nextAction.getClip().name,
            });
        }, HIT_REACTION_MS);
    }, [hp, actions, animations, mixer]);

    // ========================================================
    // CLEANUP HIT TIMER
    // ========================================================

    useEffect(() => {
        return () => {
            if (hitTimeoutRef.current !== null) {
                clearTimeout(hitTimeoutRef.current);
                hitTimeoutRef.current = null;
            }
        };
    }, []);

    // ========================================================
    // HIT ANIMATION DEBUG
    // ========================================================

    useEffect(() => {
        const hitAction =
            actions["male_hit"] ??
            findAction(/^male_hit$/i);

        if (!hitAction) {
            console.warn(
                "[ANIMATION] Không tìm thấy male_hit để đăng ký finished.",
                animations.map((clip) => clip.name),
            );

            return;
        }
    }, [
        actions,
        animations,
        mixer,
        weaponType,
        moving,
        movingBackward,
        running,
        crouching,
        aiming,
    ]);

    // ========================================================
    // DEBUG RIFLE ANIMATION
    // ========================================================

    useEffect(() => {
        const normalizedWeaponType = String(weaponType ?? "")
            .trim()
            .toLowerCase()
            .replace(/[\s-]+/g, "_");

        const hasRifle =
            normalizedWeaponType.includes("rifle") ||
            normalizedWeaponType === "ak47" ||
            normalizedWeaponType === "ak_47";

        const aimIdleAction =
            findAction(/^male_aim_idle$/i);

        const aimWalkAction =
            findAction(/^male_aim_walk$/i);

        const rifleIdleAction =
            findAction(/^male_rifle_idle$/i);

        const selectedAction = getLocomotionAction();

        console.log("[AIM ANIMATION DEBUG]", {
            aiming,
            weaponType,
            hasRifle,
            moving,
            crouching,
            aimIdleFound: Boolean(aimIdleAction),
            aimWalkFound: Boolean(aimWalkAction),
            rifleIdleFound: Boolean(rifleIdleAction),
            selectedClip:
                selectedAction?.getClip().name ?? "NOT FOUND",
        });
    }, [
        aiming,
        weaponType,
        moving,
        movingBackward,
        running,
        crouching,
        actions,
        animations,
    ]);

    // ========================================================
    // LOCOMOTION ANIMATION
    // ========================================================

    useEffect(() => {
        const nextAction = getLocomotionAction();

        if (!nextAction) return;

        // Luôn cập nhật animation sẽ quay về sau khi đấm.
        locomotionActionRef.current = nextAction;

        // Không cho locomotion can thiệp khi đang đấm.
        if (
            punchingRef.current ||
            jumpingRef.current ||
            hitReactRef.current
        ) {
            return;
        }

        const previousAction = activeActionRef.current;

        // Nếu animation hiện tại vẫn đúng thì không khởi động lại.
        if (
            previousAction === nextAction &&
            nextAction.isRunning()
        ) {
            return;
        }

        for (const action of Object.values(actions)) {
            if (!action || action === nextAction) continue;

            action.stopFading();
            action.fadeOut(0.12);
        }

        nextAction.stopFading();
        nextAction.enabled = true;
        nextAction.reset();
        nextAction.setLoop(LoopRepeat, Infinity);
        nextAction.clampWhenFinished = false;
        nextAction.setEffectiveWeight(1);
        nextAction.setEffectiveTimeScale(1);
        nextAction.fadeIn(0.12).play();

        activeActionRef.current = nextAction;

        console.log("[ANIMATION ACTIVE]", {
            clip: nextAction.getClip().name,
        });
    }, [
        actions,
        moving,
        movingBackward,
        running,
        crouching,
        aiming,
        weaponType,
    ]);

    // ========================================================
    // JUMP ANIMATION FINISHED
    // ========================================================

    useEffect(() => {
        const jumpAction =
            actions["male_jump"] ??
            findAction(/^jump$/i) ??
            findAction(/jump/i);

        if (!jumpAction) {
            console.warn(
                "[ANIMATION] Không tìm thấy animation Jump.",
            );

            return;
        }

        const handleFinished = (
            event: { action?: AnimationAction },
        ) => {
            if (event.action !== jumpAction) return;

            jumpingRef.current = false;

            const nextAction = locomotionActionRef.current;

            if (
                !nextAction ||
                punchingRef.current ||
                hitReactRef.current
            ) {
                return;
            }

            jumpAction.fadeOut(0.1);

            nextAction.enabled = true;
            nextAction.reset();
            nextAction.setLoop(LoopRepeat, Infinity);
            nextAction.clampWhenFinished = false;
            nextAction.setEffectiveWeight(1);
            nextAction.fadeIn(0.15).play();

            activeActionRef.current = nextAction;
        };

        mixer.addEventListener(
            "finished",
            handleFinished,
        );

        return () => {
            mixer.removeEventListener(
                "finished",
                handleFinished,
            );
        };
    }, [actions, mixer]);

    // ========================================================
    // JUMP TRIGGER
    // ========================================================

    useEffect(() => {
        if (jumpTrigger === lastJumpTriggerRef.current) {
            return;
        }

        lastJumpTriggerRef.current = jumpTrigger;

        if (
            punchingRef.current ||
            jumpingRef.current
        ) {
            return;
        }

        const jumpAction =
            actions["male_jump"] ??
            findAction(/^jump$/i) ??
            findAction(/jump/i);

        if (!jumpAction) {
            console.warn(
                "[ANIMATION] Không tìm thấy clip Jump trong GLB.",
            );

            return;
        }

        jumpingRef.current = true;

        for (const action of Object.values(actions)) {
            if (action && action !== jumpAction) {
                action.fadeOut(0.1);
            }
        }

        jumpAction.enabled = true;
        jumpAction.reset();
        jumpAction.setLoop(LoopOnce, 1);
        jumpAction.clampWhenFinished = true;
        jumpAction.setEffectiveWeight(1);
        jumpAction.setEffectiveTimeScale(1);
        jumpAction.fadeIn(0.1).play();

        activeActionRef.current = jumpAction;

        console.log("[ANIMATION] Jump started:", {
            clip: jumpAction.getClip().name,
            duration: jumpAction.getClip().duration,
        });
    }, [actions, jumpTrigger]);

    // ========================================================
    // PUNCH ANIMATION FINISHED / COMBO
    // ========================================================

    useEffect(() => {
        const punchAction = findAction(/^male_punch$/i);
        const comboAction = findAction(/^male_punch_combo$/i);

        if (!punchAction) {
            console.warn("[PUNCH] Không tìm thấy male_punch");
            return;
        }

        if (!comboAction) {
            console.warn(
                "[PUNCH] Không tìm thấy male_punch_combo",
            );

            return;
        }

        const handleFinished = (
            event: { action?: AnimationAction },
        ) => {
            const finishedAction = event.action;

            if (
                finishedAction !== punchAction &&
                finishedAction !== comboAction
            ) {
                return;
            }

            punchingRef.current = false;

            if (
                hitReactRef.current ||
                jumpingRef.current ||
                hp <= 0
            ) {
                return;
            }

            const normalizedWeaponType = String(weaponType ?? "")
                .trim()
                .toLowerCase()
                .replace(/[\s-]+/g, "_");

            const hasRifle =
                normalizedWeaponType.includes("rifle") ||
                normalizedWeaponType === "ak47" ||
                normalizedWeaponType === "ak_47";

            // Còn giữ nút và chưa cầm súng:
            // chuyển sang cú đấm kế tiếp.
            if (
                punchHeldRef.current &&
                !hasRifle
            ) {
                const nextPunchAction = comboAction;

                punchingRef.current = true;

                nextPunchAction.stopFading();
                nextPunchAction.enabled = true;
                nextPunchAction.reset();
                nextPunchAction.setLoop(LoopOnce, 1);
                nextPunchAction.clampWhenFinished = true;
                nextPunchAction.setEffectiveWeight(1);
                nextPunchAction.setEffectiveTimeScale(1);
                nextPunchAction.fadeIn(0.05).play();

                activeActionRef.current = nextPunchAction;

                console.log("[PUNCH COMBO]", {
                    clip: nextPunchAction.getClip().name,
                });

                return;
            }

            // Đã thả nút: trở về locomotion.
            punchAction.fadeOut(0.1);
            comboAction.fadeOut(0.1);

            const nextAction = locomotionActionRef.current;

            if (!nextAction) return;

            nextAction.stopFading();
            nextAction.enabled = true;
            nextAction.reset();
            nextAction.setLoop(LoopRepeat, Infinity);
            nextAction.clampWhenFinished = false;
            nextAction.setEffectiveWeight(1);
            nextAction.setEffectiveTimeScale(1);
            nextAction.fadeIn(0.15).play();

            activeActionRef.current = nextAction;
        };

        mixer.addEventListener(
            "finished",
            handleFinished,
        );

        return () => {
            mixer.removeEventListener(
                "finished",
                handleFinished,
            );
        };
    }, [actions, mixer, weaponType, hp]);

    // ========================================================
    // PUNCH TRIGGER
    // ========================================================

    useEffect(() => {
        if (
            punchTrigger === lastPunchTriggerRef.current
        ) {
            return;
        }

        lastPunchTriggerRef.current = punchTrigger;

        if (
            punchingRef.current ||
            jumpingRef.current ||
            hitReactRef.current ||
            hp <= 0
        ) {
            return;
        }

        const normalizedWeaponType = String(weaponType ?? "")
            .trim()
            .toLowerCase()
            .replace(/[\s-]+/g, "_");

        const hasRifle =
            normalizedWeaponType.includes("rifle") ||
            normalizedWeaponType === "ak47" ||
            normalizedWeaponType === "ak_47";

        if (hasRifle) return;

        const punchAction = findAction(/^male_punch$/i);

        if (!punchAction) {
            console.warn(
                "[PUNCH] Không tìm thấy male_punch",
            );

            return;
        }

        punchingRef.current = true;

        for (const action of Object.values(actions)) {
            if (!action || action === punchAction) continue;

            action.stopFading();
            action.fadeOut(0.1);
        }

        punchAction.stopFading();
        punchAction.enabled = true;
        punchAction.reset();
        punchAction.setLoop(LoopOnce, 1);
        punchAction.clampWhenFinished = true;
        punchAction.setEffectiveWeight(1);
        punchAction.setEffectiveTimeScale(1);
        punchAction.fadeIn(0.1).play();

        activeActionRef.current = punchAction;

        console.log(
            "[PUNCH] Started:",
            punchAction.getClip().name,
        );
    }, [actions, punchTrigger, weaponType, hp]);

    // ========================================================
    // RENDER
    // ========================================================
useEffect(() => {
    groundInitializedRef.current = false;
    groundOffsetRef.current = 0;
}, [clonedScene]);

useFrame(() => {
    const modelRoot = modelRootRef.current;

    if (!modelRoot || groundInitializedRef.current) {
        return;
    }

    clonedScene.updateMatrixWorld(true);

    const box = new Box3().setFromObject(clonedScene);

    if (!Number.isFinite(box.min.y)) return;

    const offset = -box.min.y;

    groundOffsetRef.current = offset;
    modelRoot.position.y = offset;

    groundInitializedRef.current = true;

    console.log("[GROUND CALIBRATION]", {
        minY: box.min.y,
        maxY: box.max.y,
        offset,
        modelScale: MODEL_SCALE,
    });
});
return (
    <group scale={MODEL_SCALE}>
        <group ref={modelRootRef}>
            <primitive object={clonedScene} />

            <CharacterClothing
                root={clonedScene}
                firstPerson={firstPerson}
            />

            <HeldWeapon
                root={clonedScene}
                weaponType={weaponType}
                running={moving && running}
                aiming={aiming}
                leftHandGripTargetRef={leftHandGripTargetRef}
            />
        </group>
    </group>
);
}

// ============================================================
// PRELOAD
// ============================================================

useGLTF.preload(MODEL_PATH);
