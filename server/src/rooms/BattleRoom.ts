
import {
    Client,
    Room,
    type RoomOptions,
} from "colyseus";

import {
    HospitalCollision,
} from "../../../shared/maps/hospital-collision/index.js";

import {
    BattleState,
    PlayerState,
    DoorState,
} from "../schema/BattleState.js";

import {
    HOSPITAL_DOORS,
} from "../../../shared/maps/hospital-layout.js";
import {
    ZombieSystem,
} from "../systems/ZombieSystem.js";

import {
    WeaponPickupSystem,
} from "../systems/WeaponPickupSystem.js";

import {
    SpawnSystem,
} from "../systems/SpawnSystem.js";

import {
    PlayerPhysicsSystem,
} from "../systems/PlayerPhysicsSystem.js";

import {
    MovementSystem,
} from "../systems/MovementSystem.js";

import {
    CombatSystem,
} from "../systems/CombatSystem.js";

import {
    BombSystem,
} from "../systems/BombSystem.js";

import {
    isMapId,
    type MapId,
} from "../maps/map.config.js";

const MATCH_DURATION = 300;
interface BattleJoinCredential {
    lobbySessionId: string;
    isHost: boolean;
}

interface BattleRoomOptions extends RoomOptions {
    mapId?: string;
    roomCode?: string;
    name?: string;

    expectedPlayerCount?: number;
    joinCredentials?: Record<string, BattleJoinCredential>;
    hostJoinToken?: string;

    battleJoinToken?: string;
}

function generateRoomCode(): string {
    return String(
        Math.floor(100000 + Math.random() * 900000),
    );
}

export class BattleRoom extends Room<BattleRoomOptions> {
    maxClients = 10;
    state = new BattleState();

    private hostSessionId: string | null = null;
    private expectedPlayerCount = 0;
private startingGame = false;
private joinCredentials = new Map<
    string,
    BattleJoinCredential
>();

private usedJoinTokens = new Set<string>();

private hostJoinToken = "";
    private hospitalCollision: HospitalCollision | null = null;
    private verticalVelocity = new Map<string, number>();

    private mapId: MapId = "hospital";

    private zombieSystem: ZombieSystem | null = null;
    private zombiesInitialized = false;
    private weaponPickupSystem: WeaponPickupSystem | null = null;
    private spawnSystem: SpawnSystem | null = null;
    private physicsSystem: PlayerPhysicsSystem | null = null;
    private movementSystem: MovementSystem | null = null;
    private combatSystem: CombatSystem | null = null;
    private bombSystem: BombSystem | null = null;

    private matchTimer: { clear(): void } | null = null;

