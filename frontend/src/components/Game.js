import Container from "@material-ui/core/Container";
import Box from "@material-ui/core/Box";
import {Route} from "react-router-dom";
import NewOrJoinGame from "./NewOrJoinElection";
import NewGameForm from "./newGameForm";
import JoinForm from "./JoinForm";
import WaitingRoom from "./WaitingRoom";
import CharacterInfo from "./CharacterInfo";
import Board from "./Board";
import ResumeGame from "./ResumeGame";
import React from "react";
import GameClient from "../model/GameClient";
import {apiRequest, errorMessage} from "../model/errors";
import {loadPrefs, rememberGame, savedToken, savePrefs} from "../model/prefs";

export const APP_STATE = 'APP_STATE';

// Estado del jugador en este navegador, guardado en localStorage para
// sobrevivir a recargas: {player, game, token, mode, plannedPlayers, characterInfo}.
const EMPTY_STATE = {player: '', game: '', token: '', mode: 'roles', admin: false, plannedPlayers: null, characterInfo: null};

function loadState() {
    try {
        return {...EMPTY_STATE, ...JSON.parse(window.localStorage.getItem(APP_STATE) || "{}")};
    } catch (e) {
        return EMPTY_STATE;
    }
}

export function Game() {
    const [state, setStateStored] = React.useState(loadState);

    const setState = (update) => setStateStored(prev => {
        const next = typeof update === "function" ? update(prev) : update;
        try {
            window.localStorage.setItem(APP_STATE, JSON.stringify(next));
        } catch (e) {
            // Sin localStorage (modo privado) la partida igual funciona hasta recargar.
        }
        return next;
    });

    // Todas las acciones devuelven una promesa con un mensaje de error, o
    // null si salió bien. Quien las llama decide a qué pantalla ir.

    // Si quien crea es el admin de la partida actual, es "jugar otra": el
    // servidor avisa en la partida anterior para que los demás se sumen.
    const createGame = (name, config, plannedPlayers) => {
        const rematch = state.admin && state.game ? {previous: state.game} : {};
        return apiRequest(GameClient(name, state.token).createGame({...config, ...rematch})).then(r => {
            if (r.error) return errorMessage(r);
            savePrefs({name, lastConfig: {mode: config.mode, roles: config.roles, players: plannedPlayers}});
            rememberGame(r.data.ID, name, r.data.Token);
            setState({...EMPTY_STATE, player: name, game: r.data.ID, token: r.data.Token, mode: r.data.Mode,
                admin: true, plannedPlayers});
            return null;
        });
    };

    // Si ya habías entrado a esa partida desde este celular, se manda tu token
    // y volvés a entrar aunque haya empezado. Si la partida ya empezó (o tu
    // nombre está tomado) pero el admin armó otra, te suma a la nueva: así
    // sirve el código o el link viejo.
    const joinGame = (name, rawCode, followNext = true) => {
        const game = rawCode.trim().toUpperCase();
        return apiRequest(GameClient(name, savedToken(game, name)).joinGame(game)).then(r => {
            if (followNext && (r.error === "game already started" || r.error === "player name already taken"))
                return apiRequest(GameClient(name).getGame(game)).then(g =>
                    g.data && g.data.NextGame ? joinGame(name, g.data.NextGame, false) : errorMessage(r));
            if (r.error) return errorMessage(r);
            savePrefs({name});
            rememberGame(game, name, r.data.Token);
            setState({...EMPTY_STATE, player: name, game, token: r.data.Token, mode: r.data.Mode,
                admin: r.data.Admin.Name === name});
            return null;
        });
    };

    const startGame = () =>
        apiRequest(GameClient(state.player, state.token).startGame(state.game)).then(r => {
            if (r.error) return errorMessage(r);
            setState(prev => ({...prev, characterInfo: r.data}));
            return null;
        });

    const loadCharacter = () =>
        apiRequest(GameClient(state.player, state.token).getCharacterInfo(state.game)).then(r => {
            if (r.error) return errorMessage(r);
            setState(prev => ({...prev, characterInfo: r.data}));
            return null;
        });

    // Acciones del tablero. El nuevo estado llega por el stream en vivo.
    const boardAction = (action, body) =>
        apiRequest(GameClient(state.player, state.token).boardAction(state.game, action, body))
            .then(r => r.error ? errorMessage(r) : null);
    const board = {
        proposeTeam: (team) => boardAction("team", {team}),
        voteTeam: (approved) => boardAction("team-vote", {approved}),
        voteMission: (success) => boardAction("mission-vote", {success}),
        assassinate: (target) => boardAction("assassinate", {target}),
    };

    const leaveGame = () => setState(EMPTY_STATE);

    // "Jugar otra": el admin va a Nueva partida con la configuración anterior
    // y la cantidad de jugadores que hubo; los demás se suman a la nueva con
    // su mismo nombre.
    const rematch = {
        prepare: (players) => {
            const prefs = loadPrefs();
            savePrefs({lastConfig: {...(prefs.lastConfig || {mode: state.mode}), players}});
        },
        join: (nextGame) => joinGame(state.player, nextGame),
    };

    // Para el polling de respaldo de la sala de espera.
    const getGame = () => apiRequest(GameClient(state.player).getGame(state.game));

    return (<>
            <Route exact path="/" render={props =>
                <NewOrJoinGame resume={<ResumeGame {...props} onJoin={joinGame}/>}/>
            }/>

            <Container maxWidth="sm">
                <Box my={2}>
                    <Route exact path="/new" render={props =>
                        <NewGameForm {...props} onCreate={createGame}/>
                    }/>
                    <Route exact path={["/join", "/join/:id"]} render={props =>
                        <JoinForm {...props} onJoin={joinGame} gameId={props.match.params.id}/>
                    }/>
                    {/* /newGame era la sala del admin y /waiting la de los demás: ahora es la misma pantalla. */}
                    <Route exact path={["/newGame", "/waiting"]} render={props =>
                        <WaitingRoom {...props} state={state} getGame={getGame}
                                     onStart={startGame} onLoadCharacter={loadCharacter} onLeave={leaveGame}/>
                    }/>
                    <Route exact path="/game/board" render={props =>
                        <Board {...props} state={state} getGame={getGame} actions={board} rematch={rematch}
                               onLoadCharacter={loadCharacter} onLeave={leaveGame}/>
                    }/>
                    <Route exact path="/game/character" render={props =>
                        <CharacterInfo {...props} state={state} onLeave={leaveGame} getGame={getGame} rematch={rematch}/>
                    }/>
                </Box>
            </Container>
        </>
    )
}
