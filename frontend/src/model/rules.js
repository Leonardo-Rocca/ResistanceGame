// Datos del reglamento de Avalon (https://avalon-game.com/wiki/rules/).
// Mantener sincronizado con setup.go en el backend.

export const RULES_URL = "https://avalon-game.com/wiki/rules/#gameplay";

export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 10;
export const PLAYER_COUNTS = [5, 6, 7, 8, 9, 10];

// Buenos / malos por cantidad de jugadores (incluye los roles especiales).
export const TEAM_SIZES = {
    5: {good: 3, evil: 2},
    6: {good: 4, evil: 2},
    7: {good: 4, evil: 3},
    8: {good: 5, evil: 3},
    9: {good: 6, evil: 3},
    10: {good: 6, evil: 4},
};

// Jugadores que van a cada una de las 5 misiones.
export const MISSION_TEAM_SIZES = {
    5: [2, 3, 2, 3, 3],
    6: [2, 3, 4, 3, 4],
    7: [2, 3, 3, 4, 4],
    8: [3, 4, 4, 5, 5],
    9: [3, 4, 4, 5, 5],
    10: [3, 4, 4, 5, 5],
};

// Con 7 o más jugadores la 4ª misión necesita dos cartas de fracaso.
export const needsTwoFails = (players, missionIndex) => players >= 7 && missionIndex === 3;

export const GOOD_SPECIAL_ROLES = ["MERLIN", "PERCIVAL"];
export const EVIL_SPECIAL_ROLES = ["ASSASSIN", "MORGANA", "MORDRED", "OBERON"];
export const SPECIAL_ROLES = [...GOOD_SPECIAL_ROLES, ...EVIL_SPECIAL_ROLES];

// Adaptado de la wiki: allí no se usa Asesino y aparecen roles que esta app
// no tiene (Tristán, Isolda).
export const RECOMMENDED_ROLES = {
    5: ["MERLIN", "PERCIVAL", "ASSASSIN", "MORGANA"],
    6: ["MERLIN", "PERCIVAL", "ASSASSIN", "MORGANA"],
    7: ["MERLIN", "PERCIVAL", "ASSASSIN", "MORGANA", "MORDRED"],
    8: ["MERLIN", "PERCIVAL", "ASSASSIN", "MORGANA", "MORDRED"],
    9: ["MERLIN", "PERCIVAL", "ASSASSIN", "MORGANA", "MORDRED"],
    10: ["MERLIN", "PERCIVAL", "ASSASSIN", "MORGANA", "MORDRED", "OBERON"],
};

export const ROLE_NAMES = {
    MERLIN: "Merlín",
    PERCIVAL: "Percival",
    SERVANT: "Sirviente leal",
    ASSASSIN: "Asesino",
    MORGANA: "Morgana",
    MORDRED: "Mordred",
    OBERON: "Oberón",
    MINION: "Esbirro",
};

export const roleName = (role) => ROLE_NAMES[role] || role;

// Composición completa para `players` jugadores con los roles especiales
// elegidos: cuántos Sirvientes y Esbirros completan cada bando, o un error si
// los roles no entran.
export function computeSetup(players, roles) {
    const size = TEAM_SIZES[players];
    const good = roles.filter(r => GOOD_SPECIAL_ROLES.includes(r));
    const evil = roles.filter(r => EVIL_SPECIAL_ROLES.includes(r));
    let error = null;
    if (evil.length > size.evil)
        error = `Con ${players} jugadores hay ${size.evil} malos, pero elegiste ${evil.length} roles malos.`;
    else if (good.length > size.good)
        error = `Con ${players} jugadores hay ${size.good} buenos, pero elegiste ${good.length} roles buenos.`;
    return {
        size,
        good,
        evil,
        servants: Math.max(0, size.good - good.length),
        minions: Math.max(0, size.evil - evil.length),
        error,
    };
}

// Advertencias de roles que no tienen sentido sin otro.
export function setupWarnings(roles) {
    const has = r => roles.includes(r);
    const warnings = [];
    if (has("ASSASSIN") && !has("MERLIN")) warnings.push("El Asesino no tiene a quién buscar sin Merlín.");
    if (has("PERCIVAL") && !has("MERLIN")) warnings.push("Percival necesita a Merlín para tener sentido.");
    if (has("MORGANA") && !has("PERCIVAL")) warnings.push("Morgana solo engaña a Percival: sin él no tiene efecto.");
    if (has("MERLIN") && !has("ASSASSIN")) warnings.push("Sin Asesino, Merlín puede revelarse sin riesgo.");
    return warnings;
}
