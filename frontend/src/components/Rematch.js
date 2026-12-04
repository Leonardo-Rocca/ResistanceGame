import React from 'react';
import Box from "@material-ui/core/Box";
import Button from "@material-ui/core/Button";
import Typography from "@material-ui/core/Typography";
import ReplayIcon from '@material-ui/icons/Replay';
import ActionButton, {useAction} from "./ActionButton";
import {m3} from "../theme";

// "Jugar otra" con el mismo grupo. El admin arma la partida nueva desde
// Nueva partida (con la configuración anterior cargada); el servidor la anota
// en la partida vieja y los demás ven este aviso para sumarse con un toque.
// Quien no quiera jugar no toca nada; los nuevos entran con el link.

export function NextGameBanner({game, me, onJoin, history}) {
    const action = useAction();
    if (!game || !game.NextGame || game.Admin.Name === me) return null;
    const join = () => action.run(() => onJoin(game.NextGame).then(err => {
        if (!err) history.push("/waiting");
        return err;
    }));
    return <Box p={2} mb={2} borderRadius={12} textAlign="center" role="status"
                style={{backgroundColor: m3.secondaryContainer}}>
        <Typography style={{fontWeight: 600}}>{game.Admin.Name} armó otra partida</Typography>
        <ActionButton action={action} label={`Unirme como ${me}`} onClick={join}/>
    </Box>;
}

export function RematchButton({game, onPrepare, history}) {
    if (!game) return null;
    const start = () => {
        onPrepare(game.Players.length + 1);
        history.push("/new");
    };
    return <Box mt={2}>
        <Button fullWidth size="large" variant="contained" color="primary" onClick={start}>
            <ReplayIcon style={{marginRight: 8}}/> Armar otra partida
        </Button>
        <Typography variant="caption" color="textSecondary" display="block" align="center" style={{marginTop: 4}}>
            Con la misma configuración. Los que siguen acá se suman con un toque.
        </Typography>
    </Box>;
}
