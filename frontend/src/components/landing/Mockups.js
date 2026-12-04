import React from 'react';
import Box from "@material-ui/core/Box";
import Typography from "@material-ui/core/Typography";
import Avatar from "@material-ui/core/Avatar";
import CheckIcon from '@material-ui/icons/Check';
import CloseIcon from '@material-ui/icons/Close';
import ShareIcon from '@material-ui/icons/Share';
import BeenhereIcon from '@material-ui/icons/Beenhere';
import {MissionTrack, Rejections} from "../Board";
import {getSource} from "../../model/constants";
import {evilColor, goodColor, m3} from "../../theme";

// Pantallas de la app recreadas para la landing, con datos de ejemplo. Son
// solo dibujos: aria-hidden y sin elementos que reciban foco (cajas en vez de
// botones), y el texto de al lado explica lo que muestran. Se dibujan a 360px
// de ancho, como un celular, y se achican con transform.

const SCREEN_WIDTH = 360;
const SCREEN_HEIGHT = 640;

export function PhoneMock({children, scale = 0.62}) {
    return <Box aria-hidden="true" mx="auto" flexShrink={0}
                width={SCREEN_WIDTH * scale + 16} height={SCREEN_HEIGHT * scale + 16}
                borderRadius={36} p="8px"
                style={{backgroundColor: m3.onSurface, boxShadow: "0 12px 32px rgba(13, 71, 161, 0.25)", userSelect: "none"}}>
        <Box width={SCREEN_WIDTH * scale} height={SCREEN_HEIGHT * scale} borderRadius={28} overflow="hidden"
             position="relative" style={{backgroundColor: m3.background}}>
            <Box width={SCREEN_WIDTH} height={SCREEN_HEIGHT} position="absolute" top={0} left={0}
                 style={{transform: `scale(${scale})`, transformOrigin: "top left", textAlign: "center"}}>
                <Box height={48} display="flex" alignItems="center" justifyContent="center"
                     style={{backgroundColor: m3.brand, color: "#fff"}}>
                    <Typography variant="h6" component="span">Avalon</Typography>
                </Box>
                <Box p={2}>{children}</Box>
            </Box>
        </Box>
    </Box>;
}

// Botón dibujado (no es un <button>).
function Pill({children, color = m3.brand, outlined, height = 48}) {
    return <Box height={height} borderRadius={height / 2} display="flex" alignItems="center" justifyContent="center"
                border={outlined ? 1 : 0}
                style={outlined
                    ? {borderColor: m3.outline, color}
                    : {backgroundColor: color, color: "#fff"}}>
        {children}
    </Box>;
}

function Card({children}) {
    return <Box p={2} mt={2} border={1} borderColor="divider" borderRadius={12} bgcolor="background.paper"
                textAlign="left">{children}</Box>;
}

function PlayerRow({name, me, admin}) {
    return <Box display="flex" alignItems="center" py={0.75}>
        <Avatar style={{width: 36, height: 36}}>{name.charAt(0)}</Avatar>
        <Typography style={{marginLeft: 12, flex: 1}}>
            {name}{me && <Typography component="span" color="textSecondary"> (vos)</Typography>}
        </Typography>
        {admin && <Box px={1} borderRadius={8} border={1} borderColor="primary.main">
            <Typography variant="caption" color="primary">Admin</Typography>
        </Box>}
    </Box>;
}

export function RoomMock() {
    return <>
        <Typography variant="overline" color="textSecondary">Código de la partida</Typography>
        <Typography variant="h3" component="p" style={{letterSpacing: "0.15em"}}>K7QX2</Typography>
        <Box mt={2} display="flex">
            <Box flex={1} mr={1}><Pill height={40}><ShareIcon fontSize="small"/>&nbsp;Compartir</Pill></Box>
            <Box flex={1}><Pill height={40} outlined color={m3.onSurface}>Copiar link</Pill></Box>
        </Box>
        <Card>
            <Box display="flex" justifyContent="space-between" alignItems="baseline">
                <Typography variant="h6" component="p">5 de 7 jugadores</Typography>
                <Typography variant="caption" style={{color: "#2e7d32"}}>● En vivo</Typography>
            </Box>
            <PlayerRow name="Lola" me admin/>
            <PlayerRow name="Mateo"/>
            <PlayerRow name="Nico"/>
            <PlayerRow name="Sofi"/>
            <PlayerRow name="Pía"/>
        </Card>
        <Box mt={2}><Pill color="#c3c6d4">Faltan 2 jugadores</Pill></Box>
    </>;
}

export function CharacterMock() {
    return <>
        <Box display="flex" alignItems="center" justifyContent="center" py={1} borderRadius={4}
             style={{backgroundColor: goodColor, color: "#fff"}}>
            <BeenhereIcon/>
            <Typography variant="h6" component="p" style={{marginLeft: 8}}>Leal a Arturo</Typography>
        </Box>
        <Box display="flex" mt={2} textAlign="left">
            <img src={getSource("PERCIVAL")} alt="" width={110} height={155}
                 style={{objectFit: "cover", borderRadius: 8, flexShrink: 0}}/>
            <Box ml={2}>
                <Typography variant="h4" component="p" style={{color: goodColor}}>Percival</Typography>
                <Typography variant="body2" color="textSecondary">
                    Sabe quiénes son Merlín y Morgana, pero no cuál es cuál.
                </Typography>
            </Box>
        </Box>
        <Card>
            <Typography variant="overline" color="textSecondary" display="block" align="center">Lo que sabés</Typography>
            <Typography variant="h6" component="p" align="center">Uno es Merlín y el otro es Morgana</Typography>
            <PlayerRow name="Mateo"/>
            <PlayerRow name="Sofi"/>
        </Card>
        <Box mt={2}><Pill outlined color={m3.onSurface}>Ocultar</Pill></Box>
        <Box mt={1}><Pill>Ir al tablero</Pill></Box>
    </>;
}

const SAMPLE_BOARD = {
    MissionSizes: [2, 3, 2, 3, 3],
    Results: [{Success: true, Fails: 0, Team: []}, {Success: false, Fails: 1, Team: []}],
    Mission: 2,
    Phase: "MISSION",
    Order: ["Lola", "Mateo", "Nico", "Sofi", "Pía"],
};

export function BoardMock() {
    return <>
        <MissionTrack board={SAMPLE_BOARD}/>
        <Rejections count={1}/>
        <Card>
            <Typography variant="overline" color="textSecondary" display="block" align="center">
                3ª misión · Líder: Nico
            </Typography>
            <Typography variant="h6" component="p" align="center">Misión en curso</Typography>
            <Typography align="center" style={{margin: "8px 0 16px"}}>
                <b>Jugá tu carta.</b> Nadie va a saber qué elegiste.
            </Typography>
            <Box display="flex">
                <Box flex={1} mr={1}><Pill color={goodColor} height={64}><CheckIcon/>&nbsp;Éxito</Pill></Box>
                <Box flex={1}><Pill color={evilColor} height={64}><CloseIcon/>&nbsp;Fracaso</Pill></Box>
            </Box>
            <Typography variant="body2" color="textSecondary" align="center" style={{marginTop: 12}}>
                Votaron 1 de 2.
            </Typography>
        </Card>
        <Typography variant="caption" color="textSecondary" display="block" style={{marginTop: 16}}>
            Orden de la mesa: Lola → Mateo → Nico → Sofi → Pía
        </Typography>
        <Box mt={2} mx="auto" width={180}><Pill outlined color={m3.onSurface} height={40}>Mi personaje</Pill></Box>
    </>;
}
