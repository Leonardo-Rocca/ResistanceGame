import {myFetch} from "./myFetch";

// El backend de Go sirve este frontend desde el mismo origen, así que usamos
// rutas relativas. En desarrollo (npm start) el "proxy" de package.json
// redirige estas rutas a http://localhost:5000.
const host = "";

export default function GameClient(playerName) {

    return {

        createGame: (configuration) => myFetch(host + '/game/players/' + playerName, 'POST', configuration) //JSON.stringify(playerName),
        ,
        joinGame: (game) => myFetch(host + '/Games/' + game + '/players/' + playerName, 'POST', {}) //JSON.stringify(playerName),
        ,
        getCharacterInfo: (game) => myFetch(host + '/game/' + game + '/players/' + playerName + '/character', 'GET'),

        getGame: (game) => myFetch(host + '/games/' + game + '/players/' + playerName, 'GET'),

        startGame(id) {
            return myFetch(host + '/startGame/' + id, 'POST', {}) //JSON.stringify(playerName),
        }

    }
}