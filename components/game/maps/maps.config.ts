
import type {
    MapConfig,
    MapId,
} from "./types";

// ============================================================
// MAP CONFIGS
// ============================================================

export const MAP_CONFIGS: Record<MapId, MapConfig> = {

    // ========================================================
    // HOSPITAL
    // ========================================================

    hospital: {
        id: "hospital",
        name: "Abandoned Hospital",
        worldSize: 40,
        groundColor: "#45434a",
        skyColor: "#151923",
        fog: true,

        spawnPoints: [
            { x: -1, y: 0, z: 12 },
            { x: 1, y: 0, z: 12 },
            { x: -3, y: 0, z: 12 },
            { x: 3, y: 0, z: 12 },
        ],
    },

    // ========================================================
    // TROPICAL VILLAGE
    // ========================================================

    "tropical-village": {
        id: "tropical-village",
        name: "Tropical Village",
        worldSize: 100,
        groundColor: "#4d7c0f",
        skyColor: "#87CEEB",
        fog: true,

        spawnPoints: [
            { x: -28, y: 0, z: -28 },
            { x: 28, y: 0, z: -28 },
            { x: -28, y: 0, z: 24 },
            { x: 28, y: 0, z: 24 },
        ],
    },

    // ========================================================
    // CITY
    // ========================================================

    city: {
        id: "city",
        name: "City",
        worldSize: 120,
        groundColor: "#777777",
        skyColor: "#9ED8FF",
        fog: true,

        spawnPoints: [
            { x: 0, y: 0, z: 10 },
            { x: 10, y: 0, z: 10 },
        ],
    },

    // ========================================================
    // DESERT
    // ========================================================

    desert: {
        id: "desert",
        name: "Desert",
        worldSize: 140,
        groundColor: "#D9B36C",
        skyColor: "#F6D99A",
        fog: true,

        spawnPoints: [
            { x: 0, y: 0, z: 10 },
            { x: -10, y: 0, z: 10 },
        ],
    },
};

// ============================================================
// GET MAP CONFIG
// ============================================================

export function getMapConfig(
    mapId: MapId,
): MapConfig {
    return MAP_CONFIGS[mapId];
}

// ============================================================
// VALIDATE MAP ID
// ============================================================

export function isMapId(
    value: unknown,
): value is MapId {
    return (
        typeof value === "string" &&
        Object.prototype.hasOwnProperty.call(
            MAP_CONFIGS,
            value,
        )
    );
}
