import {createMuiTheme} from "@material-ui/core/styles";

// Tema oscuro "medieval": fondo madera oscura, dorado como color principal y
// Cinzel (cargada en public/index.html) para los títulos.

// Colores de los bandos. Probados para contraste AA sobre el fondo oscuro.
export const goodColor = "#64b5f6";
export const evilColor = "#ef5350";

const gold = "#d4a548";
const headingFont = '"Cinzel", Georgia, "Times New Roman", serif';
const heading = {fontFamily: headingFont, fontWeight: 700};

const theme = createMuiTheme({
    palette: {
        type: "dark",
        primary: {main: gold, contrastText: "#16120f"},
        secondary: {main: "#4db6ac", contrastText: "#16120f"},
        error: {main: evilColor},
        background: {default: "#16120f", paper: "#211b16"},
    },
    typography: {
        h1: heading, h2: heading, h3: heading, h4: heading, h5: heading, h6: heading,
        button: {fontWeight: 600},
    },
    shape: {borderRadius: 8},
    overrides: {
        MuiAppBar: {colorPrimary: {backgroundColor: "#211b16", color: gold}},
        MuiButton: {sizeLarge: {minHeight: 48}},
    },
});

export default theme;
