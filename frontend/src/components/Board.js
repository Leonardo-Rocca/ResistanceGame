import React from 'react';
import {Link} from "react-router-dom";
import Box from "@material-ui/core/Box";
import Button from "@material-ui/core/Button";
import Typography from "@material-ui/core/Typography";
import Chip from "@material-ui/core/Chip";
import Avatar from "@material-ui/core/Avatar";
import Checkbox from "@material-ui/core/Checkbox";
import Radio from "@material-ui/core/Radio";
import List from "@material-ui/core/List";
import ListItem from "@material-ui/core/ListItem";
import ListItemAvatar from "@material-ui/core/ListItemAvatar";
import ListItemText from "@material-ui/core/ListItemText";
import ListItemSecondaryAction from "@material-ui/core/ListItemSecondaryAction";
import CircularProgress from "@material-ui/core/CircularProgress";
import CheckIcon from '@material-ui/icons/Check';
import CloseIcon from '@material-ui/icons/Close';
import LockIcon from '@material-ui/icons/Lock';
import ThumbUpIcon from '@material-ui/icons/ThumbUp';
import ThumbDownIcon from '@material-ui/icons/ThumbDown';
import ActionButton, {useAction} from "./ActionButton";
import useLiveGame from "../model/useLiveGame";
import {getGoodOrEvil, getThumb, GOOD_TEAM} from "../model/constants";
import {roleName} from "../model/rules";
import {accent, accentText, evilColor, goodColor, liveColor, m3} from "../theme";
import {useHeading} from "./landing/preview";
import {NextGameBanner, RematchButton} from "./Rematch";
import RoleCard from "./RoleCard";

const EVIL_ROLES = ["MINION", "ASSASSIN", "MORGANA", "MORDRED", "OBERON"];
const ordinal = (i) => ["1ª", "2ª", "3ª", "4ª", "5ª"][i];
const initial = (name) => name.charAt(0).toUpperCase();
const teamColor = (role) => getGoodOrEvil(role) === GOOD_TEAM ? goodColor : evilColor;

function Panel({children}) {
    return <Box p={2} mt={2} border={1} borderColor="divider" borderRadius={12} bgcolor="background.paper">
        {children}
    </Box>;
}

function Name({name, me}) {
    return <>{name}{name === me && <Typography component="span" color="textSecondary"> (vos)</Typography>}</>;
}

// Las 5 misiones: tamaño del equipo, resultado y cuál se juega ahora.
function MissionTrack({board}) {
    return <Box display="flex" justifyContent="space-between" mt={1}>
        {board.MissionSizes.map((size, i) => {
            const result = board.Results[i];
            const current = !result && i === board.Mission && board.Phase !== "FINISHED";
            const bg = result ? (result.Success ? goodColor : evilColor) : "transparent";
            const twoFails = i === 3 && board.Order.length >= 7;
            return <Box key={i} textAlign="center" width={56}>
                <Box width={48} height={48} mx="auto" borderRadius="50%" display="flex" alignItems="center"
                     justifyContent="center" border={current ? 3 : 1}
                     style={{borderColor: current ? accent : result ? bg : m3.outlineVariant,
                         backgroundColor: bg, color: result ? "#fff" : m3.onSurface}}
                     aria-label={`Misión ${i + 1}: ${size} jugadores${result ? (result.Success ? ", éxito" : ", fracaso") : ""}`}>
                    {result
                        ? (result.Success ? <CheckIcon/> : <CloseIcon/>)
                        : <Typography variant="h6" component="span">{size}</Typography>}
                </Box>
                <Typography variant="caption" color="textSecondary" display="block">
                    {result && !result.Success ? `${result.Fails} ✗` : ordinal(i)}
                </Typography>
                {twoFails && <Typography variant="caption" color="textSecondary" display="block"
                                         style={{lineHeight: 1}}>2 fracasos</Typography>}
            </Box>;
        })}
    </Box>;
}

function Rejections({count}) {
    return <Box display="flex" alignItems="center" justifyContent="center" mt={1}>
        <Typography variant="caption" color="textSecondary" style={{marginRight: 8}}>Rechazos seguidos</Typography>
        {[0, 1, 2, 3, 4].map(i => <Box key={i} width={12} height={12} mx={0.25} borderRadius="50%"
                                       border={1} borderColor={i < count ? evilColor : "divider"}
                                       style={{backgroundColor: i < count ? evilColor : "transparent"}}/>)}
    </Box>;
}

