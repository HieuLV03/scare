
"use client";

import {
    useEffect,
    useRef,
    useState,
        type PointerEvent,

} from "react";

import { useCrouchStore } from "@/stores/crouch.store";
import { useJumpStore } from "@/stores/jump.store";
import { usePunchStore } from "@/stores/punch.store";
import {
    useCameraStore,
} from "@/stores/camera.store";
import { useRunStore } from "@/stores/run.store";
import "./GameHUD.css";
import { useAimStore } from "@/stores/aim.store";
import { useAimingStore } from "@/stores/aiming.store";
import { getStateCallbacks } from "@colyseus/sdk";
import { useMultiplayerStore } from "@/stores/multiplayer.store";
import { useCrosshairStore } from "@/stores/crosshair.store";
import {
    HOSPITAL_DOORS,
} from "@/shared/maps/hospital-layout";
// ============================================================
// TYPES
// ============================================================

type NearbyWeapon = {
    id: string;
    weaponType: string;
    distance: number;
};
type NearbyDoor = {
    id: string;
    open: boolean;
    distance: number;
};
// ============================================================
// CROSSHAIR SETTINGS
// ============================================================

// Phần trăm tính từ cạnh trên màn hình.
// Có thể chỉnh riêng cho chế độ dọc và ngang.
// Tâm ngắm khi màn hình dọc

// ============================================================
// GAME HUD
// ============================================================

