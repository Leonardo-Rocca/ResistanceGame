import {myFetch} from "./myFetch";

// El backend de Go sirve este frontend desde el mismo origen, así que usamos
// rutas relativas. En desarrollo (npm start) el "proxy" de package.json
// redirige estas rutas a http://localhost:5000.
const host = "";

// token: el token secreto del jugador, que el servidor devuelve al crear o
// unirse a una partida. Se necesita para empezar la partida y ver el personaje.
export default function GameClient(playerName, token) {

    return {

        createGame: (configuration) => myFetch(host + '/game/players/' + playerName, 'POST', configuration) //JSON.stringify(playerName),
        ,
        joinGame: (game) => myFetch(host + '/Games/' + game + '/players/' + playerName, 'POST', {}) //JSON.stringify(playerName),
        ,
        getCharacterInfo: (game) => myFetch(host + '/game/' + game + '/players/' + playerName + '/character', 'GET', undefined, token),

        getGame: (game) => myFetch(host + '/games/' + game + '/players/' + playerName, 'GET'),

        startGame(id) {
            return myFetch(host + '/startGame/' + id, 'POST', {}, token) //JSON.stringify(playerName),
        }

    }
}