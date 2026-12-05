import React from 'react';
import Box from "@material-ui/core/Box";
import ButtonBase from "@material-ui/core/ButtonBase";
import Switch from "@material-ui/core/Switch";
import FormControlLabel from "@material-ui/core/FormControlLabel";
import Typography from "@material-ui/core/Typography";
import List from "@material-ui/core/List";
import ListItem from "@material-ui/core/ListItem";
import ListItemAvatar from "@material-ui/core/ListItemAvatar";
import ListItemText from "@material-ui/core/ListItemText";
import Avatar from "@material-ui/core/Avatar";
import LockIcon from '@material-ui/icons/Lock';
import BeenhereIcon from '@material-ui/icons/Beenhere';
import WhatshotIcon from '@material-ui/icons/Whatshot';
import {getCharacterDesciption, getGoodOrEvil, getSource, GOOD_TEAM} from "../model/constants";
import {roleName} from "../model/rules";
import {accentOnDark, evilColor, goodColor, m3} from "../theme";
import {useHeading} from "./landing/preview";

// Tarjeta del personaje, la misma en la pantalla del personaje y en el
// tablero. Arranca oculta (los jugadores se sientan uno al lado del otro) y un
// switch la muestra u oculta. Las dos caras están apiladas en la misma celda
// de una grilla: la tarjeta mide lo que la cara más alta, así no cambia de
// tamaño al mostrarla ni empuja lo que está debajo.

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
const team = (character) => {
    const good = getGoodOrEvil(character) === GOOD_TEAM;
    return {label: getGoodOrEvil(character), color: good ? goodColor : evilColor, Icon: good ? BeenhereIcon : WhatshotIcon};
};

function Front({characterInfo, me}) {
    const h2 = useHeading("h2");
    const character = characterInfo.Character;
    const {label, color, Icon} = team(character);
    return <Box p={2}>
        <Box display="flex" alignItems="center" justifyContent="center" py={1} borderRadius={8}
             style={{backgroundColor: color, color: "#ffffff"}}>
            <Icon/>
            <Typography variant="h6" component="p" style={{marginLeft: 8, fontWeight: 700}}>{label}</Typography>
        </Box>
        <Box display="flex" mt={2} textAlign="left">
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
    </Box>;
}

// Dorso: también se puede tocar para mostrar el personaje (blanco más grande
// que el switch).
function Back({onReveal}) {
    return <ButtonBase onClick={onReveal} focusRipple style={{width: "100%", height: "100%"}}>
        <Box width="100%" height="100%" px={3} display="flex" flexDirection="column" alignItems="center"
             justifyContent="center"
             style={{background: `linear-gradient(160deg, ${m3.brand} 0%, ${m3.primary} 100%)`, color: "#fff",
                 boxShadow: `inset 0 0 0 8px ${m3.brand}, inset 0 0 0 9px ${accentOnDark}`}}>
            <LockIcon style={{fontSize: 56, color: accentOnDark}}/>
            <Typography variant="h5" component="p" style={{marginTop: 16}}>Tu personaje está oculto</Typography>
            <Typography variant="body2" style={{marginTop: 8, opacity: 0.85}}>
                Tocá para verlo. Asegurate de que nadie esté mirando tu pantalla.
            </Typography>
        </Box>
    </ButtonBase>;
}

// La cara que no se ve queda en la grilla para dar el tamaño, pero invisible
// (visibility: hidden la saca también de los lectores de pantalla y del foco).
function Face({visible, children}) {
    return <Box style={{gridArea: "1 / 1", visibility: visible ? "visible" : "hidden"}} aria-hidden={!visible}>
        {children}
    </Box>;
}

export default function RoleCard({characterInfo, me, initiallyRevealed = false}) {
    const [revealed, setRevealed] = React.useState(initiallyRevealed);
    return <Box border={1} borderColor="divider" borderRadius={16} overflow="hidden" bgcolor="background.paper">
        <Box display="flex" alignItems="center" justifyContent="space-between" pl={2} pr={1}
             style={{backgroundColor: m3.surfaceContainer}}>
            <Typography variant="subtitle2" color="textSecondary">Tu personaje</Typography>
            <FormControlLabel labelPlacement="start" label={<Typography variant="body2">{revealed ? "Visible" : "Oculto"}</Typography>}
                              control={<Switch color="primary" checked={revealed}
                                               onChange={e => setRevealed(e.target.checked)}/>}/>
        </Box>
        <Box display="grid">
            <Face visible={!revealed}><Back onReveal={() => setRevealed(true)}/></Face>
            <Face visible={revealed}><Front characterInfo={characterInfo} me={me}/></Face>
        </Box>
    </Box>;
}
