import React from 'react';
import Box from "@material-ui/core/Box";
import Button from "@material-ui/core/Button";
import Container from "@material-ui/core/Container";
import Typography from "@material-ui/core/Typography";
import ActionButton, {useAction} from "./ActionButton";
import GameClient from "../model/GameClient";
import {apiRequest} from "../model/errors";
import {forgetLastGame, lastGame} from "../model/prefs";
import useLiveGame from "../model/useLiveGame";
import {m3} from "../theme";

// Aviso en la portada para quien salió de una partida: volver a entrar, o
// sumarse a la siguiente si el admin armó otra mientras tanto. Está en vivo,
// así que aparece aunque el admin la arme después de que saliste.
export default function ResumeGame({onJoin, history}) {
    const [saved, setSaved] = React.useState(lastGame);
    const getGame = () => apiRequest(GameClient(saved.player).getGame(saved.code));
    const {game, notFound} = useLiveGame(saved && saved.code, getGame);
    const action = useAction();
    if (!saved || notFound || !game) return null;

    const next = game.NextGame;
    const finished = game.Board && game.Board.Phase === "FINISHED";
    const join = () => action.run(() => onJoin(saved.player, next || saved.code).then(err => {
        if (!err) history.push("/waiting");
        return err;
    }));
    const hide = () => {
        forgetLastGame();
        setSaved(null);
    };

    let title, label;
    if (next) {
        title = `${game.Admin.Name} armó otra partida`;
        label = `Unirme como ${saved.player}`;
    } else if (finished) {
        title = `Tu última partida (${saved.code}) terminó`;
        label = "Ver el resultado";
    } else {
        title = game.Started ? `Tenés una partida en curso: ${saved.code}` : `Estás en la sala de la partida ${saved.code}`;
        label = `Volver como ${saved.player}`;
    }

    return <Container maxWidth="sm">
        <Box p={2} my={2} borderRadius={12} textAlign="center" role="status"
             style={{backgroundColor: m3.secondaryContainer}}>
            <Typography style={{fontWeight: 600}}>{title}</Typography>
            <ActionButton action={action} label={label} onClick={join}/>
            <Button size="small" onClick={hide}>Ocultar</Button>
        </Box>
    </Container>;
}
