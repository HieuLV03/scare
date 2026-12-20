
"use client";

import { useEffect } from "react";
import type {
    MutableRefObject,
    RefObject,
    Dispatch,
    SetStateAction,
} from "react";
import type { Group } from "three";
import { getStateCallbacks } from "@colyseus/sdk";

type UsePlayerNetworkParams = {
    room: any;
    playerRef: RefObject<Group | null>;

    setPlayerName: Dispatch<SetStateAction<string>>;
    setHp: Dispatch<SetStateAction<number>>;
    setWeapon1: Dispatch<SetStateAction<string>>;
    setWeapon2: Dispatch<SetStateAction<string>>;
    setEquippedSlot: Dispatch<SetStateAction<number>>;
    setIsDead: Dispatch<SetStateAction<boolean>>;
    setIsMoving: Dispatch<SetStateAction<boolean>>;

    previousHpRef: MutableRefObject<number>;
    lastServerAlive: MutableRefObject<boolean | null>;
    serverYRef: MutableRefObject<number>;

    velocityX: MutableRefObject<number>;
    velocityZ: MutableRefObject<number>;
    isMovingRef: MutableRefObject<boolean>;

    bombEscape: MutableRefObject<Set<string>>;

    resetPositionFromServer: (serverPlayer: any) => void;
};

