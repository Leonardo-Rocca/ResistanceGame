import React from 'react';
import Button from "@material-ui/core/Button/Button";
import List from "@material-ui/core/List/List";
import ListItem from "@material-ui/core/ListItem/ListItem";
import ChevronRightIcon from '@material-ui/icons/ChevronRight';
import SyncIcon from '@material-ui/icons/Sync';
import Typography from "@material-ui/core/Typography/Typography";
import {AdapterLink} from "./AdapterLink";

const POLL_INTERVAL = 3000;

// Lista de jugadores de la partida, actualizada en vivo con Server-Sent Events
// (GET /games/:id/events). Si el navegador no soporta EventSource o el stream
// falla del todo, vuelve a pedir el estado cada 3 segundos.
export default function PlayerListContainer(props) {
    const [started, setStarted] = React.useState(false);
    const [players, setPlayers] = React.useState([]);
    const [live, setLive] = React.useState(false);

    const apply = (game) => {
        setPlayers([...game.Players, game.Admin]);
        setStarted(game.Started);
    };

    const refresh = () => props.getGame().then(r => r.data && apply(r.data));

    React.useEffect(() => {
        if (!props.game) return;
        let poll = null;
        const startPolling = () => {
            if (!poll) poll = setInterval(refresh, POLL_INTERVAL);
        };

        if (!window.EventSource) {
            refresh();
            startPolling();
            return () => clearInterval(poll);
        }

        const source = new EventSource("/games/" + encodeURIComponent(props.game) + "/events");
        source.addEventListener("game", e => apply(JSON.parse(e.data)));
        source.onopen = () => setLive(true);
        source.onerror = () => {
            setLive(false);
            // CONNECTING: el navegador reintenta solo. CLOSED: el servidor
            // rechazó el stream (por ejemplo la partida no existe).
            if (source.readyState === EventSource.CLOSED) startPolling();
        };
        return () => {
            source.close();
            if (poll) clearInterval(poll);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.game]);

    function StartButton() {
        if (!started) return live ? null : <Button variant="outlined" onClick={refresh}>
            <SyncIcon/>
                Actualizar
        </Button>;

        return <div>
            <Typography variant="subtitle2">
                Espere a que todos los jugadores se hayan unido a la partida y haga click en comenzar
            </Typography>

            <Button variant="outlined" to="/game/character" onClick={props.getCharacterInfo} component={AdapterLink}>
                <ChevronRightIcon/>
                Comenzar
            </Button>
        </div>;
    }

    return <div>

        <PlayerList players={players} live={live}/>
        {props.withStartButton &&  StartButton()}
    </div>
}



 function PlayerList({players, live}) {
    return (
        <div>Esperando jugadores
            {live && <Typography variant="caption" style={{marginLeft: 8, color: "#2e7d32"}}>● En vivo</Typography>}

            <div className="d-flex p-2 bd-highlight">

                {players && <List component="nav" aria-label="main mailbox folders">
                    {players.map(player =>  <ListItem key={player.Name}>
                            {player.Name}
                        </ListItem>)
                    }
                </List>

                }

            </div>
        </div>);
}