import React from 'react';
import Dialog from "@material-ui/core/Dialog/Dialog";
import DialogTitle from "@material-ui/core/DialogTitle/DialogTitle";
import DialogContent from "@material-ui/core/DialogContent/DialogContent";
import DialogActions from "@material-ui/core/DialogActions/DialogActions";
import Button from "@material-ui/core/Button/Button";
import Typography from "@material-ui/core/Typography/Typography";
import Table from "@material-ui/core/Table/Table";
import TableHead from "@material-ui/core/TableHead/TableHead";
import TableBody from "@material-ui/core/TableBody/TableBody";
import TableRow from "@material-ui/core/TableRow/TableRow";
import TableCell from "@material-ui/core/TableCell/TableCell";
import useMediaQuery from "@material-ui/core/useMediaQuery/useMediaQuery";
import {useTheme} from "@material-ui/core/styles";
import {MISSION_TEAM_SIZES, needsTwoFails, PLAYER_COUNTS, RULES_URL, TEAM_SIZES} from "../model/rules";
import {evilColor, goodColor} from "./CharacterInfo";

const cell = {padding: "6px 8px", textAlign: "center"};
const highlight = {backgroundColor: "rgba(21, 102, 104, 0.12)", fontWeight: "bold"};

// Tabla de jugadores por misión. Si se pasa `players`, muestra solo esa fila.
export function MissionTable({players}) {
    const rows = players ? [players] : PLAYER_COUNTS;
    return <div style={{overflowX: "auto"}}>
        <Table size="small">
            <TableHead>
                <TableRow>
                    <TableCell style={cell}>Jugadores</TableCell>
                    <TableCell style={cell}>
                        <span style={{color: goodColor}}>Buenos</span> / <span style={{color: evilColor}}>Malos</span>
                    </TableCell>
                    {[1, 2, 3, 4, 5].map(m => <TableCell key={m} style={cell}>M{m}</TableCell>)}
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
        <Typography variant="caption" color="textSecondary">
            * Con 7 o más jugadores, la 4ª misión solo fracasa si hay dos cartas de fracaso.
        </Typography>
    </div>;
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
            <Typography variant="subtitle1" gutterBottom><b>Cómo se juega</b></Typography>
            <ol style={{paddingLeft: 20, marginTop: 0}}>
                {steps.map((s, i) => <li key={i}><Typography variant="body2" paragraph>{s}</Typography></li>)}
            </ol>

            <Typography variant="subtitle1" gutterBottom><b>Jugadores por misión</b></Typography>
            <MissionTable/>
        </DialogContent>
        <DialogActions>
            <Button href={RULES_URL} target="_blank" rel="noopener noreferrer" color="secondary">
                Reglamento completo
            </Button>
            <Button onClick={onClose} color="primary" variant="contained">Cerrar</Button>
        </DialogActions>
    </Dialog>;
}
