import React from 'react';
import Box from "@material-ui/core/Box";
import Button from "@material-ui/core/Button";
import Typography from "@material-ui/core/Typography";
import List from "@material-ui/core/List";
import ListItem from "@material-ui/core/ListItem";
import ListItemAvatar from "@material-ui/core/ListItemAvatar";
import ListItemText from "@material-ui/core/ListItemText";
import Avatar from "@material-ui/core/Avatar";
import Chip from "@material-ui/core/Chip";
import CircularProgress from "@material-ui/core/CircularProgress";
import {Link} from "react-router-dom";
import ShareGame from "./ShareGame";
import ActionButton, {useAction} from "./ActionButton";
import useLiveGame from "../model/useLiveGame";
import {liveColor} from "../theme";
import {MAX_PLAYERS, MIN_PLAYERS} from "../model/rules";
import {useHeading} from "./landing/preview";

function NoGame({message}) {
    return <Box textAlign="center" my={4}>
        <Typography paragraph>{message}</Typography>
        <Button variant="contained" color="primary" component={Link} to="/">Volver al inicio</Button>
    </Box>;
}

function PlayerList({players, admin, me}) {
    return <List dense>
        {players.map(p => <ListItem key={p.Name}>
            <ListItemAvatar><Avatar>{p.Name.charAt(0).toUpperCase()}</Avatar></ListItemAvatar>
            <ListItemText primary={<>
                {p.Name}{p.Name === me && <Typography component="span" color="textSecondary"> (vos)</Typography>}
            </>}/>
            {p.Name === admin && <Chip size="small" label="Admin" color="primary" variant="outlined"/>}
        </ListItem>)}
    </List>;
}

// Parte visual de la sala de espera: solo recibe datos y callbacks, así la
// usan tanto la app (WaitingRoom) como la landing (con datos de ejemplo).
// onStart y onOpenCharacter devuelven una promesa con un error o null.
export function WaitingRoomView({code, game, me, plannedPlayers, live, onStart, onOpenCharacter}) {
    const action = useAction();
    const h1 = useHeading("h1"), h2 = useHeading("h2");
    const isAdmin = game ? game.Admin.Name === me : false;
    const players = game ? [game.Admin, ...game.Players] : [];
    const count = players.length;
    const missing = Math.max(0, MIN_PLAYERS - count);

    let footer;
    if (!game) {
        footer = <Box textAlign="center" my={2}><CircularProgress/></Box>;
    } else if (game.Started) {
        // Si es el admin y recargó la página, también ve su personaje así.
        footer = <ActionButton action={action} label={game.Mode === "full" ? "Ir al tablero" : "Ver mi personaje"} onClick={() => action.run(onOpenCharacter)}/>;
    } else if (isAdmin) {
        footer = <>
            <ActionButton action={action} label="Comenzar partida" disabled={missing > 0}
                          onClick={() => action.run(onStart)}/>
            {missing > 0 && <Typography variant="body2" color="textSecondary" align="center">
                {missing === 1 ? "Falta 1 jugador" : `Faltan ${missing} jugadores`} para el mínimo de {MIN_PLAYERS}.
            </Typography>}
        </>;
    } else {
        footer = <Box display="flex" alignItems="center" justifyContent="center" my={3}>
            <CircularProgress size={20}/>
            <Typography style={{marginLeft: 12}}>Esperando a que {game.Admin.Name} empiece la partida…</Typography>
        </Box>;
    }

    const planned = isAdmin && plannedPlayers;
    const countLabel = planned
        ? `${count} de ${planned} jugadores`
        : `${count} ${count === 1 ? "jugador" : "jugadores"}`;

    return <Box>
        <Box textAlign="center" mb={2}>
            <Typography variant="overline" color="textSecondary">Código de la partida</Typography>
            <Typography variant="h3" component={h1} style={{letterSpacing: "0.15em"}}>{code}</Typography>
            {game && <Chip size="small" label={game.Mode === "full" ? "Partida completa: se juega en la app" : "Solo reparto de roles"}/>}
        </Box>

        {isAdmin && !game.Started && <ShareGame game={code}/>}

        <Box p={2} border={1} borderColor="divider" borderRadius={4}>
            <Box display="flex" justifyContent="space-between" alignItems="baseline">
                <Typography variant="h6" component={h2}>{countLabel}</Typography>
                {live && <Typography variant="caption" style={{color: liveColor}}>● En vivo</Typography>}
            </Box>
            {count >= MAX_PLAYERS && <Typography variant="body2" color="textSecondary">La partida está completa.</Typography>}
            <PlayerList players={players} admin={game && game.Admin.Name} me={me}/>
        </Box>

        {footer}
    </Box>;
}

// Sala de espera de una partida, para el admin y para los demás jugadores.
// Se actualiza en vivo (useLiveGame).
export default function WaitingRoom({state, getGame, onStart, onLoadCharacter, history}) {
    const {game, live, notFound} = useLiveGame(state.game, getGame);

    // Cuando el admin empieza, los demás pasan solos a la pantalla de juego
    // (personaje o tablero): el personaje llega oculto, así que nadie lo ve
    // sin querer. Si la carga falla se quedan acá, con el botón y el error.
    // El admin no lo necesita: ya navega al tocar "Comenzar partida".
    // En la partida completa el personaje está en el tablero (en una tarjeta oculta).
    const gameScreen = state.mode === "full" ? "/game/board" : "/game/character";
    const autoAdvance = Boolean(game && game.Started && game.Admin.Name !== state.player);
    React.useEffect(() => {
        if (!autoAdvance) return;
        let cancelled = false;
        onLoadCharacter().then(err => {
            if (!err && !cancelled) history.replace(gameScreen);
        });
        return () => { cancelled = true; };
    }, [autoAdvance]); // eslint-disable-line react-hooks/exhaustive-deps

    if (!state.game) return <NoGame message="No estás en ninguna partida."/>;
    if (notFound) return <NoGame message="Esta partida ya no existe. Puede que haya pasado mucho tiempo sin actividad."/>;

    const thenShowCharacter = (load) => () => load().then(err => {
        if (!err) history.push(gameScreen);
        return err;
    });

    return <WaitingRoomView code={state.game} game={game} me={state.player} plannedPlayers={state.plannedPlayers}
                            live={live} onStart={thenShowCharacter(onStart)}
                            onOpenCharacter={thenShowCharacter(onLoadCharacter)}/>;
}