    async onCreate(options: BattleRoomOptions): Promise<void> {
        console.log("[BattleRoom] Creating room...");
// ============================================================
// RECEIVE LOBBY AUTHENTICATION DATA
// ============================================================

this.expectedPlayerCount = Math.max(
    1,
    Math.min(
        10,
        Number(options.expectedPlayerCount) || 1,
    ),
);

this.hostJoinToken =
    typeof options.hostJoinToken === "string"
        ? options.hostJoinToken
        : "";

this.joinCredentials.clear();

if (options.joinCredentials) {
    for (const [token, credential] of Object.entries(
        options.joinCredentials,
    )) {
        if (
            typeof token === "string" &&
            token.length > 0 &&
            credential &&
            typeof credential.lobbySessionId === "string"
        ) {
            this.joinCredentials.set(token, credential);
        }
    }
}

console.log("[BattleRoom] Authentication configured:", {
    roomId: this.roomId,
    expectedPlayerCount: this.expectedPlayerCount,
    credentialCount: this.joinCredentials.size,
    hasHostJoinToken: Boolean(this.hostJoinToken),
});
      this.mapId = isMapId(options.mapId)
    ? options.mapId
    : "hospital";

// Đồng bộ mapId vào schema để client nhận được.
this.state.mapId = this.mapId;
this.state.gameOver = false;
this.state.roomStatus = "waiting";
this.state.hostId = "";
this.state.timeRemaining = MATCH_DURATION;
        
        // Load collision exactly once.
        this.hospitalCollision = await HospitalCollision.load();

        const collision = this.hospitalCollision;

        // ============================================================
// KHỞI TẠO TRẠNG THÁI CỬA BỆNH VIỆN
// ============================================================

if (this.mapId === "hospital") {
    for (const config of HOSPITAL_DOORS) {
        const door = new DoorState();

        door.id = config.id;

        door.x = config.x;
        door.y = config.y;
        door.z = config.z;

        door.open = false;

        // Các trường phục vụ tương thích schema bản đồ cũ.
        door.cellX = 0;
        door.cellZ = 0;
        door.axis = "x";
        door.floor = 0;

        this.state.doors.set(door.id, door);
    }

console.log("[DOOR SERVER DEBUG]", {
    roomId: this.roomId,
    mapId: this.state.mapId,
    configCount: HOSPITAL_DOORS.length,
    schemaCount: this.state.doors.size,
    keys: Array.from(this.state.doors.keys()),
    stateIsBattleState: this.state instanceof BattleState,
});
}

        console.log("[BattleRoom] Map:", this.mapId);

        // Spawn and respawn.
        this.spawnSystem = new SpawnSystem({
            state: this.state,
            collision,
            verticalVelocity: this.verticalVelocity,
            broadcast: (type, message) => {
                this.broadcast(type, message);
            },
        });

        // Player physics.
        this.physicsSystem = new PlayerPhysicsSystem({
            state: this.state,
            collision,
            verticalVelocity: this.verticalVelocity,
        });

        // Zombie hoạt động ngay khi có người chơi trong phòng,
// không cần chờ Start Game.

        // Movement and collision.
        this.movementSystem = new MovementSystem({
            state: this.state,
            collision,
        });

        // Combat.
        this.combatSystem = new CombatSystem({
            state: this.state,
            collision,
            broadcast: (type, message) => {
                this.broadcast(type, message);
            },
            respawnPlayer: (sessionId) => {
                this.spawnSystem?.respawnPlayer(sessionId);
            },
            setTimeout: (callback, ms) => {
                return this.clock.setTimeout(callback, ms);
            },
        });

        // Bombs.
        this.bombSystem = new BombSystem({
            state: this.state,
            broadcast: (type, message) => {
                this.broadcast(type, message);
            },
            setInterval: (callback, ms) => {
                const timer = this.clock.setInterval(callback, ms);

                return {
                    clear: () => timer.clear(),
                };
            },
            setTimeout: (callback, ms) => {
                return this.clock.setTimeout(callback, ms);
            },
            respawnPlayer: (sessionId) => {
                this.spawnSystem?.respawnPlayer(sessionId);
            },
        });

      
        // Weapon pickups.
        this.weaponPickupSystem = new WeaponPickupSystem({
            state: this.state,
            collision,
            broadcast: (type, message) => {
                this.broadcast(type, message);
            },
        });

        // Tạo súng ngay khi phòng được khởi tạo,
        // không đợi client gửi startGame.
        console.log("[WEAPON] Bắt đầu khởi tạo súng", {
            roomId: this.roomId,
            mapId: this.mapId,
            roomStatus: this.state.roomStatus,
        });

        try {
            this.weaponPickupSystem.initialize();

            console.log("[WEAPON] Kết quả khởi tạo súng", {
                roomId: this.roomId,
                mapId: this.mapId,
                pickupCount: this.state.weaponPickups.size,
                pickups: Array.from(
                    this.state.weaponPickups.values(),
                ).map((pickup) => ({
                    id: pickup.id,
                    weaponType: pickup.weaponType,
                    available: pickup.available,
                    x: pickup.x,
                    y: pickup.y,
                    z: pickup.z,
                })),
            });
        } catch (error) {
            console.error("[WEAPON] Khởi tạo súng thất bại", error);
        }

        // Zombies.
        this.zombieSystem = new ZombieSystem({
            state: this.state,
            hospitalCollision: collision,
            respawnPlayer: (sessionId: string) => {
                this.spawnSystem?.respawnPlayer(sessionId);
            },
            broadcast: (type: string, message: unknown) => {
                this.broadcast(type, message);
            },
            setTimeout: (callback: () => void, ms: number) => {
                return this.clock.setTimeout(callback, ms);
            },
        });

this.clock.setInterval(() => {
    if (this.state.roomStatus !== "playing") return;
    if (this.state.gameOver) return;

    this.zombieSystem?.update(this.state.gameOver);
}, 100);

        // Room code.
        const roomCode =
            typeof options.roomCode === "string" &&
            /^\d{6}$/.test(options.roomCode)
                ? options.roomCode
                : generateRoomCode();

        this.state.roomCode = roomCode;

        await this.setMetadata({
            roomCode,
            mapId: this.mapId,
        });

        // Register client messages.
        this.registerMessages();

       this.matchTimer = this.clock.setInterval(() => {
    if (this.state.roomStatus !== "playing") return;

    if (this.state.gameOver) {
        this.matchTimer?.clear();
        this.matchTimer = null;
        return;
    }

    this.state.timeRemaining = Math.max(
        0,
        this.state.timeRemaining - 1,
    );

    if (this.state.timeRemaining <= 0) {
        this.state.gameOver = true;
        this.state.roomStatus = "finished";

        this.broadcast("gameOver", {
            reason: "time",
        });

        this.matchTimer?.clear();
        this.matchTimer = null;
    }
}, 1000);
console.log("[DOOR FINAL SERVER DEBUG]", {
    roomId: this.roomId,
    doorCount: this.state.doors.size,
    doors: Array.from(this.state.doors.entries()).map(
        ([id, door]) => ({
            id,
            open: door.open,
            x: door.x,
            y: door.y,
            z: door.z,
        }),
    ),
});
        console.log(
            "[BattleRoom] Ready:",
            roomCode,
            "map:",
            this.mapId,
        );
    }

