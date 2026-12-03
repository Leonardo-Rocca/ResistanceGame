import React from 'react';
import Box from "@material-ui/core/Box/Box";
import Button from "@material-ui/core/Button/Button";
import TextField from "@material-ui/core/TextField/TextField";
import Typography from "@material-ui/core/Typography/Typography";
import Snackbar from "@material-ui/core/Snackbar/Snackbar";
import ShareIcon from "@material-ui/icons/Share";
import FileCopyIcon from "@material-ui/icons/FileCopy";

export const joinLink = (game) => window.location.origin + "/join/" + game;

// Copia al portapapeles. navigator.clipboard solo existe en HTTPS (o
// localhost), así que si no está se usa execCommand como alternativa.
function copyToClipboard(text, input) {
    if (navigator.clipboard && window.isSecureContext)
        return navigator.clipboard.writeText(text);
    input.select();
    return document.execCommand("copy") ? Promise.resolve() : Promise.reject();
}

// Link para que el admin invite a otros jugadores. Abre /join/:id, que ya
// completa el código de partida en el formulario.
export default function ShareGame({game}) {
    const [message, setMessage] = React.useState("");
    const inputRef = React.useRef();

    if (!game) return null;

    const link = joinLink(game);
    const text = "¡Sumate a mi partida de Resistance Avalon! Código " + game;

    const copy = () => copyToClipboard(link, inputRef.current)
        .then(() => setMessage("Link copiado"))
        .catch(() => setMessage("No se pudo copiar, copialo a mano"));

    const share = () => {
        // En el celular abre el menú nativo para elegir la app o el contacto.
        if (navigator.share)
            return navigator.share({title: "Resistance Avalon", text, url: link}).catch(() => {});
        window.open("https://wa.me/?text=" + encodeURIComponent(text + ": " + link), "_blank", "noopener");
    };

    return <Box my={2}>
        <Typography variant="subtitle2">Invitá a los demás jugadores con este link:</Typography>
        <TextField value={link} inputRef={inputRef} fullWidth margin="dense" variant="outlined"
                   InputProps={{readOnly: true}} onFocus={e => e.target.select()}/>
        <Box display="flex" flexWrap="wrap">
            <Box mr={1} mb={1}>
                <Button variant="contained" color="secondary" onClick={share}>
                    <ShareIcon/>&nbsp;Compartir
                </Button>
            </Box>
            <Box mb={1}>
                <Button variant="outlined" onClick={copy}>
                    <FileCopyIcon/>&nbsp;Copiar link
                </Button>
            </Box>
        </Box>
        <Snackbar open={!!message} message={message} autoHideDuration={2500} onClose={() => setMessage("")}
                  anchorOrigin={{vertical: "bottom", horizontal: "center"}}/>
    </Box>;
}
