import React from 'react';
import {Link} from "react-router-dom";
import Box from "@material-ui/core/Box";
import Button from "@material-ui/core/Button";
import Typography from "@material-ui/core/Typography";
import Dialog from "@material-ui/core/Dialog";
import DialogTitle from "@material-ui/core/DialogTitle";
import DialogContent from "@material-ui/core/DialogContent";
import DialogContentText from "@material-ui/core/DialogContentText";
import DialogActions from "@material-ui/core/DialogActions";
import {evilColor} from "../theme";
import RoleCard from "./RoleCard";
import {NextGameBanner, RematchButton} from "./Rematch";
import useLiveGame from "../model/useLiveGame";

// Parte visual de la pantalla del personaje: solo recibe datos y callbacks,
// así la usan tanto la app (CharacterInfo) como la landing. `initiallyRevealed`
// es para mostrarla destapada en la landing.
export function CharacterView({player, game, mode, characterInfo, initiallyRevealed = false, onLeave, extraActions}) {
    const [confirmLeave, setConfirmLeave] = React.useState(false);

    return <Box>
        <Typography variant="overline" color="textSecondary" display="block" align="center">
            {player} · partida {game}
        </Typography>

        <RoleCard characterInfo={characterInfo} me={player} initiallyRevealed={initiallyRevealed}/>

        {mode === "full" && <Box mt={3}>
            <Button variant="contained" color="primary" size="large" fullWidth component={Link} to="/game/board">
                Ir al tablero
            </Button>
        </Box>}

        {extraActions}

        <Box mt={4} textAlign="center">
            <Button size="small" color="default" onClick={() => setConfirmLeave(true)}>Salir de la partida</Button>
        </Box>

        <Dialog open={confirmLeave} onClose={() => setConfirmLeave(false)} aria-labelledby="leave-title">
            <DialogTitle id="leave-title">¿Salir de la partida?</DialogTitle>
            <DialogContent>
                <DialogContentText>
                    La partida sigue para los demás. Podés volver desde el inicio o entrando con el mismo código y nombre.
                </DialogContentText>
            </DialogContent>
            <DialogActions>
                <Button onClick={() => setConfirmLeave(false)} color="primary" autoFocus>Cancelar</Button>
                <Button onClick={onLeave} style={{color: evilColor}}>Salir</Button>
            </DialogActions>
        </Dialog>
    </Box>;
}

export default function CharacterInfo({state, onLeave, getGame, rematch, history}) {
    const characterInfo = state.characterInfo;
    // En vivo para enterarse si el admin armó otra partida.
    const {game} = useLiveGame(state.game, getGame);

    if (!characterInfo || !characterInfo.Info) return <Box textAlign="center" my={4}>
        <Typography paragraph>Todavía no tenés personaje.</Typography>
        <Button variant="contained" color="primary" component={Link} to={state.game ? "/waiting" : "/"}>
            {state.game ? "Volver a la sala" : "Volver al inicio"}
        </Button>
    </Box>;

    // En el modo "solo roles" la app no sabe cuándo termina la partida: el
    // admin puede armar otra desde acá. En el modo completo, desde el final del tablero.
    const isAdmin = game && game.Admin.Name === state.player;
    return <>
        <NextGameBanner game={game} me={state.player} onJoin={rematch.join} history={history}/>
        <CharacterView player={state.player} game={state.game} mode={state.mode} characterInfo={characterInfo}
                       onLeave={() => { onLeave(); history.push("/"); }}
                       extraActions={isAdmin && state.mode !== "full" &&
                       <RematchButton game={game} onPrepare={rematch.prepare} history={history}/>}/>
    </>;
}
