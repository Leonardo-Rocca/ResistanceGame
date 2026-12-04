import {MAX_PLAYERS, MIN_PLAYERS} from "./rules";

// Preferencias del jugador en este celular, aparte del estado de la partida
// (APP_STATE) para que sobrevivan a "Salir de la partida": el último nombre
// usado y la configuración de la última partida creada, así "jugar otra" no
// pide todo de nuevo.
const PREFS = "PREFS";

export function loadPrefs() {
    try {
        return JSON.parse(window.localStorage.getItem(PREFS) || "{}");
    } catch (e) {
        return {};
    }
}

export function savePrefs(update) {
    try {
        window.localStorage.setItem(PREFS, JSON.stringify({...loadPrefs(), ...update}));
    } catch (e) {
        // Sin localStorage simplemente no se recuerda.
    }
}

// Configuración para "Nueva partida": la última usada, con la cantidad de
// jugadores dentro del rango válido. null si nunca se creó una.
export function lastConfig() {
    const c = loadPrefs().lastConfig;
    if (!c) return null;
    const players = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, Number(c.players) || MIN_PLAYERS));
    return {mode: c.mode === "full" ? "full" : "roles", roles: Array.isArray(c.roles) ? c.roles : null, players};
}
