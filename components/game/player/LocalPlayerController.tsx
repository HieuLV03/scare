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
    scene,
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

  const resetPositionFromServer = useCallback((
    serverPlayer: any
) => {

        const player =
            playerRef.current;


        if (
            !player ||
            !serverPlayer
        ) {
            return;
        }

        const x =
            Number(
                serverPlayer.x ?? 0
            );

        const y =
            Number(
                serverPlayer.y ?? 0
            );

        const z =
            Number(
                serverPlayer.z ?? 0
            );

        const rotation =
            Number(
                serverPlayer.rotation ?? 0
            );


        // ====================================================
        // RESET POSITION
        // ====================================================

        player.position.set(
            x,
            y,
            z
        );

serverYRef.current = y;
        // ====================================================
        // RESET ROTATION
        // ====================================================

        player.rotation.y =
            rotation;

targetRotation.current = rotation;
        // ====================================================
        // RESET MOVEMENT
        // ====================================================

        velocityX.current =
            0;

        velocityZ.current =
            0;


        // ====================================================
        // RESET CHARACTER ANIMATION
        // ====================================================

        isMovingRef.current =
            false;

        setIsMoving(
            false
        );


        // ====================================================
        // RESET BOMB ESCAPE
        // ====================================================

        bombEscape.current.clear();


        console.log(
            "[PLAYER] 📍 Local position synced:",
            {
                x,
                y,
                z,
                rotation,
            }
        );

}, [playerRef, setIsMoving]);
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

if (firstPerson && headRef.current) {
    const headPosition = headPositionRef.current;
    const forward = cameraForwardRef.current;

    // Lấy vị trí đầu nhân vật.
    headRef.current.getWorldPosition(headPosition);

    // Lấy hướng camera nhưng chỉ giữ hướng ngang.
    // Không lấy thành phần Y để tránh camera bị đẩy
    // xuống ngực khi người chơi nhìn xuống.
    camera.getWorldDirection(forward);

    forward.y = 0;

    // Chỉ cập nhật hướng ngang khi vector hợp lệ.
    if (forward.lengthSq() > 0.0001) {
        forward.normalize();
    }

    // Đặt camera phía trước đầu nhân vật.
    camera.position.set(
        headPosition.x + forward.x * 0.3,
        headPosition.y + 0.04,
        headPosition.z + forward.z * 0.3
    );
}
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

const PLAYER_RADIUS = 0.35;

const currentZ = player.position.z;

// Kiểm tra X riêng để nhân vật có thể trượt dọc tường.
if (
    Math.abs(dx) > 0.0001 &&
    canMoveAgainstHospital(
        targetX,
        currentZ,
        player.position.y,
        PLAYER_RADIUS,
    ) &&
    canMoveAroundBombs(targetX, currentZ)
) {
    player.position.x = targetX;
}

// Kiểm tra Z sau khi xử lý X.
if (
    Math.abs(dz) > 0.0001 &&
    canMoveAgainstHospital(
        player.position.x,
        targetZ,
        player.position.y,
        PLAYER_RADIUS,
    ) &&
    canMoveAroundBombs(player.position.x, targetZ)
) {
    player.position.z = targetZ;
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

const nextMoving = hasMovementInput || actualSpeed > 0.1;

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