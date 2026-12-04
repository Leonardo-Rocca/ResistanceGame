import React from 'react';
import {Link} from "react-router-dom";
import Box from "@material-ui/core/Box";
import Button from "@material-ui/core/Button";
import ButtonBase from "@material-ui/core/ButtonBase";
import Typography from "@material-ui/core/Typography";
import List from "@material-ui/core/List";
import ListItem from "@material-ui/core/ListItem";
import ListItemAvatar from "@material-ui/core/ListItemAvatar";
import ListItemText from "@material-ui/core/ListItemText";
import Avatar from "@material-ui/core/Avatar";
import Dialog from "@material-ui/core/Dialog";
import DialogTitle from "@material-ui/core/DialogTitle";
import DialogContent from "@material-ui/core/DialogContent";
import DialogContentText from "@material-ui/core/DialogContentText";
import DialogActions from "@material-ui/core/DialogActions";
import LockIcon from '@material-ui/icons/Lock';
import VisibilityOffIcon from '@material-ui/icons/VisibilityOff';
import BeenhereIcon from '@material-ui/icons/Beenhere';
import WhatshotIcon from '@material-ui/icons/Whatshot';
import {getCharacterDesciption, getGoodOrEvil, getSource, GOOD_TEAM} from "../model/constants";
import {roleName} from "../model/rules";
import {evilColor, goodColor, m3} from "../theme";
import {useHeading} from "./landing/preview";
import {NextGameBanner, RematchButton} from "./Rematch";
import useLiveGame from "../model/useLiveGame";

// Lo que sabe cada personaje, como datos. Cada entrada tiene:
// - title: encabezado de la lista de nombres que manda el servidor (texto, o
//   función de esos nombres si depende de cuántos son);
// - empty: qué decir si no ve a nadie;
// - notes: aclaraciones por rol, que solo se muestran si ese rol está en la
//   partida (characterInfo.InPlay).
// Para un rol nuevo alcanza con agregar su entrada acá.
const EVIL_TEAM = {
    title: "Tus compañeros del mal",
    empty: "No conocés a ningún otro jugador del mal.",
    notes: {OBERON: "Oberón está en juego: es del mal, pero no lo conocés y no aparece en esta lista."},
};

const KNOWLEDGE = {
    MERLIN: {
        title: "Estos jugadores son del mal",
        empty: "No ves a ningún jugador del mal.",
        notes: {MORDRED: "Mordred está en juego y no aparece en esta lista: es del mal, pero no lo ves."},
    },
    PERCIVAL: {
        title: names => names.length > 1 ? "Uno es Merlín y el otro es Morgana" : "Este jugador es Merlín",
        empty: "No hay Merlín en esta partida.",
        notes: {MORGANA: "No sabés cuál es cuál: Morgana se hace pasar por Merlín."},
    },
    MINION: EVIL_TEAM,
    ASSASSIN: {...EVIL_TEAM, notes: {...EVIL_TEAM.notes, MERLIN: "Si los buenos completan tres misiones, elegís quién es Merlín."}},
    MORGANA: {...EVIL_TEAM, notes: {...EVIL_TEAM.notes, PERCIVAL: "Percival te ve como si fueras Merlín: aprovechalo."}},
    MORDRED: {...EVIL_TEAM, notes: {...EVIL_TEAM.notes, MERLIN: "Merlín no sabe que sos del mal."}},
    OBERON: {empty: "No conocés a los otros malos y ellos tampoco te conocen a vos."},
    SERVANT: {empty: "No tenés información sobre los demás. Prestá atención a los votos y a las misiones."},
};

// `info` es el mapa nombre → etiqueta que manda el servidor; se saca al
// propio jugador. Sin InPlay (estado guardado de una versión anterior) no se
// muestran notas, porque no se sabe si aplican.
function secretInfo({Character, Info, InPlay}, me) {
    const {title, empty, notes = {}} = KNOWLEDGE[Character] || KNOWLEDGE.SERVANT;
    const names = Object.keys(Info).filter(n => n !== me);
    return {
        // Sin nombres no hay lista (y no se devuelve 0, que React mostraría).
        title: names.length > 0 && title ? (typeof title === "function" ? title(names) : title) : null,
        names,
        empty: names.length === 0 ? empty : null,
        notes: Object.keys(notes).filter(role => (InPlay || []).includes(role)).map(role => notes[role]),
    };
}

