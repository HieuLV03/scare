
"use client";

import type { PlayerAppearance } from "./types";
import { usePunchStore } from "@/stores/punch.store";
import type { RefObject } from "react";
import type { Bone } from "three";

import Character3D from "./Character3D";
import { DEFAULT_APPEARANCE } from "./player.config";

// ============================================================
// TYPES
// ============================================================

type Props = {
    position?: [number, number, number];
    rotation?: number;
    hp?: number;
headRef?: RefObject<Bone | null>;
    appearance?: PlayerAppearance;
    firstPerson?: boolean; // THÊM DÒNG NÀY

    moving?: boolean;
    movingBackward?: boolean;
    aiming?: boolean;
    running?: boolean;
    crouching?: boolean;

    jumpTrigger?: number;
    punchTrigger?: number;
    punchHeld?: boolean;
    hitTrigger?: number;
    weaponType?: string;
};

// ============================================================
// PLAYER
// ============================================================

export default function Player({
    position = [0, 0, 0],
    rotation = 0,
    hp = 100,
    appearance = DEFAULT_APPEARANCE,
        firstPerson = false, // THÊM DÒNG NÀY

    moving = false,
    movingBackward = false,
    running = false,
    crouching = false,
    jumpTrigger = 0,
    punchHeld = false,
    headRef,
    weaponType = "",
    aiming = false,
    punchTrigger: remotePunchTrigger,
    hitTrigger = 0,
}: Props) {
    const localPunchTrigger = usePunchStore(
        (state) => state.punchTrigger,
    );

    const punchTrigger =
        remotePunchTrigger ?? localPunchTrigger;

    return (
        <group position={position}>
            <group rotation={[0, rotation, 0]}>
                <Character3D
                        headRef={headRef}
    firstPerson={firstPerson} // THÊM DÒNG NÀY

                    hp={hp}
                    moving={moving}
                    movingBackward={movingBackward}
                    running={running && !crouching}
                    crouching={crouching}
                    aiming={aiming}
                    jumpTrigger={jumpTrigger}
                    punchTrigger={punchTrigger}
                    punchHeld={punchHeld}
                    hitTrigger={hitTrigger}
                    weaponType={weaponType}
                />
            </group>
        </group>
    );
}