    // ============================================================
// AUTO START GAME WHEN ALL PLAYERS HAVE JOINED
// ============================================================

private async tryStartGame(): Promise<void> {
    if (this.startingGame) return;

    if (this.state.roomStatus !== "waiting") return;

    const playerCount = this.state.players.size;
    const zombieCount = this.state.zombies.size;

    console.log("[AUTO START] Checking:", {
        roomId: this.roomId,
        playerCount,
        expectedPlayerCount: this.expectedPlayerCount,
        zombiesInitialized: this.zombiesInitialized,
        zombieCount,
        roomStatus: this.state.roomStatus,
    });

    // Phải có đủ người chơi.
    if (playerCount !== this.expectedPlayerCount) {
        return;
    }

    // Phải khởi tạo Zombie thành công.
    if (
        !this.zombiesInitialized ||
        !this.zombieSystem ||
        zombieCount <= 0
    ) {
        console.error("[AUTO START] Zombie chưa sẵn sàng.");
        return;
    }

    this.startingGame = true;

    try {
        this.state.gameOver = false;
        this.state.timeRemaining = MATCH_DURATION;

        // Chuyển trạng thái ngay lập tức.
        this.state.roomStatus = "playing";

        await this.setMetadata({
            roomCode: this.state.roomCode,
            mapId: this.mapId,
            roomStatus: "playing",
        });

        this.broadcast("gameStarted", {
            roomCode: this.state.roomCode,
            mapId: this.mapId,
            timeRemaining: this.state.timeRemaining,
        });

        console.log("[BattleRoom] AUTO GAME STARTED:", {
            roomId: this.roomId,
            hostId: this.hostSessionId,
            playerCount,
            zombieCount,
            roomStatus: this.state.roomStatus,
        });
    } catch (error) {
        console.error("[AUTO START] Failed:", error);

        this.state.roomStatus = "waiting";
        this.startingGame = false;
    }
}
    private registerMessages(): void {


    // ============================================================
    // INTERACT WITH HOSPITAL DOOR
    // ============================================================



this.onMessage(
    "interactDoor",
    (client, message: { doorId?: string }) => {
        const doorId = String(message?.doorId ?? "");

        console.log("[DOOR SERVER] REQUEST RECEIVED", {
            roomId: this.roomId,
            sessionId: client.sessionId,
            doorId,
            roomStatus: this.state.roomStatus,
            mapId: this.mapId,
        });

        const respond = (result: Record<string, unknown>) => {
            try {
                client.send("doorInteractResult", {
                    doorId,
                    ...result,
                });

                console.log("[DOOR SERVER] RESPONSE SENT", {
                    roomId: this.roomId,
                    sessionId: client.sessionId,
                    doorId,
                    ...result,
                });
            } catch (sendError) {
                console.error(
                    "[DOOR SERVER] RESPONSE SEND FAILED",
                    sendError,
                );
            }
        };

        const reject = (
            reason: string,
            extra: Record<string, unknown> = {},
        ) => {
            console.warn("[DOOR SERVER] REJECT", {
                roomId: this.roomId,
                sessionId: client.sessionId,
                doorId,
                reason,
                ...extra,
            });

            respond({
                success: false,
                reason,
                ...extra,
            });
        };

        try {
            // 1. Kiểm tra bản đồ.
            if (this.mapId !== "hospital") {
                reject("not_hospital");
                return;
            }

            // 2. Kiểm tra trạng thái trận đấu.
            if (this.state.roomStatus !== "playing") {
                reject("game_not_playing", {
                    roomStatus: this.state.roomStatus,
                });
                return;
            }

            if (this.state.gameOver) {
                reject("game_over");
                return;
            }

            // 3. Kiểm tra ID cửa.
            const config = HOSPITAL_DOORS.find(
                item => item.id === doorId,
            );

            if (!config) {
                reject("invalid_door_id");
                return;
            }

            // 4. Kiểm tra người chơi.
            const player = this.state.players.get(
                client.sessionId,
            );

            if (!player || !player.alive) {
                reject("invalid_player", {
                    playerFound: Boolean(player),
                    alive: player?.alive ?? false,
                });
                return;
            }

            // 5. Kiểm tra cửa trong Schema.
            const door = this.state.doors.get(doorId);

            if (!door) {
                reject("schema_door_missing", {
                    doorKeys: Array.from(
                        this.state.doors.keys(),
                    ),
                });
                return;
            }

            // 6. Kiểm tra khoảng cách.
            const distance = Math.hypot(
                Number(player.x) - config.x,
                Number(player.z) - config.z,
            );

            console.log("[DOOR SERVER] VALIDATION", {
                doorId,
                distance,
                playerPosition: {
                    x: player.x,
                    y: player.y,
                    z: player.z,
                },
                doorPosition: {
                    x: config.x,
                    y: config.y,
                    z: config.z,
                },
            });

            if (distance > 2.5) {
                reject("too_far", { distance });
                return;
            }

            // 7. Kiểm tra Collision.
            if (!this.hospitalCollision) {
                reject("collision_unavailable");
                return;
            }

            // 8. Thay đổi trạng thái cửa.
            const nextOpen = !door.open;

            const collisionUpdated =
                this.hospitalCollision.setDoorOpen(
                    doorId,
                    nextOpen,
                );

            console.log("[DOOR SERVER] COLLISION RESULT", {
                doorId,
                nextOpen,
                collisionUpdated,
            });

            if (!collisionUpdated) {
                reject("collision_update_failed");
                return;
            }

            // 9. Cập nhật Schema.
            door.open = nextOpen;

            // 10. Thông báo cho tất cả người chơi.
            this.broadcast("doorStateChanged", {
                doorId,
                open: nextOpen,
            });

            // 11. Phản hồi cho người vừa tương tác.
            respond({
                success: true,
                open: nextOpen,
            });

            console.log("[DOOR SERVER] SUCCESS", {
                roomId: this.roomId,
                doorId,
                open: nextOpen,
            });

        } catch (error) {
            console.error(
                "[DOOR SERVER] HANDLER EXCEPTION",
                {
                    roomId: this.roomId,
                    sessionId: client.sessionId,
                    doorId,
                    error,
                },
            );

            reject("server_exception", {
                error: error instanceof Error
                    ? error.message
                    : String(error),
            });
        }
    },
);


    // Giữ nguyên các handler startGame, aiming,
    // crouch, jump, pickupWeapon, attack, move...


        this.onMessage("aiming", (client, message) => {
        const player = this.state.players.get(client.sessionId);

        if (!player || !player.alive || this.state.gameOver) {
            return;
        }

        player.aiming = message?.aiming === true;
    });

    this.onMessage("crouch", (client, message) => {
    const player = this.state.players.get(client.sessionId);
    if (!player || !player.alive || this.state.gameOver) return;

    player.crouching = message?.crouching === true;
});

this.onMessage("jump", (client) => {
    const player = this.state.players.get(client.sessionId);
    if (!player || !player.alive || this.state.gameOver) return;

    player.jumpTrigger += 1;
});

        this.onMessage("pickupWeapon", (client) => {
            this.weaponPickupSystem?.handlePickup(
                client.sessionId,
            );
        });

        this.onMessage("switchWeapon", (client, message) => {
            if (this.state.gameOver) return;

            const player = this.state.players.get(client.sessionId);

            if (!player || !player.alive) return;

            const slot = Number(message?.slot);

            if (![0, 1, 2].includes(slot)) return;

if (slot === 1 && !player.weapon1) return;
if (slot === 2 && !player.weapon2) return;

player.equippedSlot = slot;


        });

     this.onMessage("attack", (client, message) => {
    const player = this.state.players.get(client.sessionId);

    console.log("[BattleRoom] ATTACK RECEIVED", {
        sessionId: client.sessionId,
        action: message?.action,
        weapon1: player?.weapon1,
        weapon2: player?.weapon2,
        equippedSlot: player?.equippedSlot,
        alive: player?.alive,
        gameOver: this.state.gameOver,
    });

    this.combatSystem?.handleAttack(
        client.sessionId,
        message,
    );
});

        this.onMessage("move", (client, message) => {
            this.movementSystem?.handleMove(
                client.sessionId,
                message,
                this.state.gameOver,
            );
        });

        this.onMessage("plantBomb", (client) => {
            this.bombSystem?.plantBomb(client.sessionId);
        });
    }
onJoin(client: Client, options: BattleRoomOptions): void {
    // Không nhận người chơi sau khi trận bắt đầu.
    if (this.state.roomStatus !== "waiting") {
        throw new Error(
            "Trận đấu đã bắt đầu, không thể tham gia.",
        );
    }

    // Kiểm tra số người được phép tham gia.
    if (
        this.state.players.size >= this.expectedPlayerCount
    ) {
        throw new Error(
            "BattleRoom đã đủ số người chơi.",
        );
    }

    // Kiểm tra token.
    const token = options?.battleJoinToken;

    if (
        typeof token !== "string" ||
        !token ||
        this.usedJoinTokens.has(token)
    ) {
        console.warn("[BattleRoom] Invalid join token:", {
            sessionId: client.sessionId,
            hasToken: Boolean(token),
        });

        throw new Error(
            "Token tham gia BattleRoom không hợp lệ.",
        );
    }

    const credential = this.joinCredentials.get(token);

    if (!credential) {
        console.warn("[BattleRoom] Unknown join token:", {
            sessionId: client.sessionId,
        });

        throw new Error(
            "Không tìm thấy thông tin xác thực người chơi.",
        );
    }

    // Xác định host bằng token được cấp riêng cho host.
    const isHostToken = token === this.hostJoinToken;

    if (isHostToken !== credential.isHost) {
        throw new Error(
            "Thông tin xác thực host không hợp lệ.",
        );
    }

    if (isHostToken && this.hostSessionId) {
        throw new Error(
            "Chủ phòng đã tham gia BattleRoom.",
        );
    }


    console.log("[BattleRoom] Authenticated join:", {
        sessionId: client.sessionId,
        lobbySessionId: credential.lobbySessionId,
        isHost: isHostToken,
        playerCountBefore: this.state.players.size,
        expectedPlayerCount: this.expectedPlayerCount,
    });

    // Chỉ token host mới được xác định làm host.
    if (isHostToken) {
        this.hostSessionId = client.sessionId;
    }

    this.state.hostId = this.hostSessionId ?? "";

    const player = new PlayerState();

    player.id = client.sessionId;

    player.name =
        typeof options?.name === "string" && options.name.trim()
            ? options.name.trim().slice(0, 24)
            : `Player ${this.state.players.size + 1}`;

    player.weapon1 = "";
    player.weapon2 = "";
    player.equippedSlot = 0;
    player.ammo = 0;

    player.hp = 100;
    player.alive = true;
    player.moving = false;
    player.rotation = 0;

    if (!this.spawnSystem) {
        throw new Error(
            "[BattleRoom] SpawnSystem chưa được khởi tạo.",
        );
    }

    this.spawnSystem.initializePlayer(
        player,
        client.sessionId,
    );

    this.state.players.set(client.sessionId, player);
// Chỉ tiêu thụ token sau khi người chơi đã được thêm thành công.
this.usedJoinTokens.add(token);
this.joinCredentials.delete(token);
    console.log("[SPAWN DEBUG] Server assigned position:", {
        sessionId: client.sessionId,
        mapId: this.mapId,
        x: player.x,
        y: player.y,
        z: player.z,
        alive: player.alive,
    });

    // ========================================================
    // INITIALIZE ZOMBIES - CHỈ MỘT LẦN
    // ========================================================

    if (!this.zombiesInitialized && this.zombieSystem) {
        try {
            this.zombieSystem.initialize();

            const zombieCount = this.state.zombies.size;

            if (zombieCount === 0) {
                throw new Error(
                    "ZombieSystem không tạo được zombie.",
                );
            }

            this.zombiesInitialized = true;

            console.log("[ZOMBIE] INITIALIZATION SUCCESS:", {
                roomId: this.roomId,
                zombieCount,
            });
        } catch (error) {
            this.zombiesInitialized = false;
            this.state.zombies.clear();

            console.error(
                "[ZOMBIE] INITIALIZATION FAILED:",
                error,
            );
        }
    }

    this.broadcast("hostChanged", {
        hostId: this.state.hostId,
    });

    this.broadcast("battlePlayerCount", {
        playerCount: this.state.players.size,
        expectedPlayerCount: this.expectedPlayerCount,
    });
// Tự động bắt đầu khi tất cả người chơi đã tham gia.
void this.tryStartGame();
    console.log("[BattleRoom] Player joined:", {
        name: player.name,
        sessionId: client.sessionId,
        hostId: this.state.hostId,
        playerCount: this.state.players.size,
        expectedPlayerCount: this.expectedPlayerCount,
        zombiesInitialized: this.zombiesInitialized,
        zombieCount: this.state.zombies.size,
    });
}

    onLeave(client: Client): void {
        const sessionId = client.sessionId;

        console.log("[BattleRoom] Leave:", sessionId);

        this.state.players.delete(sessionId);

        this.spawnSystem?.removePlayer(sessionId);
        this.physicsSystem?.removePlayer(sessionId);
        this.combatSystem?.removePlayer(sessionId);
this.weaponPickupSystem?.removePlayer(sessionId);
      if (this.hostSessionId === sessionId) {
    const nextHost = this.state.players.keys().next();

    this.hostSessionId =
        nextHost.done ? null : nextHost.value;
}

// Đồng bộ hostId mới vào schema.
this.state.hostId = this.hostSessionId ?? "";

this.broadcast("hostChanged", {
    hostId: this.state.hostId,
});
    }

    onDispose(): void {
        this.matchTimer?.clear();
        this.matchTimer = null;

        console.log("[BattleRoom] Disposed:", this.roomId);
    }
}
