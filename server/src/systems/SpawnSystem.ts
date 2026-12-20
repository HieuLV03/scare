
import {
    BattleState,
    PlayerState,
} from "../schema/BattleState.js";

import {
    HospitalCollision,
} from "../../../shared/maps/hospital-collision/index.js";
import {
    HOSPITAL_LAYOUT,
} from "../../../shared/maps/hospital-layout.js";

const MAX_HP = 100;
const MIN_SPAWN_DISTANCE = 1.8;

const PLAYER_RADIUS = 0.35;
const PLAYER_HEIGHT = 1.8;

// Tìm mặt sàn phía dưới vị trí spawn.
const GROUND_SEARCH_HEIGHT = 12;

// Đặt nhân vật hơi cao hơn mặt sàn để tránh xuyên sàn
// do sai số tính toán.
const SPAWN_HEIGHT_OFFSET = 1.5;
const SPAWN_GROUND_OFFSET = 0.02;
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
    // GET VALID SPAWN POSITIONS
    // ==================================================

    private getValidSpawnPositions(): SpawnPosition[] {
        const validSpawns: SpawnPosition[] = [];

        for (const marker of HOSPITAL_LAYOUT.spawns) {
            const x = marker.position.x;
            const z = marker.position.z;

            // Tìm mặt sàn thực tế tại vị trí spawn.
            const groundY = this.collision.getGroundY(
                x,
                z,
                marker.position.y + 0.05,
                GROUND_SEARCH_HEIGHT,
            );

            if (groundY === null || !Number.isFinite(groundY)) {
                console.warn("[SPAWN] No ground found:", {
                    name: marker.name,
                    x,
                    z,
                    markerY: marker.position.y,
                    groundY,
                });

                continue;
            }
// Vị trí kiểm tra va chạm trên mặt sàn.
const groundPosition: SpawnPosition = {
    x,
    y: groundY + SPAWN_GROUND_OFFSET,
    z,
};

// Kiểm tra va chạm tại mặt đất, KHÔNG kiểm tra ở độ cao spawn.
const isValid = this.collision.canMoveTo(
    groundPosition.x,
    groundPosition.z,
    PLAYER_RADIUS,
    groundPosition.y,
    PLAYER_HEIGHT,
);

console.log("[SPAWN] Checking:", {
    name: marker.name,
    groundY,
    groundPosition,
    isValid,
});

if (!isValid) {
    console.warn("[SPAWN] Blocked spawn:", {
        name: marker.name,
        groundPosition,
    });

    continue;
}

// Vị trí xuất hiện thực tế: cao hơn mặt sàn 1.5 đơn vị.
const position: SpawnPosition = {
    x,
    y: groundY + SPAWN_HEIGHT_OFFSET,
    z,
};

validSpawns.push(position);
        }

        if (validSpawns.length === 0) {
            throw new Error(
                "[SPAWN] All hospital spawn positions are blocked or have no ground.",
            );
        }

        return validSpawns;
    }

    // ==================================================
    // SELECT SPAWN
    // ==================================================

    getRandomSpawnPosition(): SpawnPosition {
        const validSpawns = this.getValidSpawnPositions();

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

        console.log("[SPAWN] Selected:", selected);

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

        // Reset toàn bộ vận tốc rơi.
        this.verticalVelocity.set(sessionId, 0);

        player.x = spawn.x;
        player.y = spawn.y;
        player.z = spawn.z;

        player.rotation = 0;
        player.moving = false;

        player.hp = MAX_HP;
        player.alive = true;

        console.log("[SPAWN] Player initialized:", {
            sessionId,
            spawn,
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

        console.log("[SPAWN] Player respawned:", {
            sessionId,
            spawn,
        });
    }

    // ==================================================
    // REMOVE PLAYER
    // ==================================================

    removePlayer(sessionId: string): void {
        this.verticalVelocity.delete(sessionId);
    }
}
