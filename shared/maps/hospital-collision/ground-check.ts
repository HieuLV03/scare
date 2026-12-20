type GroundLayout = {
    width: number;
    depth: number;
};

export function getHospitalGroundY(
    x: number,
    z: number,
    maxY: number,
    layout: GroundLayout,
    maxDrop = 8,
): number | null {
    if (
        !Number.isFinite(x) ||
        !Number.isFinite(z) ||
        !Number.isFinite(maxY) ||
        !Number.isFinite(maxDrop) ||
        maxDrop < 0
    ) {
        return null;
    }

    const groundY = 0;

    const inside =
        Math.abs(x) <= layout.width / 2 - 0.5 &&
        Math.abs(z) <= layout.depth / 2 - 0.5;

    if (!inside) return null;
    if (maxY < groundY) return null;
    if (maxY - groundY > maxDrop) return null;

    return groundY;
}