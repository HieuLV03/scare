"use client";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type RefObject,
} from "react";
import { usePlayerActionSync } from "./hooks/usePlayerActionSync";
import {
    useFrame,
    useThree,
} from "@react-three/fiber";
import { useRunStore } from "@/stores/run.store";
import * as THREE from "three";
import {
    type Group,

} from "three";

import { useMovementStore } from "@/stores/movement.store";
import { usePlayerCollision } from "./hooks/usePlayerCollision";
import { usePlayerShooting } from "./hooks/usePlayerShooting";
import {
    usePlayerMovement,
    MOVEMENT_DEAD_ZONE,
} from "./hooks/usePlayerMovement";
import { useCrouchStore } from "@/stores/crouch.store";
import { useJumpStore } from "@/stores/jump.store";
import { useAimingStore } from "@/stores/aiming.store";
import Player from "./Player";
import {
    usePlayerRotation,
} from "./hooks/usePlayerRotation";
import { useCameraViewStore } from "@/stores/camera-view.store";

import { usePlayerAim } from "./hooks/usePlayerAim";
import {
    useMultiplayerStore,
} from "@/stores/multiplayer.store";
import { usePunchStore } from "@/stores/punch.store";
import { usePlayerMovementSync } from "./hooks/usePlayerMovementSync";
import { usePlayerNetwork } from "./hooks/usePlayerNetwork";
// ============================================================
// CAMERA DIRECTION CACHE
// ============================================================

// Đẩy tâm ngắm lên cao hơn đầu nhân vật 0.25 đơn vị.
// ============================================================
// TYPES
// ============================================================

type Props = {
    playerRef: RefObject<Group | null>;
};

// ============================================================
// LOCAL PLAYER CONTROLLER
// ============================================================

