
"use client";

import { useEffect, useRef } from "react";

type Room = {
    send: (type: string, message?: unknown) => void;
} | null;

type UsePlayerActionSyncParams = {
    room: Room;
    isCrouching: boolean;
    jumpTrigger: number;
};

export function usePlayerActionSync({
    room,
    isCrouching,
    jumpTrigger,
}: UsePlayerActionSyncParams) {
    const lastSyncedRoomRef = useRef<Room>(null);
    const lastSentCrouchRef = useRef<boolean | null>(null);
    const lastSentJumpRef = useRef(0);

    useEffect(() => {
        if (!room) {
            lastSyncedRoomRef.current = null;
            lastSentCrouchRef.current = null;
            lastSentJumpRef.current = jumpTrigger;
            return;
        }

        // Phòng mới: đồng bộ trạng thái cúi hiện tại.
        // Không phát lại cú nhảy từ phòng trước.
        if (lastSyncedRoomRef.current !== room) {
            lastSyncedRoomRef.current = room;
            lastSentCrouchRef.current = isCrouching;
            lastSentJumpRef.current = jumpTrigger;

            room.send("crouch", {
                crouching: isCrouching,
            });

            return;
        }

        // Chỉ gửi khi trạng thái cúi thay đổi.
        if (lastSentCrouchRef.current !== isCrouching) {
            room.send("crouch", {
                crouching: isCrouching,
            });

            lastSentCrouchRef.current = isCrouching;
        }

        // Mỗi lần jumpTrigger tăng, gửi một tín hiệu nhảy.
        if (jumpTrigger !== lastSentJumpRef.current) {
            lastSentJumpRef.current = jumpTrigger;
            room.send("jump");
        }
    }, [room, isCrouching, jumpTrigger]);
}
