import React from 'react';
import {Link} from "react-router-dom";
import Button from "@material-ui/core/Button";
import Box from "@material-ui/core/Box";
import Container from "@material-ui/core/Container";
import Typography from "@material-ui/core/Typography";
import ExpansionPanel from "@material-ui/core/ExpansionPanel";
import ExpansionPanelSummary from "@material-ui/core/ExpansionPanelSummary";
import ExpansionPanelDetails from "@material-ui/core/ExpansionPanelDetails";
import ExpandMoreIcon from '@material-ui/icons/ExpandMore';
import MenuBookIcon from '@material-ui/icons/LibraryBooks';
import CheckIcon from '@material-ui/icons/Check';
import MoneyOffIcon from '@material-ui/icons/MoneyOff';
import PhoneIphoneIcon from '@material-ui/icons/PhoneIphone';
import VisibilityOffIcon from '@material-ui/icons/VisibilityOff';
import GavelIcon from '@material-ui/icons/Gavel';
import WifiIcon from '@material-ui/icons/Wifi';
import HelpIcon from '@material-ui/icons/HelpOutline';
import MainFeaturedPost from "./MainImage";
import RulesDialog, {MissionTable, RoleList} from "./Rules";
import {BoardMock, CharacterMock, RoomMock} from "./landing/Mockups";
import {m3} from "../theme";

// Landing: qué es la app, cómo funciona (con las pantallas recreadas), los
// dos modos, personajes, reglas y preguntas frecuentes. Todo el texto está en
// la página (no en modales) para que lo lean los buscadores.

function Section({title, intro, children, tinted, maxWidth = "md"}) {
    return <Box component="section" py={6} style={tinted ? {backgroundColor: m3.surfaceContainer} : undefined}>
        <Container maxWidth={maxWidth}>
            <Typography variant="h4" component="h2" align="center" gutterBottom>{title}</Typography>
            {intro && <Typography color="textSecondary" align="center" paragraph style={{maxWidth: 560, margin: "0 auto 24px"}}>
                {intro}
            </Typography>}
            {children}
        </Container>
    </Box>;
}

function CreateButtons() {
    return <>
        <Button variant="contained" color="primary" size="large" fullWidth component={Link} to="/new">
            Crear partida
        </Button>
        <Box mt={1} textAlign="center">
            <Button component={Link} to="/join">Unirse con un código</Button>
        </Box>
    </>;
}

const STEPS = [
    {
        title: "Creá la partida y compartí el link",
        text: "Elegí cuántos van a jugar y qué personajes usar: la app te sugiere la configuración recomendada. "
            + "Mandá el link por WhatsApp y tus amigos entran sin registrarse. Los vas a ver aparecer en la sala al instante.",
        mock: <RoomMock/>,
    },
    {
        title: "Cada uno descubre su rol en secreto",
        text: "El personaje aparece tapado hasta que lo tocás, así nadie espía tu pantalla. La app te explica qué sabés: "
            + "Merlín ve a los malos, Percival ve a Merlín y a Morgana sin saber cuál es cuál, y los malos se conocen entre sí. "
            + "Se terminó el \"cierren todos los ojos\".",
        mock: <CharacterMock/>,
    },
    {
        title: "Jugá con tu tablero o sin él",
        text: "Si tenés el juego de mesa, seguís con tu tablero. Si no, elegí Partida completa: el líder arma el equipo, "
            + "todos votan desde el celular si lo aprueban y cada integrante juega Éxito o Fracaso desde su celular. "
            + "Nadie sabe qué votaste, solo cuántos fracasos hubo.",
        mock: <BoardMock/>,
    },
];

function Steps() {
    return STEPS.map((step, i) => <Box key={step.title} display="flex" alignItems="center" mb={6}
                                       flexDirection={{xs: "column", md: i % 2 ? "row-reverse" : "row"}}>
        <Box flex={1} mb={{xs: 3, md: 0}} px={{md: 4}} textAlign={{xs: "center", md: "left"}}>
            <Typography variant="overline" color="primary">Paso {i + 1}</Typography>
            <Typography variant="h5" component="h3" gutterBottom>{step.title}</Typography>
            <Typography color="textSecondary">{step.text}</Typography>
        </Box>
        <Box flex={1} display="flex" justifyContent="center">
            {step.mock}
        </Box>
    </Box>);
}

