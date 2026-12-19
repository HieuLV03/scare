
"use client";

import HospitalMap from "./hospital/HospitalMap";

export type MapId = "hospital";

interface MapRendererProps {
    mapId?: MapId;
}

export default function MapRenderer({
    mapId = "hospital",
}: MapRendererProps) {
    if (mapId === "hospital") {
        return <HospitalMap />;
    }

    return null;
}
