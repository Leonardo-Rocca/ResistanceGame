import React from 'react';
import Button from "@material-ui/core/Button/Button";
import Box from "@material-ui/core/Box/Box";
import Typography from "@material-ui/core/Typography/Typography";
import TapAndPlayIcon from "@material-ui/icons/TapAndPlay";
import Players from "./Players";
import ShareGame from "./ShareGame";
import {Route} from "./Game";

export default function ({player, game, start, players, getGame, getCharacterInfo, history}) {
    const begin = () => start().then(started => started && history.push("/game/character"));


 //   players={state.players} getGame={getGame}
//    getCharacterInfo={getCharacterInfo}
    return                   <div>
        Jugador: {player}
        <br/>
        Código de partida: <b>{game}</b>
        <br/>

        <ShareGame game={game}/>

        <Typography variant="subtitle2">
            Espere a que todos los jugadores se hayan unido a la partida y haga click en comenzar
        </Typography>

        <Players game={game} players={players} getGame={getGame} />

        <Button variant="contained" color="primary" onClick={begin}>
            <TapAndPlayIcon />
            Comenzar partida
        </Button>

    </div>
}