function LastResult({board}) {
    const last = board.Results[board.Results.length - 1];
    if (!last || board.Phase === "FINISHED") return null;
    const i = board.Results.length - 1;
    return <Box mt={2} p={1.5} borderRadius={12} textAlign="center"
                style={{backgroundColor: last.Success ? goodColor : evilColor, color: "#fff"}}>
        <Typography variant="subtitle1" component="p" style={{fontWeight: 600}}>
            {ordinal(i)} misión: {last.Success ? "¡Éxito!" : "Fracasó"}
        </Typography>
        <Typography variant="body2">
            {last.Fails === 0 ? "Ninguna carta de fracaso" : last.Fails === 1 ? "1 carta de fracaso" : `${last.Fails} cartas de fracaso`}
            {last.Success && last.Fails > 0 && " (hacían falta 2)"} · {last.Team.join(", ")}
        </Typography>
    </Box>;
}

function TeamChips({team, voted = [], me}) {
    return <Box display="flex" flexWrap="wrap" justifyContent="center" my={1}>
        {team.map(name => <Box key={name} m={0.5}>
            {voted.includes(name)
                ? <Chip label={name === me ? `${name} (vos)` : name}
                        avatar={<Avatar style={{backgroundColor: accentText, color: "#fff"}}><CheckIcon fontSize="small"/></Avatar>}
                        style={{backgroundColor: accent, color: m3.onSurface}}/>
                : <Chip label={name === me ? `${name} (vos)` : name} variant="outlined"
                        avatar={<Avatar>{initial(name)}</Avatar>}/>}
        </Box>)}
    </Box>;
}

// TEAM: el líder elige el equipo.
function PickTeam({board, me, actions}) {
    const size = board.MissionSizes[board.Mission];
    const [team, setTeam] = React.useState([]);
    const action = useAction();
    const toggle = (name) => setTeam(t => t.includes(name) ? t.filter(n => n !== name) : [...t, name]);

    return <>
        <Typography align="center">Elegí <b>{size} jugadores</b> para la misión. Podés incluirte.</Typography>
        <List dense>
            {board.Order.map(name => {
                const checked = team.includes(name);
                const full = !checked && team.length >= size;
                return <ListItem key={name} button disabled={full} onClick={() => toggle(name)}>
                    <ListItemAvatar><Avatar>{initial(name)}</Avatar></ListItemAvatar>
                    <ListItemText primary={<Name name={name} me={me}/>}/>
                    <ListItemSecondaryAction>
                        <Checkbox edge="end" color="primary" checked={checked} disabled={full}
                                  onChange={() => toggle(name)} inputProps={{"aria-label": name}}/>
                    </ListItemSecondaryAction>
                </ListItem>;
            })}
        </List>
        <ActionButton action={action} label={`Proponer equipo (${team.length}/${size})`}
                      disabled={team.length !== size} onClick={() => action.run(() => actions.proposeTeam(team))}/>
    </>;
}

// Cuántos votos a favor hacen falta: más de la mitad de la mesa.
const needed = (players) => Math.floor(players / 2) + 1;

// VOTE: todos votan desde la app si el equipo va a la misión. Tiene que quedar
// claro que esto no es la misión (todavía nadie juega Éxito o Fracaso) y que
// los votos se ven todos juntos al final, como al dar vuelta las fichas.
function TeamVote({board, me, actions}) {
    const action = useAction();
    const [myVote, setMyVote] = React.useState(null);
    const voted = board.Voted.includes(me);
    const players = board.Order.length;
    const lastChance = board.Rejections === 4;
    const vote = (approved) => action.run(() => actions.voteTeam(approved).then(error => {
        if (!error) setMyVote(approved);
        return error;
    }));

    return <>
        <Typography align="center">
            {board.Leader === me ? "Propusiste" : <><b>{board.Leader}</b> propone</>} este equipo
            para la {ordinal(board.Mission)} misión:
        </Typography>
        <TeamChips team={board.Team} me={me}/>
        <Box p={1.5} mb={2} borderRadius={12} bgcolor={m3.secondaryContainer}>
            <Typography variant="body2">
                <b>Votás si este equipo va a la misión.</b> Todavía no es la misión: nadie juega Éxito o Fracaso.
                Vota toda la mesa, incluido el líder. Los votos se muestran todos juntos cuando votaron
                los {players}, y el equipo va si lo aprueban {needed(players)} o más.
            </Typography>
        </Box>
        {lastChance && <Typography align="center" color="error" paragraph>
            <b>Es el 5º equipo: si se rechaza, ganan los malos.</b>
        </Typography>}
        {voted
            ? <Typography align="center" paragraph>
                <LockIcon fontSize="inherit"/>{" "}
                {myVote === null ? "Ya votaste." : <>Votaste <b>{myVote ? "Apruebo" : "Rechazo"}</b>.</>}
                {" "}Esperando a los demás.
            </Typography>
            : <Box display="flex" mb={1}>
                <Box flex={1} mr={1}>
                    <Button fullWidth size="large" variant="contained" disabled={action.busy}
                            style={{backgroundColor: liveColor, color: "#fff", minHeight: 64}}
                            onClick={() => vote(true)}>
                        <ThumbUpIcon style={{marginRight: 8}}/> Apruebo
                    </Button>
                </Box>
                <Box flex={1}>
                    <Button fullWidth size="large" variant="contained" disabled={action.busy}
                            style={{backgroundColor: evilColor, color: "#fff", minHeight: 64}}
                            onClick={() => vote(false)}>
                        <ThumbDownIcon style={{marginRight: 8}}/> Rechazo
                    </Button>
                </Box>
            </Box>}
        {action.error && <Typography color="error" role="alert" align="center">{action.error}</Typography>}
        <Typography variant="body2" align="center" color="textSecondary" style={{marginTop: 8}}>
            Votaron {board.Voted.length} de {players}
        </Typography>
        <TeamChips team={board.Order} voted={board.Voted} me={me}/>
    </>;
}