export default function GameHUD() {
    const fireIntervalRef = useRef<number | null>(null);
const firePointerRef = useRef<number | null>(null);

const lastPointerRef = useRef({
    x: 0,
    y: 0,
});

const isFiringRef = useRef(false);

const FIRE_INTERVAL = 240;
const CAMERA_SENSITIVITY_X = 0.009;
const CAMERA_SENSITIVITY_Y = 0.006;
const MIN_CAMERA_PITCH = -1.45;
const MAX_CAMERA_PITCH = 1.52;
    const room = useMultiplayerStore(
        (state) => state.room,
    );
useEffect(() => {
    if (!room) return;

    const removeAttackListener = room.onMessage(
        "attackPerformed",
        (message: any) => {
            console.log("[ATTACK PERFORMED]", {
                ...message,
            });
        },
    );

    const removeDamagedListener = room.onMessage(
        "scareObjectDamaged",
        (message: any) => {
            console.log("[SCARE OBJECT DAMAGED]", message);
        },
    );

    const removeDestroyedListener = room.onMessage(
        "scareObjectDestroyed",
        (message: any) => {
            console.log("[SCARE OBJECT DESTROYED]", message);
        },
    );

    return () => {
        removeAttackListener();
        removeDamagedListener();
        removeDestroyedListener();
    };
}, [room]);
    const [weaponType, setWeaponType] = useState("");
const pickedUpIdsRef = useRef<Set<string>>(new Set());
    const [hp, setHp] = useState(100);

    const [nearbyWeapon, setNearbyWeapon] =
        useState<NearbyWeapon | null>(null);
const [nearbyDoor, setNearbyDoor] =
    useState<NearbyDoor | null>(null);

const [isInteractingDoor, setIsInteractingDoor] =
    useState(false);

// Khóa đồng bộ, tránh nhấn liên tục trước khi React render.
const doorLockRef = useRef(false);

// Lưu ID cửa đang chờ server xử lý.
const pendingDoorIdRef = useRef<string | null>(null);

// Timeout chống trường hợp server không phản hồi.
const doorTimeoutRef = useRef<number | null>(null);

const finishDoorInteraction = () => {
    doorLockRef.current = false;
    pendingDoorIdRef.current = null;

    if (doorTimeoutRef.current !== null) {
        window.clearTimeout(doorTimeoutRef.current);
        doorTimeoutRef.current = null;
    }

    setIsInteractingDoor(false);
};
    const [isPicking, setIsPicking] = useState(false);

    const [pickupMessage, setPickupMessage] = useState("");
const crosshairX = useCrosshairStore(
    (state) => state.x,
);

const crosshairY = useCrosshairStore(
    (state) => state.y,
);

const crosshairVisible = useCrosshairStore(
    (state) => state.visible,
);
    // ========================================================
    // ATTACK
    // ========================================================

useEffect(() => {
    return () => {
        isFiringRef.current = false;

        if (fireIntervalRef.current !== null) {
            window.clearInterval(fireIntervalRef.current);
            fireIntervalRef.current = null;
        }

        firePointerRef.current = null;
    };
}, []);

const handleAttack = () => {
    if (!room) return;

    const isRifle = hasRifle;
    const aim = useAimStore.getState();

    console.log("[HUD ATTACK]", {
        action: isRifle ? "shoot" : "punch",
        weaponType,
        origin: aim.origin,
        direction: aim.direction,
        sessionId: room.sessionId,
    });

    // Yêu cầu xoay nhân vật theo hướng ngắm.
    window.dispatchEvent(
        new CustomEvent("scare:attack-aim", {
            detail: {
                direction: aim.direction,
            },
        }),
    );

    if (isRifle) {
        window.dispatchEvent(
            new CustomEvent("scare:request-bullet", {
                detail: {
                    origin: aim.origin,
                    direction: aim.direction,
                    range: 51,
                    weapon: "rifle",
                },
            }),
        );

        console.log("[HUD] REQUEST BULLET");
        return;
    }

    // Kích hoạt animation đấm.
    usePunchStore.getState().triggerPunch();

    console.log("[HUD] SENDING PUNCH TO SERVER", {
        origin: aim.origin,
        direction: aim.direction,
        rotation: "Được xử lý từ trạng thái server",
    });

    room.send("attack", {
        action: "punch",
        origin: aim.origin,
        direction: aim.direction,
    });
};


useEffect(() => {
    if (!room) return;

const handleBulletTrajectory = (event: Event) => {
    const customEvent = event as CustomEvent<{
        origin?: { x: number; y: number; z: number };
        direction?: { x: number; y: number; z: number };
        distance?: number;
    }>;

    const trajectory = customEvent.detail;
    const { origin, direction } = trajectory ?? {};

    if (
        !origin ||
        !direction ||
        ![
            origin.x, origin.y, origin.z,
            direction.x, direction.y, direction.z,
        ].every(Number.isFinite)
    ) {
        console.warn("[SHOOT] Invalid bullet trajectory", trajectory);
        return;
    }

    const length = Math.hypot(
        direction.x,
        direction.y,
        direction.z,
    );

    if (length < 0.0001) {
        console.warn("[SHOOT] Direction is zero");
        return;
    }

    const normalizedDirection = {
        x: direction.x / length,
        y: direction.y / length,
        z: direction.z / length,
    };

    console.log("[SHOOT] Sending attack to server", {
        origin,
        direction: normalizedDirection,
    });

    room.send("attack", {
        action: "shoot",
        origin,
        direction: normalizedDirection,
        distance: trajectory.distance ?? 51,
    });
};
    window.addEventListener(
        "scare:bullet-trajectory",
        handleBulletTrajectory,
    );

    return () => {
        window.removeEventListener(
            "scare:bullet-trajectory",
            handleBulletTrajectory,
        );
    };
}, [room]);

const stopFiring = () => {
    isFiringRef.current = false;

    useAimingStore.getState().setAiming(false);

    // Báo cho Character3D biết người chơi đã thả nút đấm.
    usePunchStore.getState().setPunchHeld(false);

    if (fireIntervalRef.current !== null) {
        window.clearInterval(fireIntervalRef.current);
        fireIntervalRef.current = null;
    }

    if (room) {
        room.send("aiming", { aiming: false });
    }
};


const running = useRunStore(
    (state) => state.running,
);

const setRunning = useRunStore(
    (state) => state.setRunning,
);

const handleToggleRun = (
    event: PointerEvent<HTMLButtonElement>,
) => {
    event.preventDefault();
    event.stopPropagation();

    setRunning(!useRunStore.getState().running);
};

const handleFirePointerDown = (
    event: PointerEvent<HTMLButtonElement>,
) => {
    event.preventDefault();
    event.stopPropagation();

    if (firePointerRef.current !== null) return;
    if (!room) return;

    firePointerRef.current = event.pointerId;

    lastPointerRef.current = {
        x: event.clientX,
        y: event.clientY,
    };

    event.currentTarget.setPointerCapture(event.pointerId);

    isFiringRef.current = true;

    if (hasRifle) {
        // SÚNG: giữ nút để bắn liên tục.
        useAimingStore.getState().setAiming(true);
        room.send("aiming", { aiming: true });
    } else {
        // ĐẤM: báo trạng thái đang giữ nút.
        useAimingStore.getState().setAiming(false);
        usePunchStore.getState().setPunchHeld(true);
    }

    // Đánh hoặc bắn ngay lần đầu.
    handleAttack();

    // Chỉ súng mới cần interval.
    if (hasRifle) {
        if (fireIntervalRef.current !== null) {
            window.clearInterval(fireIntervalRef.current);
        }

        fireIntervalRef.current = window.setInterval(() => {
            if (!isFiringRef.current) return;
            handleAttack();
        }, FIRE_INTERVAL);
    }
};

const handleFirePointerMove = (
    event: PointerEvent<HTMLButtonElement>,
) => {
    if (firePointerRef.current !== event.pointerId) return;

    event.preventDefault();
    event.stopPropagation();

    const deltaScreenX =
        event.clientX - lastPointerRef.current.x;

    const deltaScreenY =
        event.clientY - lastPointerRef.current.y;

    lastPointerRef.current = {
        x: event.clientX,
        y: event.clientY,
    };

    let deltaX = deltaScreenX;
    let deltaY = deltaScreenY;
    const {
        yaw,
        pitch,
        setRotation,
    } = useCameraStore.getState();

const nextYaw =
    yaw + deltaX * CAMERA_SENSITIVITY_X;

const nextPitch = Math.max(
    MIN_CAMERA_PITCH,
    Math.min(
        MAX_CAMERA_PITCH,
        pitch + deltaY * CAMERA_SENSITIVITY_Y,
    ),
);
    setRotation(nextYaw, nextPitch);
};

const handleFirePointerUp = (
    event: PointerEvent<HTMLButtonElement>,
) => {
    if (
        firePointerRef.current !== null &&
        event.pointerId !== firePointerRef.current
    ) {
        return;
    }

    stopFiring();
    firePointerRef.current = null;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
    }
};