export default function LocalPlayerController({
    playerRef,
}: Props) {

const { camera, scene } = useThree();
// Tham chiếu đến Head bone của nhân vật
const headRef = useRef<THREE.Bone | null>(null);
const headPositionRef = useRef(new THREE.Vector3());

const cameraForwardRef = useRef(
    new THREE.Vector3(0, 0, -1)
);
usePlayerShooting({
    playerRef,
    scene,
    camera,
});
const {
    targetRotation,
    updateRotation,
} = usePlayerRotation({
    playerRef,
});
const running = useRunStore((state) => state.running);
const aiming = useAimingStore(
    (state) => state.aiming,
);
    // ========================================================
    // MULTIPLAYER
    // ========================================================

    const room =
        useMultiplayerStore(
            (state) =>
                state.room
        );

const firstPerson = useCameraViewStore(
    (state) => state.firstPerson
);
const punchTrigger = usePunchStore(
    (state) => state.punchTrigger,
);

const punchHeld = usePunchStore(
    (state) => state.isPunchHeld,
);
    // ========================================================
    // PLAYER NAME
    // ========================================================
const [, setPlayerName] = useState("Player");

const [weapon1, setWeapon1] = useState("");
const [weapon2, setWeapon2] = useState("");
const [equippedSlot, setEquippedSlot] = useState(0);

// HP đồng bộ trực tiếp từ Colyseus.
// HP đồng bộ trực tiếp từ Colyseus.
const [hp, setHp] = useState(100);

// Tăng mỗi khi HP giảm để kích hoạt animation male_hit.
const previousHpRef = useRef(100);

const weaponType =
    equippedSlot === 1
        ? weapon1
        : equippedSlot === 2
            ? weapon2
            : "";
    // ========================================================
    // PLAYER ALIVE
    // ========================================================

    const [
        isDead,
        setIsDead,
    ] = useState(false);

const updateAim = usePlayerAim({
    camera,
    isDead,
});
    // ========================================================
    // VELOCITY
    // ========================================================

    const velocityX =
        useRef(0);

    const velocityZ =
        useRef(0);
        const serverYRef = useRef(0);

// Theo dõi góc đã gửi lên server.

const lastSentRotation = useRef<number | null>(null);

const lastSentMoving = useRef<boolean | null>(null);
const lastSentRunning = useRef<boolean | null>(null);
const lastSentBackward = useRef<boolean | null>(null);
const lastSentAiming = useRef<boolean | null>(null);

    // ========================================================
    // MOVING STATE
    // ========================================================
    //
    // true:
    //     Character đang di chuyển
    //
    // false:
    //     Character đứng yên
    //
    // isMovingRef dùng để tránh setState mỗi frame.
    //
    // ========================================================

    const isCrouching = useCrouchStore(
    (state) => state.crouching,
);
const updateMovement = usePlayerMovement({
    camera,
    running,
    isCrouching,
    playerRef,
    velocityX,
    velocityZ,
});
const jumpTrigger = useJumpStore(
    (state) => state.jumpTrigger,
);

    const isMovingRef =
        useRef(false);
    const [
        isMoving,
        setIsMoving,
    ] = useState(false);
const [movingBackward, setMovingBackward] = useState(false);
const movingBackwardRef = useRef(false);

    // ========================================================
    // BOMB ESCAPE
    // ========================================================

    const bombEscape =
        useRef<
            Set<string>
        >(
            new Set()
        );

const {
    canMoveAgainstHospital,
    canMoveAroundBombs,
} = usePlayerCollision({
    playerRef,
    room,
    bombEscape,
});
        
    // ========================================================
    // LAST SERVER ALIVE
    // ========================================================
    //
    // Dùng để phát hiện:
    //
    // true → false = chết
    //
    // false → true = respawn
    //
    // Không snap position mỗi lần server state thay đổi.
    //
    // ========================================================

    const lastServerAlive =
        useRef<boolean | null>(
            null
        );


    // ========================================================
    // RESET LOCAL POSITION FROM SERVER
    // ========================================================

const resetPositionFromServer = useCallback((serverPlayer: any) => {
    const player = playerRef.current;

    if (!player || !serverPlayer) return;

    const x = Number(serverPlayer.x);
    const y = Number(serverPlayer.y);
    const z = Number(serverPlayer.z);
    const rotation = Number(serverPlayer.rotation ?? 0);

    if (
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        !Number.isFinite(z) ||
        !Number.isFinite(rotation)
    ) {
        console.warn("[SPAWN] Tọa độ server không hợp lệ", serverPlayer);
        return;
    }

    // 1. Đặt lại vị trí theo server
    player.position.set(x, y, z);

    // 2. Đồng bộ độ cao
    serverYRef.current = y;

    // 3. Đồng bộ hướng nhìn
    player.rotation.y = rotation;
    targetRotation.current = rotation;

    // 4. Xóa vận tốc cũ
    velocityX.current = 0;
    velocityZ.current = 0;

    // 5. Xóa trạng thái di chuyển
    isMovingRef.current = false;
    setIsMoving(false);

    movingBackwardRef.current = false;
    setMovingBackward(false);

    // 6. QUAN TRỌNG: Xóa joystick cũ trong Zustand
    useMovementStore.getState().resetMovement();

    // 7. Xóa trạng thái né bom cũ
    bombEscape.current.clear();

    console.log("[SPAWN] Đã reset vị trí và input", {
        x,
        y,
        z,
        rotation,
    });
}, []);

usePlayerNetwork({
    room,
    playerRef,

    setPlayerName,
    setHp,
    setWeapon1,
    setWeapon2,
    setEquippedSlot,
    setIsDead,
    setIsMoving,

    previousHpRef,
    lastServerAlive,
    serverYRef,

    velocityX,
    velocityZ,
    isMovingRef,

    bombEscape,

    resetPositionFromServer,
});

// ========================================================
// RESET PLAYER WHEN THERE IS NO ROOM
// ========================================================

useEffect(() => {

    if (room) return;

    const player = playerRef.current;

    if (!player) return;

    // Reset position
    player.position.set(0, 0, 5);

    // Reset rotation
    player.rotation.y = 0;
    targetRotation.current = 0;

    // Reset server height
    serverYRef.current = 0;

    // Reset velocity
    velocityX.current = 0;
    velocityZ.current = 0;

    // Reset alive state
    lastServerAlive.current = null;

    // Reset movement
    isMovingRef.current = false;
    setIsMoving(false);

    movingBackwardRef.current = false;
    setMovingBackward(false);

    // Reset bomb escape
    bombEscape.current.clear();

}, [room, playerRef, targetRotation]);

    // ========================================================
    // REALTIME PLAYER STATE
    // ========================================================
const lastSentMoveCrouchRef = useRef<boolean | null>(null);

const syncMovement = usePlayerMovementSync({
    room,
    playerRef,

    running,
    isCrouching,
    aiming,

    lastSentRotation,
    lastSentMoving,
    lastSentRunning,
    lastSentBackward,
    lastSentAiming,

    lastSentCrouch: lastSentMoveCrouchRef,
});
usePlayerActionSync({
    room,
    isCrouching,
    jumpTrigger,
});
    // ========================================================
    // MOVEMENT
    // ========================================================

    useFrame((_, delta) => {

        const player =
            playerRef.current;


        if (!player) {
            return;
        }

        // Đồng bộ độ cao theo server.
// X/Z vẫn dùng hệ thống di chuyển hiện tại.
const targetY = serverYRef.current;

if (Number.isFinite(targetY)) {
    player.position.y = THREE.MathUtils.damp(
        player.position.y,
        targetY,
        18,
        Math.min(delta, 0.05),
    );
}
// Cập nhật crosshair và hướng ngắm.
// Cập nhật crosshair và hướng ngắm.
updateAim();

// Đẩy camera ra trước Head Bone một chút khi ở FPS.
// ====================================================
// FIRST PERSON CAMERA POSITION
// ====================================================




        // ====================================================
        // DEAD
        // ====================================================

        if (isDead) {

            velocityX.current =
                0;

            velocityZ.current =
                0;


            if (
                isMovingRef.current
            ) {

                isMovingRef.current =
                    false;

                setIsMoving(
                    false
                );

            }


            return;

        }

// ====================================================
// PLAYER MOVEMENT
// ====================================================

// ====================================================
// PLAYER MOVEMENT
// ====================================================

const {
    x,
    y,
    strength,
    moveX,
    moveZ,
    dx,
    dz,
    targetX,
    targetZ,
} = updateMovement(delta);

// ====================================================
// COLLISION
// ====================================================

// ====================================================
// COLLISION - SUBSTEP MOVEMENT
// ====================================================

const PLAYER_RADIUS = 0.35;
const MAX_COLLISION_STEP = 0.05;

const startX = player.position.x;
const startZ = player.position.z;

const distance = Math.hypot(dx, dz);

const steps = Math.max(
    1,
    Math.ceil(distance / MAX_COLLISION_STEP),
);

const stepX = dx / steps;
const stepZ = dz / steps;

let finalX = startX;
let finalZ = startZ;

let blockedX = false;
let blockedZ = false;

for (let i = 0; i < steps; i++) {
    // Kiểm tra trục X
    if (Math.abs(stepX) > 0.000001) {
        const nextX = finalX + stepX;

        const canMoveX =
            canMoveAgainstHospital(
                nextX,
                finalZ,
                player.position.y,
                PLAYER_RADIUS,
            ) &&
            canMoveAroundBombs(nextX, finalZ);

        if (canMoveX) {
            finalX = nextX;
        } else {
            blockedX = true;
        }
    }

    // Kiểm tra trục Z
    if (Math.abs(stepZ) > 0.000001) {
        const nextZ = finalZ + stepZ;

        const canMoveZ =
            canMoveAgainstHospital(
                finalX,
                nextZ,
                player.position.y,
                PLAYER_RADIUS,
            ) &&
            canMoveAroundBombs(finalX, nextZ);

        if (canMoveZ) {
            finalZ = nextZ;
        } else {
            blockedZ = true;
        }
    }
}

player.position.x = finalX;
player.position.z = finalZ;

// ====================================================
// FIRST PERSON CAMERA - WALK / RUN
// ====================================================

if (firstPerson && headRef.current) {
    const headPosition = headPositionRef.current;
    const forward = cameraForwardRef.current;

    // Cập nhật transform mới nhất của nhân vật.
    player.updateMatrixWorld(true);

    headRef.current.getWorldPosition(headPosition);

    camera.getWorldDirection(forward);
    forward.y = 0;

    if (forward.lengthSq() > 0.0001) {
        forward.normalize();
    } else {
        forward.set(0, 0, -1);
    }

    const CAMERA_OFFSET = 0.3;
    const CAMERA_RADIUS = 0.16;
    const CAMERA_STEP = 0.01;

    const desiredX =
        headPosition.x + forward.x * CAMERA_OFFSET;

    const desiredZ =
        headPosition.z + forward.z * CAMERA_OFFSET;

    let safeX = headPosition.x;
    let safeZ = headPosition.z;

    const distance = Math.hypot(
        desiredX - headPosition.x,
        desiredZ - headPosition.z,
    );

    const steps = Math.max(
        1,
        Math.ceil(distance / CAMERA_STEP),
    );

    const stepX =
        (desiredX - headPosition.x) / steps;

    const stepZ =
        (desiredZ - headPosition.z) / steps;

    for (let i = 0; i < steps; i++) {
        const nextX = safeX + stepX;
        const nextZ = safeZ + stepZ;

        const canPlaceCamera = canMoveAgainstHospital(
            nextX,
            nextZ,
            headPosition.y - 0.9,
            CAMERA_RADIUS,
        );

        if (!canPlaceCamera) {
            break;
        }

        safeX = nextX;
        safeZ = nextZ;
    }

    camera.position.set(
        safeX,
        headPosition.y + 0.04,
        safeZ,
    );
}

// Nếu bị chặn, xóa vận tốc theo trục tương ứng.
// Tránh giữ vận tốc khiến nhân vật chạy tại chỗ.
if (blockedX) {
    velocityX.current = 0;
}

if (blockedZ) {
    velocityZ.current = 0;
}

// ====================================================
// MOVEMENT ANIMATION
// ====================================================

// Nhân vật vẫn chạy animation khi người chơi giữ joystick,
// kể cả lúc bị góc tường chặn hoàn toàn.
const hasMovementInput = strength > 0.08;

const nextMovingBackward =
    hasMovementInput &&
    y > MOVEMENT_DEAD_ZONE &&
    Math.abs(y) >= Math.abs(x);

if (nextMovingBackward !== movingBackwardRef.current) {
    movingBackwardRef.current = nextMovingBackward;
    setMovingBackward(nextMovingBackward);
}

const actualSpeed = Math.hypot(
    velocityX.current,
    velocityZ.current,
);

const movedDistance = Math.hypot(
    player.position.x - startX,
    player.position.z - startZ,
);

const nextMoving = movedDistance > 0.001;
        if (
            nextMoving !==
            isMovingRef.current
        ) {

            isMovingRef.current =
                nextMoving;

            setIsMoving(
                nextMoving
            );

        }

        updateRotation(
    moveX,
    moveZ,
    hasMovementInput,
    delta,
);
        // ====================================================
        // MULTIPLAYER
        // ====================================================

 // ========================================================
// MULTIPLAYER — SYNC MOVEMENT ANIMATION
// ========================================================
syncMovement({
    nextMoving,
    nextMovingBackward,
    actualSpeed,
});
    });
    // ========================================================
    // PLAYER
    // ========================================================
    return (
    <group ref={playerRef}>
        <Player
            headRef={headRef}
                firstPerson={firstPerson}

            hp={hp}
            position={[0, 0, 0]}
            moving={isMoving}
            movingBackward={movingBackward}
            running={
                running &&
                isMoving &&
                !isCrouching
            }
            crouching={isCrouching}
            aiming={
                aiming &&
                weaponType
                    .trim()
                    .toLowerCase()
                    .replace(/[\s-]+/g, "_")
                    .includes("rifle")
            }
            jumpTrigger={jumpTrigger}
            punchTrigger={punchTrigger}
            punchHeld={punchHeld}
            weaponType={weaponType}
        />
    </group>
);
}