
import { Client } from "@colyseus/sdk";

export const gameServerUrl = (
    process.env.NEXT_PUBLIC_GAME_SERVER_URL ||
    "https://scare.onrender.com"
)
    .trim()
    .replace(/\/+$/, "");

console.log("[SCARE] Colyseus server URL:", gameServerUrl);

const client = new Client(gameServerUrl);

export default client;