// ========================================================
// JUMP & CROUCH
// ========================================================


const handleJump = () => {
    if (!room) return;

    useJumpStore.getState().triggerJump();
};

const handleCrouch = () => {
    if (!room) return;

    useCrouchStore.getState().toggleCrouch();
};

const isCrouching = useCrouchStore(
    (state) => state.crouching,
);

useEffect(() => {
    setWeaponType("");

    if (!room) return;

 const state = room.state;

if (!state) {
    console.log("[HUD WEAPON] Room state chưa sẵn sàng", {
        roomId: room.roomId,
        sessionId: room.sessionId,
    });
    return;
}

const players = state.players;

if (!players) {
    console.log("[HUD WEAPON] Players map chưa sẵn sàng", {
        roomId: room.roomId,
        sessionId: room.sessionId,
        stateKeys: Object.keys(state),
    });
    return;
}

console.log("[HUD WEAPON] State đã sẵn sàng", {
    roomId: room.roomId,
    sessionId: room.sessionId,
    playerCount: players.size,
    pickupCount: state.weaponPickups?.size ?? -1,
});

    const $ = getStateCallbacks(room);

    let unsubscribePlayer: (() => void) | undefined;

    const readWeapon = (player: any) => {
        if (!player) {
            setWeaponType("");
            return;
        }

        const slot = Number(player.equippedSlot ?? 0);

        const weapon1 = String(player.weapon1 ?? "")
            .trim()
            .toLowerCase()
            .replace(/[\s-]+/g, "_");

        const weapon2 = String(player.weapon2 ?? "")
            .trim()
            .toLowerCase()
            .replace(/[\s-]+/g, "_");

 
const nextWeapon =
    slot === 1 ? weapon1 :
    slot === 2 ? weapon2 :
    "";

        console.log("[HUD WEAPON SYNC]", {
            roomId: room.roomId,
            sessionId: room.sessionId,
            slot,
            weapon1,
            weapon2,
            nextWeapon,
        });

        setWeaponType(nextWeapon);
    };

    const bindLocalPlayer = (player: any) => {
        unsubscribePlayer?.();

        if (!player) {
            setWeaponType("");
            return;
        }

        // Đọc trạng thái ngay khi tìm thấy người chơi.
        readWeapon(player);

        // Theo dõi mọi thay đổi trong schema người chơi.
        unsubscribePlayer = $(player).onChange(() => {
            readWeapon(player);
        });
    };

    const findLocalPlayer = () => {
        const localPlayer = players.get(room.sessionId);

        if (localPlayer) {
            bindLocalPlayer(localPlayer);
            return true;
        }

        return false;
    };

    // Người chơi có thể đã tồn tại trước khi effect chạy.
    findLocalPlayer();

    // Hoặc được thêm sau khi kết nối room.
    const removeAddListener = $(players).onAdd(
        (player: any, sessionId: string) => {
            if (sessionId === room.sessionId) {
                bindLocalPlayer(player);
            }
        },
    );

    // Sự kiện nhặt súng là tín hiệu kiểm tra lại schema,
    // không thay thế trạng thái vũ khí do server quản lý.
    const removePickupListener = room.onMessage(
        "weaponPickedUp",
        (message: {
            playerId?: string;
        }) => {
            if (message?.playerId !== room.sessionId) {
                return;
            }

            const localPlayer = players.get(room.sessionId);

            if (localPlayer) {
                readWeapon(localPlayer);
            }
        },
    );

    return () => {
        unsubscribePlayer?.();
        removeAddListener();
        removePickupListener();
    };
}, [room]);

    // ========================================================
    // HP
    // ========================================================

    useEffect(() => {
        if (!room) {
            setHp(100);
            return;
        }

        const playersMap = room.state?.players;

        if (!playersMap) return;

        const $ = getStateCallbacks(room);

        let hpUnsubscribe: (() => void) | undefined;

        const updateHp = (value: unknown) => {
            const currentHp = Number(value ?? 100);

            setHp(
                Math.max(0, Math.min(100, currentHp)),
            );
        };

        const bindLocalPlayer = (serverPlayer: any) => {
            if (!serverPlayer) return;

            hpUnsubscribe?.();

            updateHp(serverPlayer.hp);

            hpUnsubscribe = $(serverPlayer).onChange(
                () => {
                    updateHp(serverPlayer.hp);
                },
            );
        };

        const localPlayer = playersMap.get(
            room.sessionId,
        );

        if (localPlayer) {
            bindLocalPlayer(localPlayer);
        }

        const removeAddListener = $(playersMap).onAdd(
            (serverPlayer: any, playerId: string) => {
                if (playerId === room.sessionId) {
                    bindLocalPlayer(serverPlayer);
                }
            },
        );

        const removeDamageListener = room.onMessage(
            "playerDamaged",
            (message: {
                playerId?: string;
                hp?: number;
            }) => {
                if (message?.playerId !== room.sessionId) {
                    return;
                }

                updateHp(message.hp);
            },
        );

        const removeRespawnListener = room.onMessage(
            "playerRespawned",
            (message: {
                playerId?: string;
                hp?: number;
            }) => {
                if (message?.playerId !== room.sessionId) {
                    return;
                }

                updateHp(message.hp ?? 100);
            },
        );

        return () => {
            hpUnsubscribe?.();
            removeAddListener();
            removeDamageListener();
            removeRespawnListener();
        };
    }, [room]);


