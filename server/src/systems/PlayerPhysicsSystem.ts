
import {
    BattleState,
} from "../schema/BattleState.js";

import {
    HospitalCollision,
} from "../../../shared/maps/hospital-collision/index.js";
interface PlayerPhysicsSystemOptions {
    state: BattleState;
    collision: HospitalCollision;
    verticalVelocity: Map<string, number>;
}

export class PlayerPhysicsSystem {
    private readonly state: BattleState;
    private readonly collision: HospitalCollision;
    private readonly verticalVelocity: Map<string, number>;

    private readonly gravity = 18;
    private readonly maxFallSpeed = 30;
    private readonly maxGroundSearchDrop = 12;

    constructor(options: PlayerPhysicsSystemOptions) {
        this.state = options.state;
        this.collision = options.collision;
        this.verticalVelocity = options.verticalVelocity;
    }

    update(dt: number, gameOver: boolean): void {
        if (gameOver || !Number.isFinite(dt) || dt <= 0) {
            return;
        }

        const step = Math.min(dt, 0.05);

        this.state.players.forEach((player, sessionId) => {
            if (!player.alive) {
                this.verticalVelocity.delete(sessionId);
                return;
            }

            const velocity =
                this.verticalVelocity.get(sessionId) ?? 0;

            // Tìm mặt sàn phía dưới nhân vật.
            const groundY = this.collision.getGroundY(
                player.x,
                player.z,
                player.y + 0.05,
                this.maxGroundSearchDrop,
            );

            if (groundY === null || !Number.isFinite(groundY)) {
                // Không tìm thấy sàn: tiếp tục rơi.
                const nextVelocity = Math.max(
                    velocity - this.gravity * step,
                    -this.maxFallSpeed,
                );

                this.verticalVelocity.set(sessionId, nextVelocity);
                player.y += nextVelocity * step;

                console.warn("[PHYSICS] No ground:", {
                    sessionId,
                    x: player.x,
                    y: player.y,
                    z: player.z,
                });

                return;
            }

            // Nếu đã chạm hoặc xuyên qua mặt sàn.
            if (player.y <= groundY) {
                player.y = groundY;
                this.verticalVelocity.set(sessionId, 0);
                return;
            }

            // Tính trọng lực.
            const nextVelocity = Math.max(
                velocity - this.gravity * step,
                -this.maxFallSpeed,
            );

            const nextY = player.y + nextVelocity * step;

            // Không cho nhân vật xuyên qua mặt sàn.
            if (nextY <= groundY) {
                player.y = groundY;
                this.verticalVelocity.set(sessionId, 0);
                return;
            }

            player.y = nextY;
            this.verticalVelocity.set(sessionId, nextVelocity);
        });
    }

    resetVelocity(sessionId: string): void {
        this.verticalVelocity.set(sessionId, 0);
    }

    removePlayer(sessionId: string): void {
        this.verticalVelocity.delete(sessionId);
    }
}
