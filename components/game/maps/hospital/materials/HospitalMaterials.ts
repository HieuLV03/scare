
import * as THREE from "three";

function createNoiseTexture(
    size = 512,
    baseColor = "#77736c",
    variation = 25,
) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext("2d");

    if (!ctx) {
        throw new Error("Cannot create hospital texture");
    }

    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, size, size);

    const image = ctx.getImageData(0, 0, size, size);

    for (let i = 0; i < image.data.length; i += 4) {
        const noise = (Math.random() - 0.5) * variation;

        for (let channel = 0; channel < 3; channel++) {
            image.data[i + channel] = Math.max(
                0,
                Math.min(
                    255,
                    image.data[i + channel] + noise,
                ),
            );
        }

        image.data[i + 3] = 255;
    }

    ctx.putImageData(image, 0, 0);

    const texture = new THREE.CanvasTexture(canvas);

    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;

    return texture;
}

export function createHospitalMaterials() {
    const wallTexture = createNoiseTexture(
        512,
        "#77716a",
        35,
    );

    const floorTexture = createNoiseTexture(
        512,
        "#777a79",
        22,
    );

    wallTexture.repeat.set(3, 1.5);
    floorTexture.repeat.set(12, 14);

    return {
        wall: new THREE.MeshStandardMaterial({
            map: wallTexture,
            color: "#aaa39a",
            roughness: 0.95,
        }),

        floor: new THREE.MeshStandardMaterial({
            map: floorTexture,
            color: "#a4a29a",
            roughness: 0.75,
            metalness: 0.05,
        }),

        trim: new THREE.MeshStandardMaterial({
            color: "#393a39",
            roughness: 0.88,
        }),

        grout: new THREE.MeshStandardMaterial({
            color: "#333536",
            roughness: 1,
        }),

        metal: new THREE.MeshStandardMaterial({
            color: "#55585a",
            roughness: 0.48,
            metalness: 0.72,
        }),

        bed: new THREE.MeshStandardMaterial({
            color: "#d0ccc1",
            roughness: 0.88,
        }),

        dark: new THREE.MeshStandardMaterial({
            color: "#292a2a",
            roughness: 0.92,
        }),
    };
}

export type HospitalMaterialsType =
    ReturnType<typeof createHospitalMaterials>;
