
"use client";

import {
    useEffect,
    useMemo,
} from "react";

import {
    createHospitalMaterials,
} from "./materials/HospitalMaterials";

import HospitalArchitecture from "./architecture/HospitalArchitecture";
import HospitalFloor from "./architecture/HospitalFloor";
import HospitalDoors from "./architecture/HospitalDoors";

import HospitalFurniture from "./props/HospitalFurniture";

import HospitalLighting from "./lighting/HospitalLighting";
import HospitalAtmosphere from "./effects/HospitalAtmosphere";

import WetFloor from "./effects/WetFloor";

import {
    useMultiplayerStore,
} from "@/stores/multiplayer.store";

export default function HospitalMap() {
    const room = useMultiplayerStore((state) => state.room);

    const materials = useMemo(
        () => createHospitalMaterials(),
        [],
    );

    useEffect(() => {
        return () => {
            Object.values(materials).forEach((material) => {
                const textures = new Set<import("three").Texture>();

                for (const value of Object.values(material)) {
                    if (
                        value &&
                        typeof value === "object" &&
                        "isTexture" in value &&
                        value.isTexture
                    ) {
                        textures.add(value as import("three").Texture);
                    }
                }

                textures.forEach((texture) => texture.dispose());
                material.dispose();
            });
        };
    }, [materials]);

    return (
        <group name="HospitalMap">
            <HospitalFloor
                floorMaterial={materials.floor}
                groutMaterial={materials.grout}
            />

            <HospitalArchitecture
                wallMaterial={materials.wall}
                trimMaterial={materials.trim}
            />

            <HospitalDoors room={room} />

            <HospitalFurniture />

            <HospitalLighting />

            <HospitalAtmosphere />

            <WetFloor />
        </group>
    );
}
