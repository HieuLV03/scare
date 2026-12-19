
import {
    BattleState,
    PlayerState,
} from "../schema/BattleState.js";

import {
    HospitalCollision,
    type HospitalSpawnPoint,
    type Vec3,
} from "../../../shared/maps/hospital-collision.js";

const MAX_HP = 100;
const MIN_SPAWN_DISTANCE = 4;
const SPAWN_MAX_DROP = 8;

export interface SpawnPosition {
    x: number;
    y: number;
    z: number;
}

interface SpawnSystemOptions {
    state: BattleState;
    collision: HospitalCollision;
    verticalVelocity: Map<string, number>;
    broadcast: (type: string, message: unknown) => void;
}

export class SpawnSystem {
    private readonly state: BattleState;
    private readonly collision: HospitalCollision;
    private readonly verticalVelocity: Map<string, number>;
    private readonly broadcast: (
        type: string,
        message: unknown,
    ) => void;

    constructor(options: SpawnSystemOptions) {
        this.state = options.state;
        this.collision = options.collision;
        this.verticalVelocity = options.verticalVelocity;
        this.broadcast = options.broadcast;
    }

    // ==================================================
    // GET PROCEDURAL SPAWN POSITIONS
    // ==================================================

    getRandomSpawnPosition(): SpawnPosition {
        console.log(
            "========== PROCEDURAL SPAWN SYSTEM V2 ==========",
        );

        const spawnPoints: HospitalSpawnPoint[] =
            this.collision.getSpawnPoints();

        console.log("[SPAWN] Procedural spawn points:", {
            count: spawnPoints.length,
            points: spawnPoints,
        });

        if (spawnPoints.length === 0) {
            throw new Error(
                "[SPAWN] HOSPITAL_LAYOUT.spawns is empty. " +
                "Check the backend procedural hospital layout.",
            );
        }

        const validSpawns: SpawnPosition[] = [];

        for (const marker of spawnPoints) {
            const position: Vec3 | null =
                this.collision.getSpawnGroundPosition(
                    marker,
                    SPAWN_MAX_DROP,
                );

            if (!position) {
                console.warn(
                    "[SPAWN] Invalid procedural spawn:",
                    marker,
                );
                continue;
            }

            validSpawns.push({
                x: position.x,
                y: position.y,
                z: position.z,
            });
        }

        if (validSpawns.length === 0) {
            throw new Error(
                "[SPAWN] No valid procedural spawn positions. " +
                "Check hospital-layout.ts and wall collisions.",
            );
        }

        // Ưu tiên spawn cách xa người chơi đang sống.
        const safeSpawns = validSpawns.filter((spawn) => {
            for (const player of this.state.players.values()) {
                if (!player.alive) continue;

                const dx = spawn.x - player.x;
                const dz = spawn.z - player.z;

                if (
                    Math.hypot(dx, dz) <
                    MIN_SPAWN_DISTANCE
                ) {
                    return false;
                }
            }

            return true;
        });

        const candidates =
            safeSpawns.length > 0
                ? safeSpawns
                : validSpawns;

        const selected =
            candidates[
                Math.floor(Math.random() * candidates.length)
            ];

        console.log("[SPAWN] Selected procedural position:", {
            ...selected,
            availableSpawns: validSpawns.length,
            safeSpawns: safeSpawns.length,
        });

        return { ...selected };
    }

    // ==================================================
    // INITIALIZE PLAYER
    // ==================================================

    initializePlayer(
        player: PlayerState,
        sessionId: string,
    ): SpawnPosition {
        const spawn = this.getRandomSpawnPosition();

        this.verticalVelocity.set(sessionId, 0);

        player.x = spawn.x;
        player.y = spawn.y;
        player.z = spawn.z;

        player.rotation = 0;
        player.moving = false;

        player.hp = MAX_HP;
        player.alive = true;

        console.log("[SPAWN] Player initialized:", {
            player: player.name,
            sessionId,
            ...spawn,
        });

        return spawn;
    }

    // ==================================================
    // RESPAWN PLAYER
    // ==================================================

    respawnPlayer(sessionId: string): void {
        const player = this.state.players.get(sessionId);

        if (!player || this.state.gameOver) return;

        const spawn = this.getRandomSpawnPosition();

        this.verticalVelocity.set(sessionId, 0);

        player.x = spawn.x;
        player.y = spawn.y;
        player.z = spawn.z;

        player.rotation = 0;
        player.hp = MAX_HP;
        player.alive = true;
        player.moving = false;

        this.broadcast("playerRespawned", {
            playerId: sessionId,
            x: player.x,
            y: player.y,
            z: player.z,
            rotation: player.rotation,
            hp: player.hp,
            alive: player.alive,
        });

        console.log("[RESPAWN] Completed:", {
            player: player.name,
            sessionId,
            ...spawn,
        });
    }

    // ==================================================
    // REMOVE PLAYER
    // ==================================================

    removePlayer(sessionId: string): void {
        this.verticalVelocity.delete(sessionId);
    }
}