// ============================================================
// DETECT DOOR USING CAMERA CROSSHAIR
// ============================================================

useEffect(() => {
    if (!room) {
        setNearbyDoor(null);
        setIsInteractingDoor(false);
        return;
    }

    let active = true;

    const updateNearbyDoor = () => {
        if (!active) return;

        const state = room.state as any;
        const players = state?.players;
        const doors = state?.doors;

        // Chỉ bắt buộc phải có players.
        // Không bắt buộc doors phải có dữ liệu trên server.
        if (!players) {
            setNearbyDoor(null);
            return;
        }

        const player = players.get(room.sessionId);

        if (!player || player.alive === false) {
            setNearbyDoor(null);
            return;
        }

        // ====================================================
        // HOSPITAL
        // ====================================================

        if (state.mapId === "hospital") {
            const aim = useAimStore.getState();

            const origin = aim.origin;
            const direction = aim.direction;

            if (!origin || !direction) {
                setNearbyDoor(null);
                return;
            }

            const ox = Number(origin.x);
            const oy = Number(origin.y);
            const oz = Number(origin.z);

            const dx = Number(direction.x);
            const dy = Number(direction.y);
            const dz = Number(direction.z);

            if (
                ![
                    ox, oy, oz,
                    dx, dy, dz,
                ].every(Number.isFinite)
            ) {
                setNearbyDoor(null);
                return;
            }

            const directionLength = Math.hypot(
                dx,
                dy,
                dz,
            );

            if (directionLength < 0.0001) {
                setNearbyDoor(null);
                return;
            }

            const rayX = dx / directionLength;
            const rayY = dy / directionLength;
            const rayZ = dz / directionLength;

            const playerX = Number(player.x ?? 0);
            const playerZ = Number(player.z ?? 0);

            let nearest: NearbyDoor | null = null;
            let nearestRayDistance = Infinity;

            for (const config of HOSPITAL_DOORS) {

                // Đọc trạng thái server nếu có.
                // Nếu chưa có DoorState thì mặc định đóng.
        const doorState = doors?.get(config.id);

const isOpen = doorState?.open === true;

                // Khoảng cách từ người chơi đến cửa.
                const playerDistance = Math.hypot(
                    playerX - config.x,
                    playerZ - config.z,
                );

                if (playerDistance > 2.5) continue;

                // Pháp tuyến mặt phẳng cửa.
                const sin = Math.sin(config.rotation);
                const cos = Math.cos(config.rotation);

                const normalX = sin;
                const normalZ = cos;

                // Giao giữa tia camera và mặt phẳng cửa.
                const denominator =
                    rayX * normalX +
                    rayZ * normalZ;

                if (Math.abs(denominator) < 0.0001) {
                    continue;
                }

                const toDoorX = config.x - ox;
                const toDoorZ = config.z - oz;

                const rayDistance =
                    (
                        toDoorX * normalX +
                        toDoorZ * normalZ
                    ) / denominator;

                if (
                    rayDistance < 0 ||
                    rayDistance > 3.5 ||
                    rayDistance >= nearestRayDistance
                ) {
                    continue;
                }

                const hitX = ox + rayX * rayDistance;
                const hitY = oy + rayY * rayDistance;
                const hitZ = oz + rayZ * rayDistance;

                // Chuyển điểm giao sang tọa độ local cửa.
                const offsetX = hitX - config.x;
                const offsetZ = hitZ - config.z;

                const localX =
                    cos * offsetX -
                    sin * offsetZ;

                // Kiểm tra nằm trong chiều rộng cửa.
                if (
                    Math.abs(localX) >
                    config.width / 2
                ) {
                    continue;
                }

                // Kiểm tra chiều cao cửa.
                if (
                    hitY < config.y ||
                    hitY > config.y + config.height
                ) {
                    continue;
                }

                nearestRayDistance = rayDistance;

                nearest = {
                    id: config.id,
                    open: isOpen,
                    distance: playerDistance,
                };
            }

            setNearbyDoor(nearest);
            return;
        }

        // ====================================================
        // ZOMBIE HOUSE
        // ====================================================

        if (state.mapId === "zombie-house") {
            if (!doors) {
                setNearbyDoor(null);
                return;
            }

            const playerX = Number(player.x ?? 0);
            const playerZ = Number(player.z ?? 0);

            const cellSize = 2;
            const mapWidth = 31;
            const mapHeight = 31;

            let nearest: NearbyDoor | null = null;

            doors.forEach((door: any, key: string) => {
                if (!door) return;

                const doorX =
                    (
                        Number(door.cellX) -
                        Math.floor(mapWidth / 2)
                    ) * cellSize;

                const doorZ =
                    (
                        Number(door.cellZ) -
                        Math.floor(mapHeight / 2)
                    ) * cellSize;

                const distance = Math.hypot(
                    playerX - doorX,
                    playerZ - doorZ,
                );

                if (
                    distance <= 2.3 &&
                    (!nearest || distance < nearest.distance)
                ) {
                    nearest = {
                        id: String(door.id || key),
                        open: Boolean(door.open),
                        distance,
                    };
                }
            });

            setNearbyDoor(nearest);
            return;
        }

        setNearbyDoor(null);
    };

    updateNearbyDoor();

    const intervalId = window.setInterval(
        updateNearbyDoor,
        50,
    );

    return () => {
        active = false;
        window.clearInterval(intervalId);
    };
}, [room]);


    // ========================================================
    // INTERACT WITH DOOR
    // ========================================================


