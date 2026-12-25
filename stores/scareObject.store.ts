
import { create } from "zustand";

type ScareObjectStore = {
    hp: number;
    isHit: boolean;
    isDestroyed: boolean;

    setHp: (hp: number) => void;
    destroy: () => void;
    reset: () => void;
};

export const useScareObjectStore = create<ScareObjectStore>(
    (set) => ({
        hp: 100,
        isHit: false,
        isDestroyed: false,

        setHp: (hp) =>
            set((state) => {
                if (state.isDestroyed) return state;

                const nextHp = Math.max(
                    0,
                    Math.min(100, hp),
                );

                return {
                    hp: nextHp,
                    isHit: nextHp > 0,
                    isDestroyed: nextHp <= 0,
                };
            }),

        destroy: () =>
            set({
                hp: 0,
                isHit: false,
                isDestroyed: true,
            }),

        reset: () =>
            set({
                hp: 100,
                isHit: false,
                isDestroyed: false,
            }),
    }),
);
