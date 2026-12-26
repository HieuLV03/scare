
"use client";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import { useScareObjectStore } from "@/stores/scareObject.store";
import { useMultiplayerStore } from "@/stores/multiplayer.store";
import { useBombStore } from "../bomb/bomb.store";

import { Canvas } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { useRouter } from "next/navigation";

import GameWorld from "../GameWorld";
import GameHUD from "../GameHUD/GameHUD";
import VirtualJoystick from "../VirtualJoystick/VirtualJoystick";
import TouchCamera from "../TouchCamera";
import JumpScareOverlay from "../JumpScareOverlay/JumpScareOverlay";

import "./MainGame.css";

// ============================================================
// TYPES
// ============================================================

type Props = {
    roomCode?: string;
};

type MapId = "hospital";

// ============================================================
// ============================================================

export default function MainGame({
    roomCode = "",
}: Props) {
    const router = useRouter();

    const room = useMultiplayerStore(
        (state) => state.room,
    );

    const requestBomb = useBombStore(
        (state) => state.requestBomb,
    );

    const [mapId, setMapId] = useState<MapId>("hospital");
    const [scareTrigger, setScareTrigger] = useState(0);
    const [isLeaving, setIsLeaving] = useState(false);
    const [startGameError, setStartGameError] = useState("");
const [isStartingGame, setIsStartingGame] = useState(false);
const scareTriggeredRef = useRef(false);

const triggerJumpScare = useCallback(() => {
    if (scareTriggeredRef.current) return;

    scareTriggeredRef.current = true;

triggerJumpScare();
}, []);
    const leavingRef = useRef(false);
    const roomRef = useRef(room);

    // ========================================================
    // KEEP CURRENT ROOM REF
    // ========================================================
useEffect(() => {
    roomRef.current = room;

    console.log("[MAIN GAME] Active room:", {
        roomId: room?.roomId ?? null,
        sessionId: room?.sessionId ?? null,
        roomName: room?.name ?? null,
        roomStatus: room?.state?.roomStatus ?? null,
        mapId: room?.state?.mapId ?? null,
        playerCount: room?.state?.players?.size ?? 0,
    });
}, [room]);
    // ========================================================
    // ROOM EVENTS: SCARE OBJECT
    // ========================================================

    useEffect(() => {
        if (!room) return;

        console.log("[ROOM] MainGame connected:", {
            roomId: room.roomId,
            sessionId: room.sessionId,
        });

        const unsubscribeDamaged = room.onMessage(
            "scareObjectDamaged",
            (data: {
                objectId: string;
                attackerId: string;
                damage: number;
                hp: number;
                maxHp: number;
                destroyed: boolean;
            }) => {
                console.log("[SCARE OBJECT] Damaged:", data);

                if (data.objectId !== "scare-object-1") return;

                useScareObjectStore.getState().setHp(data.hp);
            },
        );

   const unsubscribeDestroyed = room.onMessage(
    "scareObjectDestroyed",
    (data: {
        objectId: string;
        attackerId: string;
        hp?: number;
    }) => {
        console.log("[SCARE OBJECT] Destroyed:", data);

        if (data.objectId !== "scare-object-1") return;

        useScareObjectStore.setState({
            hp: 0,
            isDestroyed: true,
            isHit: false,
        });

        setScareTrigger((previous) => previous + 1);
    },
);

        return () => {
            if (typeof unsubscribeDamaged === "function") {
                unsubscribeDamaged();
            }

            if (typeof unsubscribeDestroyed === "function") {
                unsubscribeDestroyed();
            }
        };
    }, [room]);
// ========================================================
// ROOM EVENTS: ALL ZOMBIES KILLED
// ========================================================

useEffect(() => {
    if (!room) return;

    let hasTriggered = false;

    const unsubscribeAllZombiesKilled = room.onMessage(
        "allZombiesKilled",
        (data: {
            totalKilled?: number;
        }) => {
            if (hasTriggered) return;

            hasTriggered = true;

            console.log("[ZOMBIE] ALL ZOMBIES KILLED:", data);

            // Kích hoạt hình ảnh và âm thanh jumpscare
            setScareTrigger((previous) => previous + 1);
        },
    );

    return () => {
        if (typeof unsubscribeAllZombiesKilled === "function") {
            unsubscribeAllZombiesKilled();
        }
    };
}, [room]);
    // ========================================================
    // ROOM EVENTS: MAP
    // ========================================================

// ========================================================
// ROOM EVENTS: MAP
// ========================================================

useEffect(() => {
    if (!room) {
        setMapId("hospital");
        return;
    }

    const updateMapId = () => {
        const serverMapId = room.state?.mapId;

        console.log("[MAP DEBUG]", {
            stateExists: !!room.state,
            serverMapId,
        });

        if (serverMapId === "hospital") {
            setMapId("hospital");
        } else {
            console.warn(
                "[MAP DEBUG] Server mapId chưa hợp lệ:",
                serverMapId,
            );
        }
    };

    updateMapId();

    room.onStateChange(updateMapId);

}, [room]);
// ========================================================
// START BATTLE ROOM
// ========================================================

const handleStartGame = useCallback(() => {
    if (!room) return;

    const currentStatus = room.state?.roomStatus;
    const currentHostId = room.state?.hostId;

    if (currentStatus !== "waiting") {
        setStartGameError("Phòng không còn ở trạng thái chờ.");
        return;
    }

    if (currentHostId !== room.sessionId) {
        setStartGameError("Chỉ chủ phòng mới được bắt đầu.");
        return;
    }

    setStartGameError("");
    setIsStartingGame(true);

    console.log("[MAIN GAME] Sending startGame:", {
        roomId: room.roomId,
        sessionId: room.sessionId,
        hostId: currentHostId,
        roomStatus: currentStatus,
        playerCount: room.state?.players?.size,
    });

    room.send("startGame");
}, [room]);

// ========================================================
// START GAME SERVER RESPONSE
// ========================================================

useEffect(() => {
    if (!room) return;

    const unsubscribeError = room.onMessage(
        "startGameError",
        (data: { message?: string }) => {
            console.error("[MAIN GAME] Start game rejected:", data);

            setIsStartingGame(false);

            setStartGameError(
                data?.message || "Không thể bắt đầu trận đấu.",
            );
        },
    );

    const unsubscribeStarted = room.onMessage(
        "gameStarted",
        (data) => {
            console.log("[MAIN GAME] Game started:", data);

            setIsStartingGame(false);
            setStartGameError("");
        },
    );

    return () => {
        if (typeof unsubscribeError === "function") {
            unsubscribeError();
        }

        if (typeof unsubscribeStarted === "function") {
            unsubscribeStarted();
        }
    };
}, [room]);
    // ========================================================
    // LEAVE GAME
    // ========================================================

    const handleLeaveGame = useCallback(async () => {
        if (leavingRef.current) return;

        leavingRef.current = true;
        setIsLeaving(true);

        console.log("[ROOM] OUT CLICKED");

        const currentRoom = roomRef.current;

        if (!currentRoom) {
            console.warn("[ROOM] No active room");

            const store = useMultiplayerStore.getState();
            store.clearRoom();

            router.replace("/multiplayer");
            return;
        }

        console.log("[ROOM] Leaving:", {
            roomId: currentRoom.roomId,
            sessionId: currentRoom.sessionId,
        });

        try {
            await currentRoom.leave();
            console.log("[ROOM] Colyseus leave completed");
        } catch (error) {
            console.warn("[ROOM] Colyseus leave error:", error);
        }

        // Chỉ xóa room nếu store vẫn giữ đúng room vừa rời.
        const activeRoom = useMultiplayerStore.getState().room;

        if (activeRoom === currentRoom) {
            useMultiplayerStore.getState().clearRoom();
            console.log("[ROOM] Old room cleared");
        }

        router.replace("/multiplayer");
    }, [router]);

    // ========================================================
    // RENDER
    // ========================================================

    return (
        <div className="scare-game">
            {/* 3D GAME */}


<Canvas
    shadows={false}
    dpr={[0.75, 1.25]}
    gl={{
        antialias: false,
        powerPreference: "high-performance",
        alpha: false,
        stencil: false,
    }}
>
    <PerspectiveCamera
        makeDefault
        position={[0, 4, 7]}
        fov={65}
        near={0.1}
        far={80}
    />

    {/* Ánh sáng nền trắng trung tính */}
    <ambientLight
        intensity={0.65}
        color="#ffffff"
    />

    <hemisphereLight
        color="#ffffff"
        groundColor="#888888"
        intensity={0.7}
    />

    <directionalLight
        position={[0, 8, 5]}
        intensity={0.4}
        color="#ffffff"
    />

    {/* Toàn bộ thế giới game */}
    <GameWorld mapId={mapId} />
</Canvas>



            {/* JUMPSCARE */}

            <JumpScareOverlay trigger={scareTrigger} />

            {/* LEAVE GAME */}

            <button
                type="button"
                className="scare-game__out"
                onClick={handleLeaveGame}
                disabled={isLeaving}
            >
                {isLeaving ? "..." : "OUT"}
            </button>

            {/* ROOM CODE */}

            {roomCode && (
                <div className="scare-game__room-code">
                    Mã phòng:
                    <span className="scare-game__room-code-number">
                        {roomCode}
                    </span>
                </div>
            )}

            {/* HUD */}

            <GameHUD />

            {/* MOVEMENT */}

            <VirtualJoystick />

            {/* CAMERA */}

            <TouchCamera />

            {/* BOMB */}

            <button
                type="button"
                className="scare-game__bomb-button"
                aria-label="Đặt bom"
                onPointerDown={(event) => {
                    event.preventDefault();
                    event.stopPropagation();

                    if (event.button !== 0) return;

                    requestBomb();
                }}
            >
                💣
            </button>
        </div>
    );
}
