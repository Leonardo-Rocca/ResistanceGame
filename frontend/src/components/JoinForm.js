import React from 'react';
import TextField from "@material-ui/core/TextField";
import Typography from "@material-ui/core/Typography";
import Button from "@material-ui/core/Button";
import Box from "@material-ui/core/Box";
import ActionButton, {useAction} from "./ActionButton";
import {loadPrefs} from "../model/prefs";

// Unirse a una partida. Si se llega por el link de invitación (/join/:id),
// el código ya viene cargado y el foco va directo al nombre.
export default function JoinForm({gameId, onJoin, history}) {
    const invited = !!gameId;
    const [code, setCode] = React.useState(gameId || "");
    const [name, setName] = React.useState(() => loadPrefs().name || "");
    const [editCode, setEditCode] = React.useState(!invited);
    const action = useAction();

    const valid = code.trim() !== "" && name.trim() !== "";
    const submit = (e) => {
        e.preventDefault();
        if (!valid) return;
        action.run(() => onJoin(name.trim(), code).then(err => {
            if (!err) history.push("/waiting");
            return err;
        }));
    };

    return <form onSubmit={submit} noValidate>
        {invited && !editCode
            ? <Box textAlign="center" mb={2}>
                <Typography variant="overline" color="textSecondary">Te invitaron a la partida</Typography>
                <Typography variant="h3" component="h1" style={{letterSpacing: "0.15em"}}>
                    {code.toUpperCase()}
                </Typography>
                <Button size="small" onClick={() => setEditCode(true)}>¿Tenés otro código?</Button>
            </Box>
            : <>
                <Typography variant="h4" component="h1" gutterBottom>Unirse a una partida</Typography>
                <TextField id="game" label="Código de la partida" placeholder="Ej: K7QX2" value={code}
                           onChange={e => setCode(e.target.value)} fullWidth margin="normal" required
                           autoFocus={!invited}
                           inputProps={{
                               autoCapitalize: "characters", autoComplete: "off", spellCheck: false, maxLength: 10,
                               style: {textTransform: "uppercase", letterSpacing: "0.15em"}
                           }}/>
            </>}

        <TextField id="newName" label="Tu nombre" value={name} onChange={e => setName(e.target.value)}
                   fullWidth margin="normal" required autoFocus={invited} autoComplete="nickname"
                   helperText="Así te van a ver los demás jugadores." inputProps={{maxLength: 30}}/>

        <ActionButton action={action} label="Unirse" type="submit" disabled={!valid}/>
    </form>;
}