const handleInteractDoor = () => {
    console.log("[DOOR CLIENT] BUTTON CLICKED", {
        nearbyDoor,
        isInteractingDoor,
        locked: doorLockRef.current,
        hasRoom: Boolean(room),
        roomId: room?.roomId,
        sessionId: room?.sessionId,
    });

    if (!room) {
        console.warn("[DOOR CLIENT] Missing room");
        return;
    }

    if (!nearbyDoor) {
        console.warn("[DOOR CLIENT] No nearby door");
        return;
    }

    if (doorLockRef.current) {
        console.warn("[DOOR CLIENT] Request already pending", {
            pendingDoorId: pendingDoorIdRef.current,
        });
        return;
    }

    const doorId = nearbyDoor.id;

    // Khóa ngay lập tức, không đợi React render.
    doorLockRef.current = true;
    pendingDoorIdRef.current = doorId;
    setIsInteractingDoor(true);

    console.log("[DOOR CLIENT] SENDING interactDoor", {
        doorId,
        roomId: room.roomId,
        sessionId: room.sessionId,
    });

    try {
        room.send("interactDoor", { doorId });

        // Nếu server không phản hồi, tự giải phóng khóa.
        doorTimeoutRef.current = window.setTimeout(() => {
            console.warn("[DOOR CLIENT] Server response timeout", {
                doorId,
                roomId: room.roomId,
            });

            finishDoorInteraction();
        }, 3000);

    } catch (error) {
        console.error("[DOOR CLIENT] SEND ERROR", error);
        finishDoorInteraction();
    }
};

    // ========================================================
    // DETECT NEARBY WEAPON
    // ========================================================

