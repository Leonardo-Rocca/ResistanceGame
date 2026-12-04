import React from 'react';
import Button from "@material-ui/core/Button";
import CircularProgress from "@material-ui/core/CircularProgress";
import Typography from "@material-ui/core/Typography";
import Box from "@material-ui/core/Box";

// En Render gratis el servidor se duerme y tarda hasta un minuto en
// despertar: si un pedido tarda más que esto, se avisa.
const SLOW_AFTER_MS = 3000;

// useAction corre una acción asíncrona que devuelve un mensaje de error o
// null, y expone su estado para mostrarlo en pantalla.
export function useAction() {
    const [busy, setBusy] = React.useState(false);
    const [slow, setSlow] = React.useState(false);
    const [error, setError] = React.useState(null);
    const mounted = React.useRef(true);
    React.useEffect(() => () => {
        mounted.current = false;
    }, []);

    const run = (action) => {
        if (busy) return;
        setBusy(true);
        setSlow(false);
        setError(null);
        const timer = setTimeout(() => mounted.current && setSlow(true), SLOW_AFTER_MS);
        return Promise.resolve(action()).then(err => {
            clearTimeout(timer);
            if (!mounted.current) return;
            setBusy(false);
            setSlow(false);
            setError(err || null);
        });
    };
    return {busy, slow, error, run, setError};
}

// Botón principal con spinner, aviso de servidor lento y error debajo.
export default function ActionButton({action, label, disabled, type = "button", onClick, fullWidth = true}) {
    const {busy, slow, error} = action;
    return <Box my={2}>
        <Button variant="contained" color="primary" size="large" fullWidth={fullWidth} type={type}
                disabled={disabled || busy} onClick={onClick}>
            {busy ? <CircularProgress size={24} color="inherit"/> : label}
        </Button>
        {slow && <Typography variant="body2" color="textSecondary" style={{marginTop: 8}}>
            El servidor se está despertando, puede tardar hasta un minuto…
        </Typography>}
        {error && <Typography variant="body2" color="error" role="alert" style={{marginTop: 8}}>
            {error}
        </Typography>}
    </Box>;
}
