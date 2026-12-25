"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";

import {
    CapsuleGeometry,
    Mesh,
    Vector3,
} from "three";

import type { SegmentProps } from "../character.types";

export default function ClothingSegment({
    root,
    start,
    end,
    material,
    radius,
    depthRatio = 0.85,
    startInset = 0,
    endInset = 0,
}: SegmentProps) {
    const meshRef = useRef<Mesh>(null);

    const geometry = useMemo(
        () => new CapsuleGeometry(1, 1, 4, 12),
        [],
    );

    const startPosition = useMemo(
        () => new Vector3(),
        [],
    );

    const endPosition = useMemo(
        () => new Vector3(),
        [],
    );

    const direction = useMemo(
        () => new Vector3(),
        [],
    );

    const midpoint = useMemo(
        () => new Vector3(),
        [],
    );

    const up = useMemo(
        () => new Vector3(0, 1, 0),
        [],
    );

    useFrame(() => {
        const mesh = meshRef.current;

        if (!mesh || !start || !end) return;

        root.updateMatrixWorld(true);

        start.getWorldPosition(startPosition);
        end.getWorldPosition(endPosition);

        root.worldToLocal(startPosition);
        root.worldToLocal(endPosition);

        direction.subVectors(
            endPosition,
            startPosition,
        );

        const length = direction.length();

        if (length < 0.0000001) {
            mesh.visible = false;
            return;
        }

        direction.normalize();

        startPosition.addScaledVector(
            direction,
            startInset,
        );

        endPosition.addScaledVector(
            direction,
            -endInset,
        );

        const adjustedLength = startPosition.distanceTo(
            endPosition,
        );

        if (adjustedLength < 0.0000001) {
            mesh.visible = false;
            return;
        }

        mesh.visible = true;

        midpoint
            .addVectors(startPosition, endPosition)
            .multiplyScalar(0.5);

        mesh.position.copy(midpoint);

        direction.subVectors(
            endPosition,
            startPosition,
        ).normalize();

        mesh.quaternion.setFromUnitVectors(
            up,
            direction,
        );

        mesh.scale.set(
            radius,
            adjustedLength / 3,
            radius * depthRatio,
        );
    });

    useEffect(() => {
        return () => geometry.dispose();
    }, [geometry]);

    if (!start || !end) return null;

    return (
        <mesh
            ref={meshRef}
            geometry={geometry}
            material={material}
            castShadow
            receiveShadow
        />
    );
}