useEffect(() => {
    if (!room) {
        finishDoorInteraction();
        return;
    }

    console.log("[DOOR CLIENT] Register door listeners", {
        roomId: room.roomId,
        sessionId: room.sessionId,
    });

    const removeResultListener = room.onMessage(
        "doorInteractResult",
        (message: any) => {
            console.log("[DOOR CLIENT] Server response", message);

            // Chỉ xử lý phản hồi của yêu cầu đang chờ.
            if (
                pendingDoorIdRef.current &&
                message?.doorId !== pendingDoorIdRef.current
            ) {
                console.warn("[DOOR CLIENT] Response door ID mismatch", {
                    pendingDoorId: pendingDoorIdRef.current,
                    responseDoorId: message?.doorId,
                });
                return;
            }

            if (message?.success) {
                console.log("[DOOR CLIENT] Door interaction SUCCESS", {
                    doorId: message.doorId,
                    open: message.open,
                });
            } else {
                console.warn("[DOOR CLIENT] Door interaction REJECTED", {
                    doorId: message?.doorId,
                    reason: message?.reason,
                });
            }

            finishDoorInteraction();
        },
    );

    const removeChangedListener = room.onMessage(
        "doorStateChanged",
        (message: any) => {
            console.log("[DOOR CLIENT] Door state changed", message);

            // Nếu đúng cửa đang chờ, server đã xác nhận thay đổi.
            if (
                message?.doorId === pendingDoorIdRef.current
            ) {
                finishDoorInteraction();
            }
        },
    );

    return () => {
        removeResultListener();
        removeChangedListener();

        finishDoorInteraction();

        console.log("[DOOR CLIENT] Remove door listeners", {
            roomId: room.roomId,
        });
    };
}, [room]);