// Resultado de la última votación de equipo, con el voto de cada uno a la vista.
function VoteResult({vote, players}) {
    const yes = players.filter(n => vote.Votes[n]).length;
    return <Box mb={2} p={1.5} borderRadius={12} border={1} borderColor="divider">
        <Typography variant="body2" align="center" style={{fontWeight: 600}}>
            {vote.Approved ? "Equipo aprobado" : "Equipo rechazado"} ({yes} a {players.length - yes}) ·
            propuesto por {vote.Leader}: {vote.Team.join(", ")}
        </Typography>
        <Box display="flex" flexWrap="wrap" justifyContent="center" mt={1}>
            {players.map(name => {
                const approved = vote.Votes[name];
                const Icon = approved ? ThumbUpIcon : ThumbDownIcon;
                return <Box key={name} display="flex" alignItems="center" mx={1} my={0.25}>
                    <Icon fontSize="small" style={{color: approved ? liveColor : evilColor, marginRight: 4}}
                          aria-label={approved ? "aprobó" : "rechazó"}/>
                    <Typography variant="body2" component="span">{name}</Typography>
                </Box>;
            })}
        </Box>
    </Box>;
}

// MISSION: cada integrante juega Éxito o Fracaso en secreto. Los dos botones
// se ven igual para todos, como las dos cartas del juego físico: si se vieran
// distintos para buenos y malos, mirar el celular del vecino delataría su bando.
// Si un leal toca Fracaso, recién ahí se le avisa (el servidor también lo rechaza).
function MissionVote({board, me, role, actions}) {
    const action = useAction();
    const inTeam = board.Team.includes(me);
    const voted = board.Voted.includes(me);
    const loyal = role && !EVIL_ROLES.includes(role);
    const playFail = () => loyal
        ? action.setError("Sos leal a Arturo: los leales siempre juegan Éxito.")
        : action.run(() => actions.voteMission(false));
    const progress = <Typography align="center" color="textSecondary">
        Votaron {board.Voted.length} de {board.Team.length}.
    </Typography>;

    if (!inTeam) return <>
        <Typography align="center">El equipo está jugando la misión en secreto.</Typography>
        {progress}
    </>;
    if (voted) return <>
        <Typography align="center"><LockIcon fontSize="inherit"/> Tu carta está jugada.</Typography>
        {progress}
    </>;
    return <>
        <Typography align="center" paragraph>
            <b>Jugá tu carta.</b> Nadie va a saber qué elegiste: solo se muestra cuántos fracasos hubo.
        </Typography>
        <Box display="flex">
            <Box flex={1} mr={1}>
                <Button fullWidth size="large" variant="contained" disabled={action.busy || !role}
                        style={{backgroundColor: goodColor, color: "#fff", minHeight: 72}}
                        onClick={() => action.run(() => actions.voteMission(true))}>
                    <CheckIcon style={{marginRight: 8}}/> Éxito
                </Button>
            </Box>
            <Box flex={1}>
                <Button fullWidth size="large" variant="contained" disabled={action.busy || !role}
                        style={{backgroundColor: evilColor, color: "#fff", minHeight: 72}}
                        onClick={playFail}>
                    <CloseIcon style={{marginRight: 8}}/> Fracaso
                </Button>
            </Box>
        </Box>
        {action.error && <Typography color="error" role="alert" align="center">{action.error}</Typography>}
    </>;
}

