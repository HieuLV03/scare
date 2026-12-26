
import { Client, Room, type RoomOptions, matchMaker } from "colyseus";
import { randomBytes } from "node:crypto";
import { LobbyState, LobbyPlayerState } from "../schema/LobbyState.js";

interface LobbyRoomOptions extends RoomOptions {
    roomCode?: string;
    mapId?: string;
    name?: string;
}

interface BattleJoinCredential {
    lobbySessionId: string;
    isHost: boolean;
}

function generateRoomCode(): string {
    return String(Math.floor(100000 + Math.random() * 900000));
}

function generateJoinToken(): string {
    return randomBytes(32).toString("hex");
}

export class LobbyRoom extends Room<LobbyRoomOptions> {
    maxClients = 10;

    state = new LobbyState();

    private hostSessionId: string | null = null;
    private mapId = "hospital";
    private startingGame = false;

    async onCreate(options: LobbyRoomOptions): Promise<void> {
        this.mapId =
            typeof options.mapId === "string"
                ? options.mapId
                : "hospital";

        const roomCode =
            typeof options.roomCode === "string" &&
            /^\d{6}$/.test(options.roomCode)
                ? options.roomCode
                : generateRoomCode();

        this.state.roomCode = roomCode;
        this.state.hostId = "";
        this.state.roomStatus = "waiting";

        await this.setMetadata({
            roomCode,
            mapId: this.mapId,
            roomStatus: "waiting",
        });

        this.registerMessages();

        console.log("[LobbyRoom] Ready:", {
            roomId: this.roomId,
            roomCode,
        });
    }

    private registerMessages(): void {
        this.onMessage("startGame", async (client) => {
            if (!this.state.players.has(client.sessionId)) {
                client.send("startGameError", {
                    message: "Bạn không còn ở trong sảnh.",
                });
                return;
            }

            if (client.sessionId !== this.hostSessionId) {
                client.send("startGameError", {
                    message: "Chỉ chủ phòng mới được bắt đầu.",
                });
                return;
            }

            if (
                this.state.roomStatus !== "waiting" ||
                this.startingGame
            ) {
                client.send("startGameError", {
                    message: "Phòng đang xử lý hoặc không còn chờ.",
                });
                return;
            }

            const expectedPlayerCount = this.state.players.size;

            if (expectedPlayerCount < 1) {
                client.send("startGameError", {
                    message: "Không có người chơi trong phòng.",
                });
                return;
            }

            this.startingGame = true;
            this.state.roomStatus = "starting";

            try {
                /*
                 * Tạo token riêng cho từng người chơi.
                 * Token được lưu ở server và truyền riêng cho đúng client.
                 */
                const joinCredentials: Record<
                    string,
                    BattleJoinCredential
                > = {};

                const playerTokens = new Map<string, string>();

                for (const lobbySessionId of this.state.players.keys()) {
                    const token = generateJoinToken();

                    joinCredentials[token] = {
                        lobbySessionId,
                        isHost: lobbySessionId === this.hostSessionId,
                    };

                    playerTokens.set(lobbySessionId, token);
                }

                const hostJoinToken = this.hostSessionId
                    ? playerTokens.get(this.hostSessionId)
                    : undefined;

                if (!hostJoinToken) {
                    throw new Error("Không tạo được token cho chủ phòng.");
                }

                const battleRoom = await this.createBattleRoom({
                    expectedPlayerCount,
                    joinCredentials,
                    hostJoinToken,
                });

                /*
                 * Không chuyển Lobby thành playing.
                 * Trận đấu vẫn waiting ở BattleRoom cho đến khi host xác nhận.
                 */
                await this.setMetadata({
                    roomCode: this.state.roomCode,
                    mapId: this.mapId,
                    roomStatus: "starting",
                    battleRoomId: battleRoom.roomId,
                });

                /*
                 * Gửi thông tin BattleRoom và token riêng
                 * đến từng người chơi trong Lobby.
                 */
               console.log("[LOBBY DEBUG] BATTLE ROOM CREATED:", {
    battleRoomId: battleRoom.roomId,
    roomCode: this.state.roomCode,
    expectedPlayerCount,
    lobbyClientCount: this.clients.length,
    tokenCount: playerTokens.size,
});

for (const lobbyClient of this.clients) {
    const token = playerTokens.get(lobbyClient.sessionId);

    console.log("[LOBBY DEBUG] PREPARE GAME STARTING:", {
        sessionId: lobbyClient.sessionId,
        battleRoomId: battleRoom.roomId,
        hasToken: Boolean(token),
        tokenLength: token?.length ?? 0,
    });

    if (!token) {
        console.error(
            "[LOBBY DEBUG] MISSING TOKEN:",
            lobbyClient.sessionId,
        );
        continue;
    }

    const payload = {
        roomCode: this.state.roomCode,
        mapId: this.mapId,
        battleRoomId: battleRoom.roomId,
        battleJoinToken: token,
    };

    console.log("[LOBBY DEBUG] SENDING PAYLOAD:", payload);

    lobbyClient.send("gameStarting", payload);
}

                console.log("[LobbyRoom] BattleRoom created:", {
                    lobbyRoomId: this.roomId,
                    battleRoomId: battleRoom.roomId,
                    roomCode: this.state.roomCode,
                    expectedPlayerCount,
                    hostLobbySessionId: this.hostSessionId,
                });
            } catch (error) {
                console.error("[LobbyRoom] Start game failed:", error);

                this.state.roomStatus = "waiting";

                await this.setMetadata({
                    roomCode: this.state.roomCode,
                    mapId: this.mapId,
                    roomStatus: "waiting",
                });

                client.send("startGameError", {
                    message: "Không thể tạo trận đấu. Vui lòng thử lại.",
                });
            } finally {
                this.startingGame = false;
            }
        });
    }

