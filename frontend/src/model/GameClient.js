import {myFetch} from "./myFetch";

// El backend de Go sirve este frontend desde el mismo origen, así que usamos
// rutas relativas. En desarrollo (npm start) el "proxy" de package.json
// redirige estas rutas a http://localhost:5000.
const host = "";

// token: el token secreto del jugador, que el servidor devuelve al crear o
// unirse a una partida. Se necesita para empezar la partida y ver el personaje.
export default function GameClient(playerName, token) {

    return {

        // Con configuration.previous, token es el del admin de la partida anterior.
        createGame: (configuration) => myFetch(host + '/game/players/' + encodeURIComponent(playerName), 'POST', configuration, token),
        // Con token (el que te dieron al entrar antes) volvés a entrar con el mismo nombre.
        joinGame: (game) => myFetch(host + '/Games/' + encodeURIComponent(game) + '/players/' + playerName, 'POST', {}, token),
        getCharacterInfo: (game) => myFetch(host + '/game/' + encodeURIComponent(game) + '/players/' + playerName + '/character', 'GET', undefined, token),

        getGame: (game) => myFetch(host + '/games/' + encodeURIComponent(game) + '/players/' + playerName, 'GET'),

        // Acciones del tablero (modo "partida completa"): team, team-vote,
        // mission-vote y assassinate.
        boardAction: (game, action, body) => myFetch(host + '/games/' + encodeURIComponent(game) + '/players/'
            + encodeURIComponent(playerName) + '/' + action, 'POST', body, token),

        startGame(id) {
            return myFetch(host + '/startGame/' + encodeURIComponent(id), 'POST', {}, token) //JSON.stringify(playerName),
        }

    }
}