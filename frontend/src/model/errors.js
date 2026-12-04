// Mensajes para los errores de la API ({"error": "...", "status": ...}).

export const NETWORK_ERROR = "network error";

const messages = {
    [NETWORK_ERROR]: "No se pudo conectar con el servidor. Revisá tu conexión y probá de nuevo.",
    "game not found": "No existe una partida con ese código. Revisá que esté bien escrito.",
    "player name already taken": "Ya hay un jugador con ese nombre en la partida. Elegí otro.",
    "too many players": "La partida ya está completa (máximo 10 jugadores).",
    "game already started": "La partida ya empezó.",
    "invalid player token": "No pudimos verificar tu jugador. Volvé a unirte a la partida.",
    "player not found": "No estás en esta partida.",
    "not enough players": "Se necesitan al menos 5 jugadores para empezar.",
    "not your turn": "No es tu turno.",
    "invalid team": "El equipo no tiene la cantidad de jugadores que pide la misión.",
    "already voted": "Ya votaste en esta misión.",
    "loyal players must play success": "Los leales a Arturo siempre juegan Éxito.",
    "not possible at this point of the game": "La partida ya avanzó. Esperá un segundo a que se actualice la pantalla.",
    "game is not in full mode": "Esta partida es solo de reparto de roles.",
    "invalid target": "Elegí a otro jugador.",
};

export function errorMessage(response) {
    const {error, setup} = response;
    if (error === "invalid role setup" && setup)
        return `Con ${setup.Players} jugadores hay ${setup.GoodSlots} buenos y ${setup.EvilSlots} malos, `
            + `pero elegiste ${setup.GoodRoles} roles buenos y ${setup.EvilRoles} malos. `
            + "Esperá a que se unan más jugadores o creá la partida con menos roles especiales.";
    return messages[error] || "Algo salió mal: " + error;
}

// Convierte un fetch en el JSON de la API, o {error: NETWORK_ERROR} si no hubo respuesta.
export const apiRequest = (fetchPromise) =>
    fetchPromise.then(resp => resp.json()).catch(() => ({error: NETWORK_ERROR}));