const MODES = [
    {
        title: "Solo repartir roles",
        tagline: "Para quien tiene la caja de Avalon",
        points: [
            "Reemplaza el mazo de personajes y la ronda de ojos cerrados.",
            "Cada jugador ve su rol y lo que sabe en su celular.",
            "Seguís jugando con el tablero, las fichas y las cartas de misión.",
        ],
    },
    {
        title: "Partida completa",
        tagline: "Para jugar sin el juego de mesa",
        points: [
            "Misiones, líder y rechazos en un tablero que todos ven en vivo.",
            "Los votos de misión son secretos, desde cada celular.",
            "El Asesino elige a Merlín en la app y al final se revela quién era quién.",
        ],
    },
];

function Modes() {
    return <Box display="flex" flexDirection={{xs: "column", sm: "row"}}>
        {MODES.map((mode, i) => <Box key={mode.title} flex={1} p={3} mt={{xs: i ? 2 : 0, sm: 0}} ml={{sm: i ? 2 : 0}}
                                     borderRadius={16} border={1} borderColor="divider" bgcolor="background.paper"
                                     textAlign="left">
            <Typography variant="h5" component="h3">{mode.title}</Typography>
            <Typography variant="subtitle2" component="p" color="primary" gutterBottom>{mode.tagline}</Typography>
            {mode.points.map(p => <Box key={p} display="flex" mt={1}>
                <CheckIcon color="primary" fontSize="small" style={{marginTop: 2, marginRight: 8, flexShrink: 0}}/>
                <Typography variant="body2">{p}</Typography>
            </Box>)}
        </Box>)}
    </Box>;
}

const FEATURES = [
    {icon: MoneyOffIcon, title: "Gratis y sin registro", text: "Sin cuentas, sin publicidad y sin pedir datos."},
    {icon: PhoneIphoneIcon, title: "Sin instalar nada", text: "Funciona en el navegador de cualquier celular."},
    {icon: VisibilityOffIcon, title: "Secreto de verdad", text: "Tu rol solo aparece en tu celular, y cuando lo tocás."},
    {icon: GavelIcon, title: "Fiel al reglamento", text: "Bandos y misiones según el reglamento oficial, de 5 a 10 jugadores."},
    {icon: WifiIcon, title: "Todo en vivo", text: "La sala y el tablero se actualizan solos en todos los celulares."},
    {icon: HelpIcon, title: "Reglas a mano", text: "El resumen del reglamento y la tabla de misiones, siempre a un toque."},
];

function Features() {
    return <Box display="flex" flexWrap="wrap" mx={-1}>
        {FEATURES.map(({icon: Icon, title, text}) => <Box key={title} width={{xs: "100%", sm: "50%", md: "33.33%"}} p={1}>
            <Box display="flex" p={2} height="100%" borderRadius={16} bgcolor="background.paper" textAlign="left">
                <Icon color="primary" style={{marginRight: 12, flexShrink: 0}}/>
                <Box>
                    <Typography variant="subtitle1" component="h3" style={{fontWeight: 600}}>{title}</Typography>
                    <Typography variant="body2" color="textSecondary">{text}</Typography>
                </Box>
            </Box>
        </Box>)}
    </Box>;
}

