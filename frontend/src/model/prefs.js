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

// Partidas en las que entraste desde este celular (código → {player, token}),
// para poder volver a entrar con el mismo nombre después de salir. lastGame es
// la última: la portada ofrece volver a ella o sumarse a la siguiente.
const MAX_GAMES = 10;

export function rememberGame(code, player, token) {
    const games = {...(loadPrefs().games || {})};
    delete games[code]; // al final, como la más reciente
    games[code] = {player, token};
    const codes = Object.keys(games);
    codes.slice(0, Math.max(0, codes.length - MAX_GAMES)).forEach(c => delete games[c]);
    savePrefs({games, lastGame: code});
}

export function savedToken(code, player) {
    const saved = (loadPrefs().games || {})[code];
    return saved && saved.player === player ? saved.token : undefined;
}

// {code, player} de la última partida, o null.
export function lastGame() {
    const prefs = loadPrefs();
    const saved = prefs.lastGame && (prefs.games || {})[prefs.lastGame];
    return saved ? {code: prefs.lastGame, player: saved.player} : null;
}

export function forgetLastGame() {
    savePrefs({lastGame: null});
}

// Configuración para "Nueva partida": la última usada, con la cantidad de
// jugadores dentro del rango válido. null si nunca se creó una.
export function lastConfig() {
    const c = loadPrefs().lastConfig;
    if (!c) return null;
    const players = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, Number(c.players) || MIN_PLAYERS));
    return {mode: c.mode === "full" ? "full" : "roles", roles: Array.isArray(c.roles) ? c.roles : null, players};
}