    private async createBattleRoom(options: {
        expectedPlayerCount: number;
        joinCredentials: Record<string, BattleJoinCredential>;
        hostJoinToken: string;
    }) {
        return matchMaker.createRoom("battle", {
            roomCode: this.state.roomCode,
            mapId: this.mapId,
            expectedPlayerCount: options.expectedPlayerCount,
            joinCredentials: options.joinCredentials,
            hostJoinToken: options.hostJoinToken,
        });
    }

    onJoin(client: Client, options: LobbyRoomOptions): void {
        if (this.state.roomStatus !== "waiting") {
            throw new Error("Sảnh không còn nhận người chơi.");
        }

        if (
            options.roomCode &&
            options.roomCode !== this.state.roomCode
        ) {
            throw new Error("Mã phòng không chính xác.");
        }

        if (this.state.players.size >= this.maxClients) {
            throw new Error("Phòng đã đầy.");
        }

        if (!this.hostSessionId) {
            this.hostSessionId = client.sessionId;
        }

        const player = new LobbyPlayerState();

        player.id = client.sessionId;
        player.name =
            typeof options.name === "string" && options.name.trim()
                ? options.name.trim().slice(0, 24)
                : `Player ${this.state.players.size + 1}`;

        this.state.players.set(client.sessionId, player);
        this.state.hostId = this.hostSessionId;

        this.broadcast("hostChanged", {
            hostId: this.state.hostId,
        });

        console.log("[LobbyRoom] Player joined:", {
            name: player.name,
            sessionId: client.sessionId,
            hostId: this.state.hostId,
            players: this.state.players.size,
        });
    }

    onLeave(client: Client): void {
        this.state.players.delete(client.sessionId);

        if (this.hostSessionId === client.sessionId) {
            const nextHost = this.state.players.keys().next();

            this.hostSessionId = nextHost.done
                ? null
                : nextHost.value;
        }

        this.state.hostId = this.hostSessionId ?? "";

        this.broadcast("hostChanged", {
            hostId: this.state.hostId,
        });

        console.log("[LobbyRoom] Player left:", {
            sessionId: client.sessionId,
            hostId: this.state.hostId,
            players: this.state.players.size,
        });
    }

    onDispose(): void {
        console.log("[LobbyRoom] Disposed:", this.roomId);
    }
}
