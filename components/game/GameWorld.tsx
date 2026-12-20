
"use client";

import { useRef } from "react";
import type { Group } from "three";

import WeaponController from "./weapons/WeaponController";
import ScareObject from "./ScareObject";
import BulletEffects from "../game/effects/BulletEffects/BulletEffects";
import MapRenderer from "./maps/MapRenderer";
import Zombie from "./Zombie/Zombie";

import CameraController from "./camera/CameraController";
import LocalPlayerController from "./player/LocalPlayerController";
import RemotePlayers from "./multiplayer/RemotePlayers";
import BombController from "./bomb/BombController";

interface GameWorldProps {
    mapId?: "hospital";
}

export default function GameWorld({
    mapId = "hospital",
}: GameWorldProps) {
    const playerRef = useRef<Group>(null);

    return (
        <group name="GameWorld">

            {/* WORLD MAP */}
            <MapRenderer mapId={mapId} />

            {/* WORLD OBJECTS */}
            <ScareObject />

            {/* PLAYER WEAPONS */}
            <WeaponController playerRef={playerRef} />

            {/* ENEMIES */}
            <Zombie />

            {/* CAMERA */}
            <CameraController target={playerRef} />

            {/* LOCAL PLAYER */}
            <LocalPlayerController playerRef={playerRef} />

            {/* GAME SYSTEMS */}
            <BombController playerRef={playerRef} />

            {/* MULTIPLAYER */}
            <RemotePlayers />

            {/* EFFECTS */}
            <BulletEffects />

        </group>
    );
}
