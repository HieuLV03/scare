
"use client";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { getStateCallbacks } from "@colyseus/sdk";
import { SkeletonUtils } from "three-stdlib";
import * as THREE from "three";

import { useMultiplayerStore } from "@/stores/multiplayer.store";

// ============================================================
// TYPES
// ============================================================

interface ZombieSnapshot {
    id: string;
    x: number;
    y: number;
    z: number;
    rotation: number;
    hp: number;
    alive: boolean;
    moving: boolean;
    attacking: boolean;
}

const ZOMBIE_MODEL_PATH = "/assets/zombie/zombie.glb";

// ============================================================
// READ ZOMBIE
// ============================================================

function readZombie(zombie: any): ZombieSnapshot {
    return {
        id: String(zombie.id ?? ""),
        x: Number(zombie.x ?? 0),
        y: Number(zombie.y ?? 0),
        z: Number(zombie.z ?? 0),
        rotation: Number(zombie.rotation ?? 0),
        hp: Number(zombie.hp ?? 100),
        alive: Boolean(zombie.alive),
        moving: Boolean(zombie.moving),
        attacking: Boolean(zombie.attacking),
    };
}

// ============================================================
// ZOMBIE MODEL
// ============================================================

function ZombieModel({
    zombie,
}: {
    zombie: ZombieSnapshot;
}) {
    const { scene, animations } = useGLTF(ZOMBIE_MODEL_PATH);

    // Mỗi zombie có skeleton riêng.
    const model = useMemo(() => {
        const cloned = SkeletonUtils.clone(scene);

        cloned.traverse((object) => {
            if (object instanceof THREE.Mesh) {
                object.castShadow = true;
                object.receiveShadow = true;
            }
        });

        return cloned;
    }, [scene]);

    const mixer = useMemo(
        () => new THREE.AnimationMixer(model),
        [model],
    );

    const idleActionRef =
        useRef<THREE.AnimationAction | null>(null);

    const walkActionRef =
        useRef<THREE.AnimationAction | null>(null);

    const punchActionRef =
        useRef<THREE.AnimationAction | null>(null);

    const currentBaseActionRef =
        useRef<THREE.AnimationAction | null>(null);

    const movingRef = useRef(zombie.moving);
    const attackingRef = useRef(zombie.attacking);

    // Cập nhật trạng thái mới nhất.
    useEffect(() => {
        movingRef.current = zombie.moving;
        attackingRef.current = zombie.attacking;
    }, [zombie.moving, zombie.attacking]);

    // ========================================================
    // FIND AND INITIALIZE ANIMATIONS
    // ========================================================

    useEffect(() => {
        mixer.stopAllAction();

        idleActionRef.current = null;
        walkActionRef.current = null;
        punchActionRef.current = null;
        currentBaseActionRef.current = null;

        if (animations.length === 0) {
            console.warn("[ZOMBIE] Model không có animation");
            return;
        }

        console.log(
            "[ZOMBIE] Available animations:",
            animations.map((clip) => clip.name),
        );

        const idleClip = animations.find((clip) =>
            /idle|stand|standing|breath/i.test(clip.name),
        );

        const walkClip = animations.find((clip) =>
            /walk|run|move/i.test(clip.name),
        );

        const punchClip = animations.find((clip) =>
            /zombie[\s_-]*punch/i.test(clip.name),
        );

        idleActionRef.current = idleClip
            ? mixer.clipAction(idleClip)
            : null;

        walkActionRef.current = walkClip
            ? mixer.clipAction(walkClip)
            : null;

        punchActionRef.current = punchClip
            ? mixer.clipAction(punchClip)
            : null;

        if (!punchClip) {
            console.warn(
                '[ZOMBIE] Không tìm thấy animation "zombie_punch"',
            );
        }

        // Animation nền ban đầu.
        const initialAction =
            (movingRef.current
                ? walkActionRef.current
                : idleActionRef.current) ??
            idleActionRef.current ??
            walkActionRef.current ??
            mixer.clipAction(animations[0]);

        currentBaseActionRef.current = initialAction;

        initialAction.reset();
        initialAction.setLoop(THREE.LoopRepeat, Infinity);
        initialAction.play();

        // Khi animation đấm kết thúc.
        const handleFinished = (
            event: { action: THREE.AnimationAction },
        ) => {
            if (event.action !== punchActionRef.current) {
                return;
            }

            event.action.fadeOut(0.12);

            const nextBaseAction =
                (movingRef.current
                    ? walkActionRef.current
                    : idleActionRef.current) ??
                idleActionRef.current ??
                walkActionRef.current;

            if (nextBaseAction) {
                currentBaseActionRef.current = nextBaseAction;

                nextBaseAction
                    .reset()
                    .setLoop(THREE.LoopRepeat, Infinity)
                    .fadeIn(0.12)
                    .play();
            }
        };

        mixer.addEventListener("finished", handleFinished);

        // Nếu zombie được tạo lúc đang tấn công.
        if (attackingRef.current && punchClip) {
            initialAction.fadeOut(0.1);

            const punchAction = punchActionRef.current!;

            punchAction
                .reset()
                .setLoop(THREE.LoopOnce, 1);

            punchAction.clampWhenFinished = true;
            punchAction.fadeIn(0.1).play();
        }

        return () => {
            mixer.removeEventListener(
                "finished",
                handleFinished,
            );

            mixer.stopAllAction();

            idleActionRef.current = null;
            walkActionRef.current = null;
            punchActionRef.current = null;
            currentBaseActionRef.current = null;
        };
    }, [animations, mixer]);

    // ========================================================
    // ATTACK ANIMATION
    // ========================================================

    useEffect(() => {
        if (!zombie.attacking) {
            return;
        }

        const punchAction = punchActionRef.current;

        if (!punchAction) {
            return;
        }

        if (punchAction.isRunning()) {
            return;
        }

        currentBaseActionRef.current?.fadeOut(0.1);

        punchAction.reset();
        punchAction.setLoop(THREE.LoopOnce, 1);
        punchAction.clampWhenFinished = true;
        punchAction.fadeIn(0.1).play();

    }, [zombie.attacking]);

    // ========================================================
    // IDLE / WALK ANIMATION
    // ========================================================

    useEffect(() => {
        if (punchActionRef.current?.isRunning()) {
            return;
        }

        const nextAction =
            (zombie.moving
                ? walkActionRef.current
                : idleActionRef.current) ??
            idleActionRef.current ??
            walkActionRef.current;

        if (!nextAction) {
            return;
        }

        const currentAction = currentBaseActionRef.current;

        if (currentAction === nextAction) {
            return;
        }

        currentAction?.fadeOut(0.12);

        currentBaseActionRef.current = nextAction;

        nextAction
            .reset()
            .setLoop(THREE.LoopRepeat, Infinity)
            .fadeIn(0.12)
            .play();

    }, [zombie.moving]);

    // ========================================================
    // UPDATE MIXER
    // ========================================================

    useFrame((_, delta) => {
        mixer.update(delta);
    });

    // ========================================================
    // HEALTH BAR
    // ========================================================

    const health = THREE.MathUtils.clamp(
        zombie.hp / 100,
        0,
        1,
    );

    return (
        <group
            position={[
                zombie.x,
                zombie.y,
                zombie.z,
            ]}
            rotation={[0, zombie.rotation, 0]}
        >
            <primitive
                object={model}
                scale={1}
            />

            {/* HEALTH BAR */}
            <group position={[0, 2.2, 0]}>
                <mesh>
                    <planeGeometry args={[0.8, 0.09]} />

                    <meshBasicMaterial
                        color="#333333"
                        depthTest={false}
                    />
                </mesh>

                {health > 0 && (
                    <mesh
                        position={[
                            -0.4 * (1 - health),
                            0,
                            0.005,
                        ]}
                    >
                        <planeGeometry
                            args={[
                                0.8 * health,
                                0.07,
                            ]}
                        />

                        <meshBasicMaterial
                            color={
                                zombie.attacking
                                    ? "#ff2222"
                                    : "#e53935"
                            }
                            toneMapped={false}
                            depthTest={false}
                        />
                    </mesh>
                )}
            </group>
        </group>
    );
}

