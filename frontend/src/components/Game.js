import Container from "@material-ui/core/Container/Container";
import Box from "@material-ui/core/Box/Box";
import {BrowserRouter as Router, Route} from "react-router-dom";
import NewOrJoinGame from "./NewOrJoinElection";
import NewGameForm from "./newGameForm";
import Players from "./Players";
import JoinForm from "./JoinForm";
import BeginForm from "./BeginForm";
import CharacterInfo from "./CharacterInfo";
import React from "react";
import GameClient from "../model/GameClient";
import {createBrowserHistory} from "history";

export const APP_STATE = 'APP_STATE';

const joinErrors = {
    "game not found": "No existe una partida con ese código.",
    "player name already taken": "Ya hay un jugador con ese nombre en la partida.",
    "too many players": "La partida ya está completa.",
    "game already started": "La partida ya empezó.",
};

export function Game() {
    const [state, setStateStored] = React.useState({player: '', game: '', token: '', characterInfo:{},players:[]});

    const setState = (smth)=>{
     setStateStored(smth);
        window.localStorage.setItem(APP_STATE,JSON.stringify(smth));
    };
    React.useEffect(()=>{
        if (window.localStorage.getItem(APP_STATE))
            setStateStored(JSON.parse(window.localStorage.getItem(APP_STATE)))
    },[]);

    let createGame = (name,config) =>{
        console.log(config)
        GameClient(name).createGame(config).then(resp => resp.json()).then(r => {
            if (r.error) return alert("No se pudo crear la partida: " + r.error);
            setState({player: name, game: r.data.ID, token: r.data.Token});
        });
    }

    // Un 403 ("invalid player token") significa que este navegador no tiene el
    // token del jugador, por ejemplo por un estado guardado de antes.
    const characterError = (r) => {
        const s = r.setup;
        const messages = {
            "invalid player token": "No se pudo verificar tu jugador. Volvé a unirte a la partida.",
            "not enough players": "Se necesitan al menos 5 jugadores para empezar.",
            "too many players": "Hay más de 10 jugadores.",
            "invalid role setup": s && `Con ${s.Players} jugadores hay ${s.GoodSlots} buenos y ${s.EvilSlots} malos, `
                + `pero se eligieron ${s.GoodRoles} roles buenos y ${s.EvilRoles} roles malos. `
                + "Esperá a que se unan más jugadores o creá la partida con menos roles especiales.",
        };
        alert(messages[r.error] || "No se pudo obtener tu personaje: " + r.error);
    };

    // Devuelve true si la partida empezó, para que la pantalla avance solo en ese caso.
    let startGame = () =>
        GameClient(state.player, state.token).startGame(state.game).then(resp => resp.json()).then(r => {
            if (r.error) {
                characterError(r);
                return false;
            }
            setState({...state, characterInfo: r.data});
            return true;
        });

    let getCharacterInfo = () =>
        GameClient(state.player, state.token).getCharacterInfo(state.game).then(resp => resp.json()).then(r =>
            r.error ? characterError(r) : setState({...state, characterInfo: r.data}));

    let getGame = () =>{
        if(state.player && state.game){
            return GameClient(state.player).getGame(state.game).then(resp => resp.json());
        }else {
            console.log("false promise",state)
            return Promise.resolve({data:{Players:[]}})
        }
    };


    let joinGame = (player, rawGame) => {
        const game = rawGame.trim().toUpperCase();
        return GameClient(player).joinGame(game).then(resp => resp.json())
        .then(r => {
            if (r.error) return alert(joinErrors[r.error] || "No se pudo unir a la partida: " + r.error);
            setState({player: player, game: game, token: r.data.Token, players: [...r.data.Players, r.data.Admin]});
        });
    };


    const customHistory = createBrowserHistory();
    return(<>
            <Route exact path="/" component={NewOrJoinGame}/>

            <Container maxWidth="sm">

            <Box m={2}>
                    <Router history={customHistory}/>
                    <Route exact path="/new" render={props =>
                        <NewGameForm  {...props} onCreate={createGame}/>
                    }/>
                    <Route exact path="/waiting" render={props =>
                        <Players game={state.game} players={state.players} getGame={getGame} getCharacterInfo={getCharacterInfo} withStartButton/> }/>

                    <Route exact path="/join" render={props =>
                        <JoinForm {...props} join={joinGame} />
                    }/>
                   <Route exact path="/join/:id" render={props =>
                        <JoinForm {...props} join={joinGame} gameId={props.match.params.id }/>
                    }/>


                    <Route exact path="/newGame" render={props =>
                        <BeginForm  {...props} game={state.game} player={state.player} start={startGame}  players={state.players} getGame={getGame}
                                    getCharacterInfo={getCharacterInfo}/>
                    }/>
                    <Route exact path="/game/character" render={props =>
                        <CharacterInfo  {...props} characterInfo={state.characterInfo}/>

                    }/>

            </Box>

        </Container>
        </>
    )
}