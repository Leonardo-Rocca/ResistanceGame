import {createMuiTheme} from "@material-ui/core/styles";

// Tema Material 3 (esquema "Fidelity", claro) generado con
// material-color-utilities a partir del color de marca #04285f, adaptado a
// Material-UI v4. Cinzel (cargada en public/index.html) para los títulos.
// El azul de marca es más oscuro que el de los leales (goodColor) para que
// los botones no se confundan con el bando.
export const m3 = {
    brand: "#04285f",          // primaryContainer: el color de marca tal cual
    primary: "#001439",
    secondary: "#555e76",
    secondaryContainer: "#d9e2ff",
    onSecondaryContainer: "#5b647d",
    error: "#ba1a1a",
    background: "#faf8fe",     // surface
    surfaceLowest: "#ffffff",
    surfaceContainer: "#eeedf3",
    onSurface: "#1a1b1f",
    onSurfaceVariant: "#444650",
    outline: "#747781",
    outlineVariant: "#c4c6d1",
};

// Acento ocre, sacado del dorado de la máscara del logo (paleta tonal de
// #c9a227). Se usa poco, para lo que importa ahora: la misión en curso, el
// líder, quién ya votó y el dorso de la tarjeta del personaje.
// - accent: fondos y bordes (contraste 3:1 con el fondo; con texto oscuro).
// - accentText: texto ocre sobre fondo claro (AA).
// - accentOnDark: detalles sobre el azul de marca.
export const accent = "#b18c09";
export const accentText = "#755b00";
export const accentOnDark = "#ecc246";

// Colores de los bandos, con contraste AA sobre el fondo y con texto blanco.
export const goodColor = "#1565c0";
export const evilColor = m3.error;
export const liveColor = "#2e7d32";

const headingFont = '"Cinzel", Georgia, "Times New Roman", serif';
const heading = {fontFamily: headingFont, fontWeight: 700};

const theme = createMuiTheme({
    palette: {
        primary: {main: m3.brand, dark: m3.primary, contrastText: "#ffffff"},
        secondary: {main: m3.secondary, contrastText: "#ffffff"},
        error: {main: m3.error},
        background: {default: m3.background, paper: m3.surfaceLowest},
        text: {primary: m3.onSurface, secondary: m3.onSurfaceVariant},
        divider: m3.outlineVariant,
    },
    typography: {
        h1: heading, h2: heading, h3: heading, h4: heading, h5: heading, h6: heading,
        button: {fontWeight: 500, textTransform: "none", letterSpacing: "0.01em", fontSize: "0.95rem"},
    },
    shape: {borderRadius: 12},
    // Material-UI renderiza subtitle1/2 como <h6>, lo que mete headings sueltos
    // en cualquier pantalla. Son párrafos; si un subtítulo es un título de
    // sección, se pide el tag con `component`.
    props: {
        MuiTypography: {variantMapping: {subtitle1: "p", subtitle2: "p"}},
    },
    overrides: {
        // Botones M3: forma de píldora, 40px de alto (48px los grandes).
        MuiButton: {
            root: {borderRadius: 20, minHeight: 40, padding: "6px 24px"},
            sizeLarge: {minHeight: 48, borderRadius: 24},
            contained: {boxShadow: "none"},
            outlined: {borderColor: m3.outline},
        },
        MuiAppBar: {colorPrimary: {backgroundColor: m3.brand, color: "#ffffff"}},
        MuiChip: {root: {borderRadius: 8}},
        MuiDialog: {paper: {borderRadius: 28, backgroundColor: m3.surfaceContainer}},
    },
});

export default theme;