// ============================================================
// ZOMBIE STATE SYNC
// ============================================================

export default function Zombie() {
    const room = useMultiplayerStore((s) => s.room);
useEffect(() => {
    console.log("[ZOMBIE CLIENT] Room changed:", {
        roomExists: Boolean(room),
        roomId: room?.roomId ?? null,
        stateExists: Boolean(room?.state),
        zombieCount: (room?.state as any)?.zombies?.size ?? 0,
    });
}, [room]);
    const [zombies, setZombies] =
        useState<ZombieSnapshot[]>([]);

    useEffect(() => {
        if (!room) {
            setZombies([]);
            return;
        }

        let disposed = false;
        let collectionBound = false;

        const unsubscribers: Array<() => void> = [];

        const zombieUnsubscribers = new Map<
            string,
            () => void
        >();

        const callbacks = getStateCallbacks(room);

        // ====================================================
        // SYNC ZOMBIES
        // ====================================================

        const syncZombies = () => {
            if (disposed) return;

            const collection = (room.state as any)?.zombies;

            if (
                !collection ||
                typeof collection.forEach !== "function"
            ) {
                console.log("[ZOMBIE SYNC] Collection chưa tồn tại");

                setZombies([]);
                return;
            }

            const next: ZombieSnapshot[] = [];

            collection.forEach(
                (zombie: any, key: string) => {
                    if (!zombie) return;

                    next.push({
                        ...readZombie(zombie),
                        id: String(zombie.id || key),
                    });
                },
            );

            console.log("[ZOMBIE CLIENT DEBUG]", {
                roomId: room.roomId,
                roomStatus: (room.state as any).roomStatus,
                zombieCount: next.length,
                zombies: next.map((zombie) => ({
                    id: zombie.id,
                    position: [
                        zombie.x,
                        zombie.y,
                        zombie.z,
                    ],
                    alive: zombie.alive,
                })),
            });

            setZombies(next);
        };

        // ====================================================
        // BIND INDIVIDUAL ZOMBIE
        // ====================================================

        const bindZombie = (
            zombie: any,
            key: string,
        ) => {
            if (!zombie) return;

            const id = String(zombie.id || key);

            if (zombieUnsubscribers.has(id)) {
                return;
            }

            const unsubscribe = callbacks(zombie).onChange(
                () => {
                    syncZombies();
                },
            );

            zombieUnsubscribers.set(id, unsubscribe);

            console.log("[ZOMBIE] Bound:", id);
        };

        // ====================================================
        // BIND COLLECTION
        // ====================================================

        const bindCollection = () => {
            if (disposed || collectionBound) {
                return;
            }

            const collection = (room.state as any)?.zombies;

            if (
                !collection ||
                typeof collection.forEach !== "function"
            ) {
                return;
            }

            collectionBound = true;

            console.log("[ZOMBIE] Binding collection", {
                roomId: room.roomId,
                initialCount: collection.size,
            });

            // Đăng ký theo dõi những zombie đã tồn tại.
            collection.forEach(
                (zombie: any, key: string) => {
                    bindZombie(zombie, String(key));
                },
            );

            // Khi server thêm zombie.
            const unsubscribeAdd = callbacks(
                collection,
            ).onAdd(
                (zombie: any, key: string) => {
                    console.log("[ZOMBIE ON ADD]", {
                        key,
                        id: zombie?.id,
                        x: zombie?.x,
                        y: zombie?.y,
                        z: zombie?.z,
                        alive: zombie?.alive,
                    });

                    bindZombie(zombie, String(key));

                    syncZombies();
                },
            );

            // Khi server xóa zombie.
            const unsubscribeRemove = callbacks(
                collection,
            ).onRemove(
                (zombie: any, key: string) => {
                    const id = String(zombie?.id || key);

                    console.log("[ZOMBIE ON REMOVE]", {
                        id,
                        key,
                    });

                    zombieUnsubscribers.get(id)?.();
                    zombieUnsubscribers.delete(id);

                    syncZombies();
                },
            );

            unsubscribers.push(
                unsubscribeAdd,
                unsubscribeRemove,
            );

            // Đồng bộ dữ liệu ban đầu.
            syncZombies();
        };

        // ====================================================
        // INITIAL BIND
        // ====================================================

        bindCollection();

        // ====================================================
        // LISTEN ROOM STATE CHANGE
        // ====================================================

const stateChangeCallback = () => {
    if (disposed) return;

    bindCollection();
    syncZombies();
};

room.onStateChange(stateChangeCallback);
        // ====================================================
        // CLEANUP
        // ====================================================

        return () => {
            disposed = true;

            unsubscribers.forEach((unsubscribe) => {
                unsubscribe();
            });

            zombieUnsubscribers.forEach((unsubscribe) => {
                unsubscribe();
            });

            unsubscribers.length = 0;
            zombieUnsubscribers.clear();

            console.log("[ZOMBIE] Cleanup room:", room.roomId);
        };

    }, [room]);

    // ========================================================
    // RENDER ZOMBIES
    // ========================================================

    return (
        <group name="ZombieContainer">
            {zombies
                .filter((zombie) => zombie.alive)
                .map((zombie) => (
                    <ZombieModel
                        key={zombie.id}
                        zombie={zombie}
                    />
                ))}
        </group>
    );
}

// ============================================================
// PRELOAD MODEL
// ============================================================

useGLTF.preload(ZOMBIE_MODEL_PATH);
