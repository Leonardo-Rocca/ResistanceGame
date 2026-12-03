import React from 'react';
import InputLabel from "@material-ui/core/InputLabel/InputLabel";
import Button from "@material-ui/core/Button/Button";
import Box from "@material-ui/core/Box/Box";
import TextField from "@material-ui/core/TextField/TextField";
import MenuItem from "@material-ui/core/MenuItem/MenuItem";
import Typography from "@material-ui/core/Typography/Typography";
import Chip from "@material-ui/core/Chip/Chip";
import {AdapterLink} from "./AdapterLink";
import SelectConfigurationList from "./SelectConfigurationList";
import {allDescriptions} from "../model/constants";
import {
    computeSetup,
    PLAYER_COUNTS,
    RECOMMENDED_ROLES,
    roleName,
    setupWarnings,
    SPECIAL_ROLES
} from "../model/rules";
import {MissionTable} from "./Rules";
import {evilColor, goodColor} from "./CharacterInfo";

const DEFAULT_PLAYERS = 5;

// Lista para SelectConfigurationList: solo roles especiales (Sirvientes y
// Esbirros se completan solos), marcando los de `roles`.
const selectionFor = (roles) => allDescriptions
    .filter(({character}) => SPECIAL_ROLES.includes(character))
    .map(a => ({...a, quantity: roles.includes(a.character) ? 1 : 0}));

const sameRoles = (a, b) => a.length === b.length && a.every(r => b.includes(r));

function TeamChips({label, color, roles, fillers, fillerRole}) {
    return <Box mb={1}>
        <Typography variant="body2" style={{color}}><b>{label}</b></Typography>
        <Box display="flex" flexWrap="wrap">
            {roles.map(r => <Box key={r} mr={0.5} mb={0.5}>
                <Chip size="small" label={roleName(r)} style={{borderColor: color, color}} variant="outlined"/>
            </Box>)}
            {fillers > 0 && <Box mr={0.5} mb={0.5}>
                <Chip size="small" label={`${fillers} × ${roleName(fillerRole)}`} variant="outlined"/>
            </Box>}
        </Box>
    </Box>;
}

function SetupSummary({players, roles}) {
    const setup = computeSetup(players, roles);
    const warnings = setupWarnings(roles);
    return <Box my={2}>
        <TeamChips label={`Buenos (${setup.size.good})`} color={goodColor} roles={setup.good}
                   fillers={setup.servants} fillerRole="SERVANT"/>
        <TeamChips label={`Malos (${setup.size.evil})`} color={evilColor} roles={setup.evil}
                   fillers={setup.minions} fillerRole="MINION"/>
        {setup.error && <Typography variant="body2" color="error">{setup.error}</Typography>}
        {warnings.map(w => <Typography key={w} variant="caption" color="textSecondary" display="block">⚠️ {w}</Typography>)}
        <Box mt={2}>
            <Typography variant="body2"><b>Jugadores por misión</b></Typography>
            <MissionTable players={players}/>
        </Box>
    </Box>;
}

export default function NewGameForm(props) {
    const [players, setPlayers] = React.useState(DEFAULT_PLAYERS);
    const [selection, setSelection] = React.useState(selectionFor(RECOMMENDED_ROLES[DEFAULT_PLAYERS]));
    const [name, setName] = React.useState("");

    const roles = selection.filter(s => s.quantity > 0).map(s => s.character);
    const recommended = RECOMMENDED_ROLES[players];
    const setup = computeSetup(players, roles);

    const changePlayers = (n) => {
        setPlayers(n);
        setSelection(selectionFor(RECOMMENDED_ROLES[n]));
    };

    const start = () => props.onCreate(name, {roles});

    return (
        <div className="d-flex p-2 bd-highlight">
            <h2>Nueva partida</h2>
            <div style={{display: 'flex', flexDirection: 'column'}} className="d-flex flex-column bd-highlight mb-3">
                <InputLabel required htmlFor="newName">Nombre del jugador</InputLabel>
                <TextField required id="newName" name="player" value={name}
                           onChange={e => setName(e.target.value)}/>

                <Box mt={3}>
                    <TextField select fullWidth id="players" label="Cantidad de jugadores" value={players}
                               onChange={e => changePlayers(Number(e.target.value))}
                               helperText="Elegí cuántos van a jugar para ver la configuración recomendada">
                        {PLAYER_COUNTS.map(n => <MenuItem key={n} value={n}>{n} jugadores</MenuItem>)}
                    </TextField>
                </Box>

                <Box mt={3} display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap">
                    <Typography variant="subtitle1"><b>Roles especiales</b></Typography>
                    {sameRoles(roles, recommended)
                        ? <Typography variant="caption" color="textSecondary">Configuración recomendada</Typography>
                        : <Button size="small" color="secondary" onClick={() => setSelection(selectionFor(recommended))}>
                            Usar recomendada
                        </Button>}
                </Box>
                <SelectConfigurationList selection={selection} setSelection={setSelection}/>

                <SetupSummary players={players} roles={roles}/>

                <Button variant="contained" color="primary" to="/newGame" onClick={start}
                        component={AdapterLink} disabled={name.trim() === '' || !!setup.error}
                        type="submit" className="btn btn-lg btn-primary">
                    Crear
                </Button>
            </div>
        </div>);
}
