export const MODEL_PATH = "/models/character/character.glb";

export const MODEL_SCALE = .5;

export const HELD_WEAPON_POSES = {
    idle: {
        position: [3, 21, 0] as [number, number, number],
        rotationDeg: [180, 9, -90] as [number, number, number],
    },

    run: {
        position: [-5, 21, 0] as [number, number, number],
        rotationDeg: [180, 9, -90] as [number, number, number],
    },

    aim: {
        position: [-11, 21, 6] as [number, number, number],
        rotationDeg: [180, -10, -110] as [number, number, number],
    },

    mountScale: 1,
    modelScale: 33,
};

export const COLORS = {
    hoodie: "#202633",
    sleeves: "#30394A",
    pants: "#292D35",
    shoes: "#E7E8EC",
    sole: "#777D87",
    hood: "#252D3B",
};