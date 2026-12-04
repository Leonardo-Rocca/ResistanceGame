import {createMuiTheme} from "@material-ui/core/styles";

// Tema Material 3 (esquema "Fidelity", claro) generado con
// material-color-utilities a partir del color de marca #0d47a1, adaptado a
// Material-UI v4. Cinzel (cargada en public/index.html) para los títulos.
export const m3 = {
    brand: "#0d47a1",          // primaryContainer: el color de marca tal cual
    primary: "#003178",
    secondary: "#4f5e82",
    secondaryContainer: "#c5d4fe",
    onSecondaryContainer: "#4d5b7f",
    error: "#ba1a1a",
    background: "#faf8ff",     // surface
    surfaceLowest: "#ffffff",
    surfaceContainer: "#ededf5",
    onSurface: "#1a1b21",
    onSurfaceVariant: "#434652",
    outline: "#737783",
    outlineVariant: "#c3c6d4",
};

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