const FAQ = [
    ["¿Es gratis?", "Sí. La app es gratis, no tiene publicidad y no hace falta crear una cuenta: solo poné tu nombre."],
    ["¿Necesito el juego de mesa?",
        "No. Con el modo Partida completa la app lleva las misiones, el líder y los votos. Si tenés la caja, podés usar el modo Solo repartir roles y jugar con tu tablero."],
    ["¿Cuántos pueden jugar?",
        "De 5 a 10 jugadores, cada uno con su celular. La app arma los bandos según el reglamento: por ejemplo, con 5 jugadores hay 3 buenos y 2 malos."],
    ["¿Se puede jugar a distancia?",
        "Está pensada para jugar en persona, porque la gracia de Avalon es discutir cara a cara. Con una videollamada también funciona: la app lleva el tablero y los votos secretos."],
    ["¿Qué pasa si se me cierra el navegador?",
        "Tu partida queda guardada en el celular: volvé a abrir la página y seguís donde estabas. Las partidas sin actividad durante 2 horas se borran."],
    ["¿Es la app oficial de Avalon?",
        "No. Es una app no oficial hecha por fans. The Resistance: Avalon es un juego de Don Eskridge publicado por Indie Boards & Cards."],
];

function Faq() {
    return FAQ.map(([q, a]) => <ExpansionPanel key={q} elevation={0}
                                               style={{border: `1px solid ${m3.outlineVariant}`, marginBottom: 8, borderRadius: 12}}>
        <ExpansionPanelSummary expandIcon={<ExpandMoreIcon/>}>
            <Typography component="h3" variant="subtitle1" align="left" style={{fontWeight: 600}}>{q}</Typography>
        </ExpansionPanelSummary>
        <ExpansionPanelDetails>
            <Typography color="textSecondary" align="left">{a}</Typography>
        </ExpansionPanelDetails>
    </ExpansionPanel>);
}

// resume: el aviso para volver a tu última partida (o sumarte a la siguiente).
export default function NewOrJoinGame({resume}) {
    const [rulesOpen, setRulesOpen] = React.useState(false);

    return (<>
        {resume}
        <MainFeaturedPost post={{
            title: "Jugá Avalon con el celular",
            description: "Roles secretos, misiones y votos para La Resistencia: Avalon. Gratis, sin registro y sin instalar nada.",
        }}/>

        <Container maxWidth="sm">
            <Typography color="textSecondary" paragraph align="center">
                Creá una partida, compartí el link con tus amigos y cada uno ve su personaje secreto en su celular.
                Usala con tu tablero o jugá la partida completa sin el juego de mesa.
            </Typography>
            <CreateButtons/>
        </Container>

        <Section title="Cómo funciona" intro="Tres pasos y están jugando. Así se ve en tu celular:">
            <Steps/>
        </Section>

        <Section tinted title="Dos formas de jugar"
                 intro="Al crear la partida elegís el modo. Todos los jugadores lo ven en la sala de espera.">
            <Modes/>
        </Section>

        <Section title="Por qué jugar Avalon con esta app">
            <Features/>
        </Section>

        <Section tinted maxWidth="sm" title="Personajes de Avalon"
                 intro="Los leales a Arturo contra los esbirros de Mordred. Al crear la partida elegís cuáles usar.">
            <RoleList/>
        </Section>

        <Section maxWidth="sm" title="Cómo se juega Avalon"
                 intro="Los leales a Arturo intentan completar misiones mientras los esbirros de Mordred, infiltrados entre ellos, intentan sabotearlas. Gana el bando que llega primero a 3 misiones; si ganan los buenos, el Asesino tiene una última oportunidad de descubrir a Merlín.">
            <Typography variant="h6" component="h3" align="center" gutterBottom>Jugadores por misión</Typography>
            <MissionTable/>
            <Box mt={3} textAlign="center">
                <Button variant="outlined" color="primary" onClick={() => setRulesOpen(true)}>
                    <MenuBookIcon style={{marginRight: 8}}/> Ver reglas completas
                </Button>
            </Box>
            <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)}/>
        </Section>

        <Section tinted maxWidth="sm" title="Preguntas frecuentes" intro="Lo que suelen preguntar antes de la primera partida.">
            <Faq/>
        </Section>

        <Section maxWidth="sm" title="¿Armamos una partida?" intro="Te lleva menos de un minuto.">
            <CreateButtons/>
        </Section>
    </>);
}