// FINAL_GUESS: el Asesino elige a quién cree que es Merlín.
function FinalGuess({board, me, role, actions}) {
    const [target, setTarget] = React.useState(null);
    const action = useAction();
    if (role !== "ASSASSIN") return <>
        <Typography align="center" paragraph>
            Los buenos completaron 3 misiones, pero el Asesino tiene una última oportunidad: si adivina quién es
            Merlín, ganan los malos.
        </Typography>
        <Typography align="center" color="textSecondary">
            Los malos pueden revelarse y discutirlo en voz alta. Esperando al Asesino…
        </Typography>
    </>;
    return <>
        <Typography align="center">
            <b>Sos el Asesino.</b> Consultalo con los tuyos en voz alta y elegí quién creés que es Merlín.
        </Typography>
        <List dense>
            {board.Order.filter(n => n !== me).map(name => <ListItem key={name} button onClick={() => setTarget(name)}>
                <ListItemAvatar><Avatar>{initial(name)}</Avatar></ListItemAvatar>
                <ListItemText primary={name}/>
                <ListItemSecondaryAction>
                    <Radio edge="end" color="primary" checked={target === name} onChange={() => setTarget(name)}
                           inputProps={{"aria-label": name}}/>
                </ListItemSecondaryAction>
            </ListItem>)}
        </List>
        <ActionButton action={action} label={target ? `${target} es Merlín` : "Elegí a un jugador"} disabled={!target}
                      onClick={() => action.run(() => actions.assassinate(target))}/>
    </>;
}

const REASONS = {
    MISSIONS_FAILED: () => "Fracasaron 3 misiones.",
    REJECTIONS: () => "Se rechazaron 5 equipos seguidos.",
    MISSIONS_SUCCEEDED: () => "Se completaron 3 misiones.",
    MERLIN_KILLED: (b) => `El Asesino descubrió a Merlín: era ${b.Target}.`,
    MERLIN_SURVIVED: (b) => {
        const merlin = Object.keys(b.Roles).find(n => b.Roles[n] === "MERLIN");
        return `El Asesino eligió a ${b.Target}, pero Merlín era ${merlin}.`;
    },
};

function Finished({board, me, onLeave, endActions}) {
    const good = board.Winner === "GOOD";
    const color = good ? goodColor : evilColor;
    return <>
        <Box p={2} borderRadius={12} textAlign="center" style={{backgroundColor: color, color: "#fff"}}>
            <Typography variant="h5" component="p">{good ? "Ganan los leales a Arturo" : "Ganan los esbirros de Mordred"}</Typography>
            <Typography variant="body2">{(REASONS[board.Reason] || (() => ""))(board)}</Typography>
        </Box>
        <Typography variant="subtitle1" style={{marginTop: 16, fontWeight: 600}} align="center">Quién era quién</Typography>
        <List dense>
            {board.Order.map(name => {
                const role = board.Roles[name];
                return <ListItem key={name}>
                    <ListItemAvatar><Avatar alt={roleName(role)} src={getThumb(role)}/></ListItemAvatar>
                    <ListItemText primary={<Name name={name} me={me}/>}
                                  secondary={<span style={{color: teamColor(role), fontWeight: 600}}>{roleName(role)}</span>}/>
                </ListItem>;
            })}
        </List>
        {endActions}
        <Box mt={endActions ? 1 : 0}>
            <Button fullWidth size="large" variant={endActions ? "outlined" : "contained"} color="primary"
                    onClick={onLeave}>
                Volver al inicio
            </Button>
        </Box>
    </>;
}

// Tablero del modo "partida completa". El estado llega en vivo por el stream
// de la partida; cada jugador ve los controles que le tocan según la fase.
export default function Board({state, getGame, actions, rematch, onLoadCharacter, onLeave, history}) {
    const {game, live, notFound} = useLiveGame(state.game, getGame);
    const role = state.characterInfo && state.characterInfo.Character;

    // Después de recargar puede faltar el personaje; hace falta para saber
    // si podés jugar Fracaso o si sos el Asesino.
    React.useEffect(() => {
        if (state.game && !role) onLoadCharacter();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.game, role]);

    if (!state.game || notFound) return <Box textAlign="center" my={4}>
        <Typography paragraph>{notFound ? "Esta partida ya no existe." : "No estás en ninguna partida."}</Typography>
        <Button variant="contained" color="primary" component={Link} to="/">Volver al inicio</Button>
    </Box>;
    if (!game) return <Box textAlign="center" my={4}><CircularProgress/></Box>;
    if (!game.Board) return <Box textAlign="center" my={4}>
        <Typography paragraph>La partida todavía no empezó.</Typography>
        <Button variant="contained" color="primary" component={Link} to="/waiting">Ir a la sala</Button>
    </Box>;

    const isAdmin = game.Admin.Name === state.player;
    return <>
        <NextGameBanner game={game} me={state.player} onJoin={rematch.join} history={history}/>
        <BoardView code={state.game} board={game.Board} me={state.player} characterInfo={state.characterInfo} live={live}
                   actions={actions} onLeave={() => { onLeave(); history.push("/"); }}
                   endActions={isAdmin && <RematchButton game={game} onPrepare={rematch.prepare} history={history}/>}/>
    </>;
}