export function usePlayerNetwork({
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
}: UsePlayerNetworkParams) {
    useEffect(() => {
   if (!room) {
    setWeapon1("");
    setWeapon2("");
    setEquippedSlot(0);
    setPlayerName("Player");
    setIsDead(false);

    serverYRef.current = 0;

    lastServerAlive.current = null;

    velocityX.current = 0;
    velocityZ.current = 0;

    isMovingRef.current = false;
    setIsMoving(false);

    bombEscape.current.clear();

    return;

        }

        console.log("========================================");
        console.log("[PLAYER] 🔄 NEW ROOM");
        console.log("[PLAYER] roomId:", room.roomId);
        console.log("[PLAYER] sessionId:", room.sessionId);

        setWeapon1("");
        setWeapon2("");
        setEquippedSlot(0);
        setPlayerName("Player");
        setIsDead(false);

        lastServerAlive.current = null;
        velocityX.current = 0;
        velocityZ.current = 0;
        isMovingRef.current = false;
        setIsMoving(false);
        bombEscape.current.clear();

        const playersMap = room.state?.players;

        if (!playersMap) {
            console.warn(
                "[PLAYER] ❌ players map not ready",
            );
            return;
        }

        const $ = getStateCallbacks(room);

        let playerUnsubscribe:
            | (() => void)
            | undefined;

        const bindLocalPlayer = (
            serverPlayer: any,
        ) => {
            if (!serverPlayer) {
                console.warn(
                    "[PLAYER] ❌ Local player is null",
                );
                return;
            }

            console.log(
                "[PLAYER] ✅ Local player bound:",
                {
                    roomId: room.roomId,
                    sessionId: room.sessionId,
                    id: serverPlayer.id,
                    name: serverPlayer.name,
                    hp: serverPlayer.hp,
                    alive: serverPlayer.alive,
                    x: serverPlayer.x,
                    y: serverPlayer.y,
                    z: serverPlayer.z,
                    rotation: serverPlayer.rotation,
                },
            );

            // NAME / HP / WEAPON
            setPlayerName(
                serverPlayer.name || "Player",
            );

            const initialHp = Number(
                serverPlayer.hp ?? 100,
            );

            setHp(initialHp);
            previousHpRef.current = initialHp;

            setWeapon1(serverPlayer.weapon1 || "");
            setWeapon2(serverPlayer.weapon2 || "");

            setEquippedSlot(
                Number(serverPlayer.equippedSlot || 0),
            );

            // ALIVE
            const alive =
                serverPlayer.alive !== false;

            setIsDead(!alive);

       // INITIAL POSITION
if (lastServerAlive.current === null) {
    lastServerAlive.current = alive;
}

// Luôn đồng bộ vị trí server khi bind local player
if (alive) {
    resetPositionFromServer(serverPlayer);

    console.log("[PLAYER] 📍 Initial spawn synced:", {
        x: serverPlayer.x,
        y: serverPlayer.y,
        z: serverPlayer.z,
    });
}
            // REMOVE OLD LISTENER
            playerUnsubscribe?.();

            // LISTEN PLAYER CHANGES
            playerUnsubscribe = $(
                serverPlayer,
            ).onChange(() => {
                setPlayerName(
                    serverPlayer.name || "Player",
                );

                const nextHp = Number(
                    serverPlayer.hp ?? 100,
                );

                const previousHp =
                    previousHpRef.current;

                if (nextHp < previousHp) {
                    console.log(
                        "[HIT] Local player bị mất HP:",
                        {
                            previousHp,
                            nextHp,
                        },
                    );
                }

                previousHpRef.current = nextHp;
                setHp(nextHp);

                // WEAPON STATE
                setWeapon1(serverPlayer.weapon1 || "");
                setWeapon2(serverPlayer.weapon2 || "");

                setEquippedSlot(
                    Number(serverPlayer.equippedSlot || 0),
                );

                // SERVER Y
                const serverY = Number(serverPlayer.y);

                if (Number.isFinite(serverY)) {
                    serverYRef.current = serverY;
                }

                // ALIVE STATE
                const currentAlive =
                    serverPlayer.alive !== false;

                const previousAlive =
                    lastServerAlive.current;

                lastServerAlive.current =
                    currentAlive;

                // DEAD
                if (!currentAlive) {
                    setIsDead(true);

                    velocityX.current = 0;
                    velocityZ.current = 0;

                    if (isMovingRef.current) {
                        isMovingRef.current = false;
                        setIsMoving(false);
                    }

                    console.log(
                        "[PLAYER] 💀 Local player died",
                    );

                    return;
                }

                // RESPAWN
                if (
                    previousAlive === false &&
                    currentAlive === true
                ) {
                    console.log(
                        "[PLAYER] ❤️ Local player respawned",
                    );

                    resetPositionFromServer(serverPlayer);
                }

                setIsDead(false);
            });
        };

        // FIND LOCAL PLAYER
        const findLocalPlayer = () => {
            const localPlayer = playersMap.get(
                room.sessionId,
            );

            if (!localPlayer) {
                return false;
            }

            console.log(
                "[PLAYER] 🎯 Found local player:",
                {
                    roomId: room.roomId,
                    sessionId: room.sessionId,
                    id: localPlayer.id,
                    name: localPlayer.name,
                    hp: localPlayer.hp,
                    alive: localPlayer.alive,
                },
            );

            bindLocalPlayer(localPlayer);

            return true;
        };

        if (!findLocalPlayer()) {
            console.log(
                "[PLAYER] ⏳ Waiting for local player...",
            );
        }

        // PLAYER ADDED
        const removeAddListener = $(
            playersMap,
        ).onAdd(
            (serverPlayer: any, playerId: string) => {
                console.log(
                    "[PLAYER] ➕ Player added:",
                    {
                        roomId: room.roomId,
                        playerId,
                        localSession: room.sessionId,
                    },
                );

                if (playerId !== room.sessionId) {
                    return;
                }

                bindLocalPlayer(serverPlayer);
            },
        );

        // CLEANUP
        return () => {
            console.log(
                "[PLAYER] 🧹 Cleaning room listeners:",
                {
                    roomId: room.roomId,
                    sessionId: room.sessionId,
                },
            );

            playerUnsubscribe?.();
            removeAddListener?.();

            bombEscape.current.clear();
            lastServerAlive.current = null;
            isMovingRef.current = false;
        };
    }, [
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
    ]);
}