function SecretInfo({characterInfo, me}) {
    const h3 = useHeading("h3");
    const {title, names, empty, notes} = secretInfo(characterInfo, me);
    return <Box mt={3} p={2} border={1} borderColor="divider" borderRadius={4}>
        <Typography variant="overline" color="textSecondary">Lo que sabés</Typography>
        {empty && <Typography>{empty}</Typography>}
        {title && <>
            <Typography variant="h6" component={h3}>{title}</Typography>
            <List dense>
                {names.map(n => <ListItem key={n} disableGutters>
                    <ListItemAvatar><Avatar>{n.charAt(0).toUpperCase()}</Avatar></ListItemAvatar>
                    <ListItemText primary={n}/>
                </ListItem>)}
            </List>
        </>}
        {notes.map(note => <Typography key={note} variant="body2" color="textSecondary" style={{marginTop: 4}}>
            {note}
        </Typography>)}
    </Box>;
}

// Dorso de la carta: el personaje queda oculto hasta que el jugador lo toca,
// para que no lo vea quien está al lado.
function CardBack({onReveal}) {
    return <ButtonBase onClick={onReveal} focusRipple style={{width: "100%", borderRadius: 12}}>
        <Box width="100%" py={10} px={3} borderRadius={12}
             style={{background: `linear-gradient(160deg, ${m3.brand} 0%, ${m3.primary} 100%)`, color: "#fff"}}>
            <LockIcon style={{fontSize: 56}}/>
            <Typography variant="h5" component="p" style={{marginTop: 16}}>Tocá para ver tu personaje</Typography>
            <Typography variant="body2" style={{marginTop: 8, opacity: 0.85}}>
                Asegurate de que nadie esté mirando tu pantalla.
            </Typography>
        </Box>
    </ButtonBase>;
}

function Revealed({characterInfo, me, onHide}) {
    const h2 = useHeading("h2");
    const character = characterInfo.Character;
    const isGood = getGoodOrEvil(character) === GOOD_TEAM;
    const color = isGood ? goodColor : evilColor;
    return <Box>
        <Box display="flex" alignItems="center" justifyContent="center" py={1} borderRadius={4}
             style={{backgroundColor: color, color: "#ffffff"}}>
            {isGood ? <BeenhereIcon/> : <WhatshotIcon/>}
            <Typography variant="h6" component="p" style={{marginLeft: 8, fontWeight: 700}}>
                {getGoodOrEvil(character)}
            </Typography>
        </Box>

        <Box display="flex" mt={2}>
            <img src={getSource(character)} alt={roleName(character)} width={120} height={170}
                 style={{width: 120, height: 170, objectFit: "cover", borderRadius: 8, flexShrink: 0}}/>
            <Box ml={2}>
                <Typography variant="h4" component={h2} style={{color}}>{roleName(character)}</Typography>
                <Typography variant="body2" color="textSecondary" style={{marginTop: 8}}>
                    {getCharacterDesciption(character)}
                </Typography>
            </Box>
        </Box>

        <SecretInfo characterInfo={characterInfo} me={me}/>

        <Box mt={2}>
            <Button variant="outlined" fullWidth size="large" onClick={onHide}>
                <VisibilityOffIcon style={{marginRight: 8}}/> Ocultar
            </Button>
        </Box>
    </Box>;
}

// Parte visual de la pantalla del personaje: solo recibe datos y callbacks,
// así la usan tanto la app (CharacterInfo) como la landing. `initiallyRevealed`
// es para mostrarla destapada en la landing.
export function CharacterView({player, game, mode, characterInfo, initiallyRevealed = false, onLeave, extraActions}) {
    const [revealed, setRevealed] = React.useState(initiallyRevealed);
    const [confirmLeave, setConfirmLeave] = React.useState(false);

    return <Box>
        <Typography variant="overline" color="textSecondary" display="block" align="center">
            {player} · partida {game}
        </Typography>

        {revealed
            ? <Revealed characterInfo={characterInfo} me={player} onHide={() => setRevealed(false)}/>
            : <CardBack onReveal={() => setRevealed(true)}/>}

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
                    Vas a dejar de ver tu personaje en este celular. La partida sigue para los demás.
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
