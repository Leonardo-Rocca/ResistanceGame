import React from 'react';
import Button from "@material-ui/core/Button";
import Box from "@material-ui/core/Box";
import TextField from "@material-ui/core/TextField";
import MenuItem from "@material-ui/core/MenuItem";
import Typography from "@material-ui/core/Typography";
import Chip from "@material-ui/core/Chip";
import ButtonBase from "@material-ui/core/ButtonBase";
import StyleIcon from "@material-ui/icons/Style";
import FortIcon from "@material-ui/icons/AccountBalance";
import ActionButton, {useAction} from "./ActionButton";
import {lastConfig, loadPrefs} from "../model/prefs";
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
import {evilColor, goodColor, m3} from "../theme";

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
        {warnings.map(w => <Typography key={w} variant="caption" color="textSecondary" display="block"><span role="img" aria-label="Atención">⚠️</span> {w}</Typography>)}
        <Box mt={2}>
            <Typography variant="body2"><b>Jugadores por misión</b></Typography>
            <MissionTable players={players}/>
        </Box>
    </Box>;
}

export const MODES = [
    {value: "roles", title: "Solo repartir roles", icon: StyleIcon,
        description: "Tenés el juego de mesa: la app solo reparte los roles."},
    {value: "full", title: "Partida completa", icon: FortIcon,
        description: "Sin tablero: misiones, líder y votos secretos en la app."},
];

function ModeOption({mode, selected, onSelect}) {
    const Icon = mode.icon;
    return <ButtonBase focusRipple onClick={onSelect} role="radio" aria-checked={selected}
                       style={{flex: 1, borderRadius: 12, textAlign: "left", alignItems: "stretch"}}>
        <Box p={1.5} width="100%" borderRadius={12} border={selected ? 2 : 1}
             borderColor={selected ? "primary.main" : "divider"}
             style={{backgroundColor: selected ? m3.secondaryContainer : "transparent"}}>
            <Icon color={selected ? "primary" : "action"}/>
            <Typography variant="subtitle2" style={{fontWeight: 600}}>{mode.title}</Typography>
            <Typography variant="caption" color="textSecondary" component="p">{mode.description}</Typography>
        </Box>
    </ButtonBase>;
}

export default function NewGameForm(props) {
    // Arranca con la configuración de la última partida creada en este celular
    // (para "jugar otra") y con el último nombre usado.
    const [last] = React.useState(lastConfig);
    const [mode, setMode] = React.useState(last ? last.mode : "roles");
    const [players, setPlayers] = React.useState(last ? last.players : DEFAULT_PLAYERS);
    const [selection, setSelection] = React.useState(() =>
        selectionFor(last && last.roles ? last.roles : RECOMMENDED_ROLES[last ? last.players : DEFAULT_PLAYERS]));
    const [name, setName] = React.useState(() => loadPrefs().name || "");
    const action = useAction();

    const roles = selection.filter(s => s.quantity > 0).map(s => s.character);
    const recommended = RECOMMENDED_ROLES[players];
    const setup = computeSetup(players, roles);

    const changePlayers = (n) => {
        setPlayers(n);
        setSelection(selectionFor(RECOMMENDED_ROLES[n]));
    };

    const valid = name.trim() !== '' && !setup.error;
    const submit = (e) => {
        e.preventDefault();
        if (!valid) return;
        action.run(() => props.onCreate(name.trim(), {roles, mode}, players).then(err => {
            if (!err) props.history.push("/newGame");
            return err;
        }));
    };

    return (
        <form onSubmit={submit} noValidate>
            <Typography variant="h4" component="h1" gutterBottom>Nueva partida</Typography>
            <div style={{display: 'flex', flexDirection: 'column'}}>
                {last && <Typography variant="body2" color="textSecondary" paragraph>
                    Cargamos la configuración de tu última partida. Cambiá lo que quieras.
                </Typography>}
                <TextField required id="newName" label="Tu nombre" value={name} autoFocus={!name} fullWidth
                           autoComplete="nickname" inputProps={{maxLength: 30}}
                           onChange={e => setName(e.target.value)}/>

                <Box mt={3} display="flex" role="radiogroup" aria-label="Modo de juego">
                    {MODES.map((m, i) => <Box key={m.value} display="flex" flex={1} ml={i ? 1 : 0}>
                        <ModeOption mode={m} selected={mode === m.value} onSelect={() => setMode(m.value)}/>
                    </Box>)}
                </Box>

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

                <ActionButton action={action} label="Crear partida" type="submit" disabled={!valid}/>
            </div>
        </form>);
}