useEffect(() => {
    let active = true;
    let intervalId: number | undefined;
    let lastDebugTime = 0;

    setNearbyWeapon(null);
    setIsPicking(false);
    setPickupMessage("");
pickedUpIdsRef.current.clear();
    if (!room) {
        console.log("[PICKUP] Không có room");
        return;
    }

    console.log("[PICKUP] Bắt đầu theo dõi room", {
        roomId: room.roomId,
        sessionId: room.sessionId,
    });

    const updateNearbyWeapon = () => {
        if (!active) return;

        const state = room.state as any;
        const playersMap = state?.players;
        const pickupMap = state?.weaponPickups;

        if (!playersMap || !pickupMap) {
            setNearbyWeapon(null);
            return;
        }

        const player = playersMap.get(room.sessionId);

        if (!player || player.alive === false) {
            setNearbyWeapon(null);
            return;
        }

        const playerX = Number(player.x ?? 0);
        const playerZ = Number(player.z ?? 0);

        let nearest: NearbyWeapon | null = null;

        const pickups: Array<{
            id: string;
            distance: number;
            available: boolean;
        }> = [];

    pickupMap.forEach((pickup: any, key: string) => {
    if (!pickup) return;

    const pickupId = String(pickup.id || key);

    // Chỉ ẩn pickup đã được chính người chơi này nhặt.
    if (pickedUpIdsRef.current.has(pickupId)) {
        return;
    }
            const distance = Math.hypot(
                playerX - Number(pickup.x ?? 0),
                playerZ - Number(pickup.z ?? 0),
            );

            pickups.push({
                id: key,
                distance: Number(distance.toFixed(2)),
                available: pickup.available !== false,
            });

            if (
                pickup.available !== false &&
                distance <= 2.8 &&
                (!nearest || distance < nearest.distance)
            ) {
                nearest = {
                    id: String(pickup.id || key),
                    weaponType: String(
                        pickup.weaponType || "rifle",
                    ),
                    distance,
                };
            }
        });

        const now = Date.now();

        if (now - lastDebugTime >= 1000) {
            lastDebugTime = now;

            console.log("[PICKUP] Kiểm tra", {
                roomId: room.roomId,
                sessionId: room.sessionId,
                player: {
                    x: playerX,
                    z: playerZ,
                    alive: player.alive,
                },
                pickupCount: pickupMap.size,
                pickups,
                nearest,
            });
        }

        setNearbyWeapon(nearest);
    };


const removePickedUpListener = room.onMessage(
    "weaponPickedUp",
    (message: {
        playerId?: string;
        weaponType?: string;
        slot?: number;
            pickupId?: string;

    }) => {
        console.log("[PICKUP] Server phản hồi weaponPickedUp", {
            message,
            mySessionId: room.sessionId,
        });

        if (
            !active ||
            message?.playerId !== room.sessionId
        ) {
            return;
        }
        if (message.pickupId) {
    pickedUpIdsRef.current.add(message.pickupId);
}

        const pickedType = String(
            message.weaponType ?? "",
        ).trim().toLowerCase();

        const weaponName =
            pickedType === "rifle"
                ? "Súng trường"
                : message.weaponType || "Vũ khí";

        setPickupMessage(
            `Đã nhặt ${weaponName} · Slot ${message.slot ?? 1}`,
        );

        setIsPicking(false);
        updateNearbyWeapon();
    },
);


    updateNearbyWeapon();

    intervalId = window.setInterval(
        updateNearbyWeapon,
        100,
    );

    return () => {
        active = false;

        if (intervalId !== undefined) {
            window.clearInterval(intervalId);
        }

        removePickedUpListener();

        console.log("[PICKUP] Dừng theo dõi room", {
            roomId: room.roomId,
            sessionId: room.sessionId,
        });
    };
}, [room]);

    // ========================================================
    // PICKUP WEAPON
    // ========================================================


const handlePickupWeapon = () => {
    if (!room || !nearbyWeapon || isPicking) {
        console.log("[PICKUP] Không thể nhặt", {
            hasRoom: Boolean(room),
            nearbyWeapon,
            isPicking,
        });
        return;
    }

    console.log("[PICKUP] Gửi yêu cầu nhặt", {
        pickupId: nearbyWeapon.id,
        weaponType: nearbyWeapon.weaponType,
        distance: nearbyWeapon.distance,
    });

    setIsPicking(true);
    setPickupMessage("");

    room.send("pickupWeapon");

    window.setTimeout(() => {
        setIsPicking(false);
    }, 1000);
};

 
    // ========================================================
    // RENDER
    // ========================================================

const hpPercent = hp / 100;

