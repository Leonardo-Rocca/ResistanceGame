import React from 'react';
import Dialog from "@material-ui/core/Dialog";
import DialogTitle from "@material-ui/core/DialogTitle";
import DialogContent from "@material-ui/core/DialogContent";
import DialogActions from "@material-ui/core/DialogActions";
import Button from "@material-ui/core/Button";
import Typography from "@material-ui/core/Typography";
import Table from "@material-ui/core/Table";
import TableHead from "@material-ui/core/TableHead";
import TableBody from "@material-ui/core/TableBody";
import TableRow from "@material-ui/core/TableRow";
import TableCell from "@material-ui/core/TableCell";
import useMediaQuery from "@material-ui/core/useMediaQuery";
import {useTheme} from "@material-ui/core/styles";
import List from "@material-ui/core/List";
import ListItem from "@material-ui/core/ListItem";
import ListItemAvatar from "@material-ui/core/ListItemAvatar";
import ListItemText from "@material-ui/core/ListItemText";
import Avatar from "@material-ui/core/Avatar";
import {MISSION_TEAM_SIZES, needsTwoFails, PLAYER_COUNTS, roleName, RULES_URL, TEAM_SIZES} from "../model/rules";
import {allDescriptions, getGoodOrEvil, getThumb, GOOD_TEAM} from "../model/constants";
import {evilColor, goodColor} from "../theme";

const cell = {padding: "6px 8px", textAlign: "center"};
const highlight = {backgroundColor: "rgba(13, 71, 161, 0.1)", fontWeight: "bold"};

// Tabla de jugadores por misión. Si se pasa `players`, muestra solo esa fila.
export function MissionTable({players}) {
    const rows = players ? [players] : PLAYER_COUNTS;
    return <div style={{overflowX: "auto"}}>
        <Table size="small">
            <TableHead>
                <TableRow>
                    <TableCell style={cell} rowSpan={2}>Jugadores</TableCell>
                    <TableCell style={cell} rowSpan={2}>
                        <span style={{color: goodColor}}>Buenos</span> / <span style={{color: evilColor}}>Malos</span>
                    </TableCell>
                    <TableCell style={{...cell, borderBottom: "none", paddingBottom: 0}} colSpan={5}>
                        Integrantes de cada misión
                    </TableCell>
                </TableRow>
                <TableRow>
                    {[1, 2, 3, 4, 5].map(m => <TableCell key={m} style={cell}>{m}ª</TableCell>)}
                </TableRow>
            </TableHead>
            <TableBody>
                {rows.map(n => <TableRow key={n}>
                    <TableCell style={cell}>{n}</TableCell>
                    <TableCell style={cell}>
                        <span style={{color: goodColor}}>{TEAM_SIZES[n].good}</span> / <span
                        style={{color: evilColor}}>{TEAM_SIZES[n].evil}</span>
                    </TableCell>
                    {MISSION_TEAM_SIZES[n].map((size, i) =>
                        <TableCell key={i} style={needsTwoFails(n, i) ? {...cell, ...highlight} : cell}>
                            {size}{needsTwoFails(n, i) && "*"}
                        </TableCell>)}
                </TableRow>)}
            </TableBody>
        </Table>
        {/* La nota solo aplica si alguna fila tiene la misión de dos fracasos;
            con una sola fila (el formulario de nueva partida) ya no hace falta
            aclarar desde cuántos jugadores. */}
        {rows.some(n => needsTwoFails(n, 3)) && <Typography variant="caption" color="textSecondary">
            {players
                ? "* La 4ª misión solo fracasa si hay dos cartas de fracaso."
                : "* Con 7 o más jugadores, la 4ª misión solo fracasa si hay dos cartas de fracaso."}
        </Typography>}
    </div>;
}

// Lista de personajes con retrato, nombre (color del bando) y descripción.
export function RoleList() {
    return <List>
        {allDescriptions.map(({description, character}) => {
            const color = getGoodOrEvil(character) === GOOD_TEAM ? goodColor : evilColor;
            return <ListItem key={character} alignItems="flex-start" disableGutters>
                <ListItemAvatar>
                    <Avatar alt={roleName(character)} src={getThumb(character)}/>
                </ListItemAvatar>
                <ListItemText primaryTypographyProps={{component: "h3"}}
                              primary={<span style={{color, fontWeight: 600}}>{roleName(character)}</span>}
                              secondary={description}/>
            </ListItem>;
        })}
    </List>;
}

const steps = [
    "Se reparten los personajes en secreto. Los buenos (leales a Arturo) quieren que las misiones salgan bien; los malos (esbirros de Mordred) se conocen entre sí y quieren sabotearlas.",
    "En cada ronda, el líder propone un equipo para la misión. La cantidad de integrantes depende de la misión y de cuántos juegan (ver tabla).",
    "Todos votan a la vez si aprueban el equipo, incluido el líder. Se aprueba si vota a favor más de la mitad; un empate lo rechaza.",
    "Si se rechaza, el liderazgo pasa al siguiente jugador en sentido horario, que propone otro equipo. Con 5 rechazos seguidos ganan los malos.",
    "Si se aprueba, cada integrante del equipo juega en secreto Éxito o Fracaso. Los buenos siempre juegan Éxito; los malos pueden elegir.",
    "Una sola carta de Fracaso hace fracasar la misión (salvo la 4ª misión con 7 o más jugadores, que necesita dos).",
    "Los malos ganan apenas fracasan 3 misiones. Si salen bien 3 misiones, el Asesino tiene una última oportunidad: si adivina quién es Merlín, ganan los malos; si no, ganan los buenos.",
];

export default function RulesDialog({open, onClose}) {
    const theme = useTheme();
    const fullScreen = useMediaQuery(theme.breakpoints.down("xs"));

    return <Dialog open={open} onClose={onClose} fullScreen={fullScreen} maxWidth="sm" scroll="paper"
                   aria-labelledby="rules-title">
        <DialogTitle id="rules-title">Reglas de Avalon</DialogTitle>
        <DialogContent dividers>
            <Typography variant="subtitle1" component="h3" gutterBottom><b>Cómo se juega</b></Typography>
            <ol style={{paddingLeft: 20, marginTop: 0}}>
                {steps.map((s, i) => <li key={i}><Typography variant="body2" paragraph>{s}</Typography></li>)}
            </ol>

            <Typography variant="subtitle1" component="h3" gutterBottom><b>Jugadores por misión</b></Typography>
            <MissionTable/>

            <Typography variant="subtitle1" component="h3" gutterBottom style={{marginTop: 24}}><b>Personajes</b></Typography>
            <RoleList/>
        </DialogContent>
        <DialogActions>
            <Button href={RULES_URL} target="_blank" rel="noopener noreferrer" color="secondary">
                Reglamento completo
            </Button>
            <Button onClick={onClose} color="primary" variant="contained">Cerrar</Button>
        </DialogActions>
    </Dialog>;
}
