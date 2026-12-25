"use client";

import {
    useEffect,
} from "react";

import {
    useThree,
} from "@react-three/fiber";

import * as THREE from "three";

export default function HospitalAtmosphere() {
    const { scene } = useThree();

    useEffect(() => {
        const previousFog = scene.fog;

        scene.fog = new THREE.Fog(
            new THREE.Color("#303944"),
            24,
            62,
        );

        return () => {
            scene.fog = previousFog;
        };
    }, [scene]);

    return null;
}