const normalizedWeaponType = String(weaponType ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

const hasRifle =
    normalizedWeaponType.includes("rifle") ||
    normalizedWeaponType === "ak47" ||
    normalizedWeaponType === "ak_47" ||
    normalizedWeaponType === "ak_47_rifle";

    console.log("[HUD BUTTON DEBUG]", {
    weaponType,
    normalizedWeaponType,
    hasRifle,
});
    return (
        <div className="game-hud">
            {/* HP BAR */}
            <div
                className="game-hud__hp"
            >
                <div className="game-hud__hp-label">
                    HP {hp}
                </div>

                <div className="game-hud__hp-track">
                    <div
                        className="game-hud__hp-fill"
                        style={{
                            width: `${hpPercent * 100}%`,
                        }}
                    />
                </div>
            </div>

            {/* CROSSHAIR */}
            {crosshairVisible && (
                <div
                    className="game-hud__crosshair"
                    style={{
            left: `${(crosshairX - 0.039) * 100}%`,

                        top: `${(crosshairY-0.039) * 100}%`,
                    }}
                >
                    <div className="game-hud__crosshair-part game-hud__crosshair-part--top" />
                    <div className="game-hud__crosshair-part game-hud__crosshair-part--bottom" />
                    <div className="game-hud__crosshair-part game-hud__crosshair-part--left" />
                    <div className="game-hud__crosshair-part game-hud__crosshair-part--right" />
                </div>
            )}

            {/* PICKUP MESSAGE */}
            {pickupMessage && (
                <div className="game-hud__message">
                    {pickupMessage}
                </div>
            )}

            {/* ATTACK BUTTON */}
            <div
                className="game-hud__attack-position">
           <button
    type="button"
    onPointerDown={handleFirePointerDown}
    onPointerMove={handleFirePointerMove}
    onPointerUp={handleFirePointerUp}
    onPointerCancel={handleFirePointerUp}
    onLostPointerCapture={() => {
        stopFiring();
        firePointerRef.current = null;
    }}

    className={`game-hud__attack-button ${
    hasRifle
        ? "game-hud__attack-button--rifle"
        : "game-hud__attack-button--punch"
}`}

    style={{
        position: "relative",
        zIndex: 30,
        touchAction: "none",
        userSelect: "none",
        WebkitUserSelect: "none",
    }}
>
{hasRifle ? "BẮN" : "ĐẤM"}
</button>



            </div>

<button
    type="button"
  className={`game-hud__run-button ${
    running ? "game-hud__run-button--active" : ""
}`}
    onPointerDown={handleToggleRun}
    aria-pressed={running}
    style={{
        touchAction: "none",
        userSelect: "none",
        WebkitUserSelect: "none",
    }}
>
    {running ? "DỪNG CHẠY" : "CHẠY"}
</button>

{/* JUMP & CROUCH BUTTONS */}
<div className="game-hud__movement-actions">
    <button
        type="button"
        className="game-hud__action-button game-hud__jump-button"
        onPointerDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
            handleJump();
        }}
        onContextMenu={(event) => event.preventDefault()}
        aria-label="Nhảy"
        style={{
            touchAction: "none",
            userSelect: "none",
            WebkitUserSelect: "none",
        }}
    >
        <span className="game-hud__action-icon">↑</span>
        <span>NHẢY</span>
    </button>

    <button
        type="button"
        className={`game-hud__action-button game-hud__crouch-button ${
            isCrouching
                ? "game-hud__crouch-button--active"
                : ""
        }`}
        onPointerDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
            handleCrouch();
        }}
        onContextMenu={(event) => event.preventDefault()}
        aria-pressed={isCrouching}
        aria-label={isCrouching ? "Đứng thẳng" : "Cúi"}
        style={{
            touchAction: "none",
            userSelect: "none",
            WebkitUserSelect: "none",
        }}
    >
        <span className="game-hud__action-icon">
            {isCrouching ? "↑" : "↓"}
        </span>
        <span>{isCrouching ? "ĐỨNG" : "CÚI"}</span>
    </button>
</div>

            {/* DOOR INTERACTION BUTTON */}
            {nearbyDoor && (
            <div className="game-hud__door-position">
                    <div className="game-hud__door-label">
                      {nearbyDoor.open
    ? "ĐANG NHÌN VÀO CỬA MỞ"
    : "ĐANG NHÌN VÀO CỬA ĐÓNG"}
                    </div>

                    <button
                        type="button"
                        className="game-hud__door-button"
                        onPointerDown={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            handleInteractDoor();
                        }}
                        disabled={isInteractingDoor}
                        aria-label={
                            nearbyDoor.open
                                ? "Đóng cửa"
                                : "Mở cửa"
                        }
                    >
                        <span className="game-hud__door-icon">
                            🚪
                        </span>

                        <span>
                            {isInteractingDoor
                                ? "ĐANG XỬ LÝ..."
                                : nearbyDoor.open
                                    ? "ĐÓNG CỬA"
                                    : "MỞ CỬA"}
                        </span>
                    </button>
                </div>
            )}

            {/* PICKUP WEAPON BUTTON */}
            {nearbyWeapon && (
           <div className="game-hud__pickup-position">
                    <div className="game-hud__weapon-label">
                        {nearbyWeapon.weaponType === "rifle"
                            ? "SÚNG TRƯỜNG"
                            : nearbyWeapon.weaponType.toUpperCase()}
                    </div>

                    <button
                        type="button"
                        onClick={handlePickupWeapon}
                        disabled={isPicking}
                        className="game-hud__pickup-button"
                    >
                        {isPicking
                            ? "ĐANG NHẶT..."
                            : "⬆ NHẶT SÚNG"}
                    </button>
                </div>
            )}
        </div>
    );
}