// Parte visual del tablero: solo recibe datos y callbacks, así la usan tanto
// la app (Board) como la landing (con datos de ejemplo). `actions` tiene
// proposeTeam, voteTeam, voteMission y assassinate, que devuelven una
// promesa con un error o null. `characterInfo` es el personaje del jugador
// (puede faltar un momento después de recargar): se muestra en una tarjeta
// oculta, para no tener que cambiar de pantalla.
export function BoardView({code, board, me, characterInfo, live, actions, onLeave, endActions}) {
    const role = characterInfo && characterInfo.Character;
    const h1 = useHeading("h1");
    const isLeader = board.Leader === me;
    const finished = board.Phase === "FINISHED";

    // La última votación se muestra mientras sigue siendo noticia: el equipo
    // rechazado (ahora arma otro líder), el aprobado que juega la misión, o el
    // quinto rechazo que terminó la partida.
    const vote = board.LastVote;
    const showVote = vote && vote.Mission === board.Mission && (
        (board.Phase === "TEAM" && !vote.Approved) || board.Phase === "MISSION"
        || (finished && board.Reason === "REJECTIONS"));

    let title, body;
    switch (board.Phase) {
        case "TEAM":
            title = isLeader ? "Sos el líder: armá el equipo" : `${board.Leader} está armando el equipo`;
            body = isLeader
                ? <PickTeam key={`${board.Mission}-${board.Rejections}`} board={board} me={me} actions={actions}/>
                : <Typography align="center" color="textSecondary">
                    Va a elegir {board.MissionSizes[board.Mission]} jugadores. Discutan quién debería ir.
                </Typography>;
            break;
        case "VOTE":
            title = "Votación: ¿este equipo va a la misión?";
            body = <TeamVote key={`${board.Mission}-${board.Rejections}`} board={board} me={me} actions={actions}/>;
            break;
        case "MISSION":
            title = "Misión en curso";
            body = <><TeamChips team={board.Team} voted={board.Voted} me={me}/>
                <MissionVote board={board} me={me} role={role} actions={actions}/></>;
            break;
        case "FINAL_GUESS":
            title = "La última oportunidad del Asesino";
            body = <FinalGuess board={board} me={me} role={role} actions={actions}/>;
            break;
        default:
            title = "Fin de la partida";
            body = <Finished board={board} me={me} onLeave={onLeave} endActions={endActions}/>;
    }

    return <Box>
        <Box display="flex" justifyContent="space-between" alignItems="baseline">
            <Typography variant="overline" color="textSecondary">Partida {code}</Typography>
            {live && <Typography variant="caption" style={{color: liveColor}}>● En vivo</Typography>}
        </Box>

        <MissionTrack board={board}/>
        {!finished && <Rejections count={board.Rejections}/>}
        <LastResult board={board}/>

        <Panel>
            {(board.Phase === "TEAM" || board.Phase === "VOTE" || board.Phase === "MISSION") &&
            <Typography variant="overline" color="textSecondary" display="block" align="center">
                {ordinal(board.Mission)} misión · Líder: <span style={{color: accentText, fontWeight: 700}}>
                    {board.Leader}{isLeader && " (vos)"}</span>
            </Typography>}
            <Typography variant="h6" component={h1} align="center" gutterBottom
                        style={isLeader && !finished ? {color: accentText} : undefined}>{title}</Typography>
            {showVote && <VoteResult vote={vote} players={board.Order}/>}
            {body}
        </Panel>

        {!finished && <>
            <Typography variant="caption" color="textSecondary" display="block" align="center" style={{marginTop: 16}}>
                Orden de la mesa: {board.Order.join(" → ")}
            </Typography>
            {characterInfo && <Box mt={2}><RoleCard characterInfo={characterInfo} me={me}/></Box>}
        </>}
    </Box>;
}
