import type { Bone, Object3D } from "three";

export function normalizeName(name: string) {
    return name
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

export function findBone(
    root: Object3D,
    candidates: string[],
): Bone | null {
    const bones: Bone[] = [];

    root.traverse((object) => {
        if ((object as Bone).isBone) {
            bones.push(object as Bone);
        }
    });

    const names = candidates.map(normalizeName);

    for (const name of names) {
        const found = bones.find(
            (bone) => normalizeName(bone.name) === name,
        );

        if (found) return found;
    }

    for (const name of names) {
        const found = bones.find(
            (bone) => normalizeName(bone.name).endsWith(name),
        );

        if (found) return found;
    }

    return null;
}