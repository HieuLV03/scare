
import {
    BattleState,
} from "../schema/BattleState.js";

import {
    HospitalCollision,
} from "../../../shared/maps/hospital-collision/index.js";
interface MovementSystemOptions {
    state: BattleState;
    collision: HospitalCollision;
}

interface MoveMessage {
    x?: number;
    z?: number;
    rotation?: number;
    running?: boolean;
    movingBackward?: boolean;
    crouching?: boolean;
    aiming?: boolean;
}

export class MovementSystem {
    private readonly state: BattleState;
    private readonly collision: HospitalCollision;

    private readonly maxMovePerMessage = 1.0;
    private readonly maxStep = 0.05;
    private readonly playerRadius = 0.35;
    private readonly playerHeight = 1.8;

    constructor(options: MovementSystemOptions) {
        this.state = options.state;
        this.collision = options.collision;
    }

    handleMove(
        sessionId: string,
        message: MoveMessage,
        gameOver: boolean,
    ): void {
        if (gameOver) return;

        const player = this.state.players.get(sessionId);

        if (!player || !player.alive) return;

        const requestedX =
            typeof message?.x === "number" &&
            Number.isFinite(message.x)
                ? message.x
                : player.x;

        const requestedZ =
            typeof message?.z === "number" &&
            Number.isFinite(message.z)
                ? message.z
                : player.z;

        const requestedRotation =
            typeof message?.rotation === "number" &&
            Number.isFinite(message.rotation)
                ? message.rotation
                : player.rotation;

        const startX = player.x;
        const startZ = player.z;

        let deltaX = requestedX - startX;
        let deltaZ = requestedZ - startZ;

        // Giới hạn khoảng cách tối đa mỗi message.
        const distance = Math.hypot(deltaX, deltaZ);

        if (distance > this.maxMovePerMessage) {
            const ratio = this.maxMovePerMessage / distance;

            deltaX *= ratio;
            deltaZ *= ratio;
        }

        // Kiểm tra vị trí hiện tại.
        const canMoveTo = (x: number, z: number): boolean => {
            return this.collision.canMoveTo(
                x,
                z,
                this.playerRadius,
                player.y,
                this.playerHeight,
            );
        };

        // Nếu vị trí hiện tại không hợp lệ thì không nhận tọa độ mới.
        if (!canMoveTo(startX, startZ)) {
            player.moving = false;
            player.running = false;
            player.movingBackward = false;

            console.warn("[MOVE] Invalid starting position:", {
                sessionId,
                x: startX,
                y: player.y,
                z: startZ,
            });

            return;
        }

        let finalX = startX;
        let finalZ = startZ;

        const steps = Math.max(
            1,
            Math.ceil(
                Math.hypot(deltaX, deltaZ) / this.maxStep,
            ),
        );

        const stepX = deltaX / steps;
        const stepZ = deltaZ / steps;

        for (let i = 0; i < steps; i++) {
            // Trục X.
            const nextX = finalX + stepX;

            if (canMoveTo(nextX, finalZ)) {
                finalX = nextX;
            }

            // Trục Z.
            const nextZ = finalZ + stepZ;

            if (canMoveTo(finalX, nextZ)) {
                finalZ = nextZ;
            }
        }

        // Chỉ cập nhật tọa độ đã vượt qua kiểm tra va chạm.
        player.x = finalX;
        player.z = finalZ;

        player.rotation = requestedRotation;

        const actuallyMoved =
            Math.abs(finalX - startX) > 0.001 ||
            Math.abs(finalZ - startZ) > 0.001;

        player.moving = actuallyMoved;

        player.running =
            actuallyMoved &&
            message.running === true &&
            message.crouching !== true;

        player.movingBackward =
            actuallyMoved &&
            message.movingBackward === true;

        player.crouching = message.crouching === true;
        player.aiming = message.aiming === true;
    }
}
