import React from 'react';
import Box from "@material-ui/core/Box";
import Typography from "@material-ui/core/Typography";
import {WaitingRoomView} from "../WaitingRoom";
import {CharacterView} from "../CharacterInfo";
import {BoardView} from "../Board";
import {m3} from "../../theme";
import {PreviewContext} from "./preview";

// Pantallas de la landing: son las mismas vistas que usa la app (WaitingRoomView,
// CharacterView, BoardView) con datos de ejemplo, así que si cambia una
// pantalla, cambia también acá. Se dibujan a 360px de ancho, como un celular,
// y se achican con transform. Son solo una vitrina: la caja es `inert` (no se
// puede tocar ni enfocar nada adentro) y aria-hidden; el texto de al lado
// explica lo que muestran.

const SCREEN_WIDTH = 360;

// inert todavía no es una prop de React 16: se pone sobre el nodo. Como
// respaldo para navegadores viejos, se sacan del orden de tabulación los
// elementos que podrían recibir foco.
function useInert() {
    return React.useCallback(node => {
        if (!node) return;
        node.inert = true;
        node.setAttribute("inert", "");
        node.querySelectorAll("a, button, input, [tabindex]").forEach(el => el.setAttribute("tabindex", "-1"));
    }, []);
}

export function PhoneMock({children, height = 800, scale = 0.6}) {
    const inertRef = useInert();
    return <Box aria-hidden="true" mx="auto" flexShrink={0}
                width={SCREEN_WIDTH * scale + 16} height={height * scale + 16}
                borderRadius={36} p="8px"
                style={{backgroundColor: m3.onSurface, boxShadow: "0 12px 32px rgba(13, 71, 161, 0.25)", userSelect: "none"}}>
        <Box width={SCREEN_WIDTH * scale} height={height * scale} borderRadius={28} overflow="hidden"
             position="relative" style={{backgroundColor: m3.background}}>
            <div ref={inertRef} style={{
                width: SCREEN_WIDTH, height, position: "absolute", top: 0, left: 0, pointerEvents: "none",
                transform: `scale(${scale})`, transformOrigin: "top left", textAlign: "center",
            }}>
                <Box height={48} display="flex" alignItems="center" justifyContent="center"
                     style={{backgroundColor: m3.brand, color: "#fff"}}>
                    <Typography variant="h6" component="span">Avalon</Typography>
                </Box>
                <PreviewContext.Provider value={true}>
                    <Box p={2}>{children}</Box>
                </PreviewContext.Provider>
            </div>
        </Box>
    </Box>;
}

// Las acciones no hacen nada: la caja es inert, pero por las dudas.
const noop = () => Promise.resolve(null);
const NO_ACTIONS = {proposeTeam: noop, recordTeamVote: noop, voteMission: noop, assassinate: noop};

const player = (Name, ID) => ({ID, Name});

const SAMPLE_GAME = {
    ID: "K7QX2",
    Admin: player("Lola", 1),
    Players: [player("Mateo", 2), player("Nico", 3), player("Sofi", 4), player("Pía", 5)],
    Started: false,
    Mode: "full",
};

export function RoomMock() {
    return <PhoneMock>
        <WaitingRoomView code={SAMPLE_GAME.ID} game={SAMPLE_GAME} me="Lola" plannedPlayers={7} live
                         onStart={noop} onOpenCharacter={noop}/>
    </PhoneMock>;
}

// Percival ve a Merlín y a Morgana, los dos marcados como Merlín.
const SAMPLE_CHARACTER = {
    Character: "PERCIVAL", Info: {Mateo: "MERLIN", Sofi: "MERLIN"},
    InPlay: ["MERLIN", "PERCIVAL", "SERVANT", "MORGANA", "ASSASSIN"],
};

export function CharacterMock() {
    return <PhoneMock>
        <CharacterView player="Lola" game={SAMPLE_GAME.ID} mode="full" characterInfo={SAMPLE_CHARACTER}
                       initiallyRevealed onLeave={noop}/>
    </PhoneMock>;
}

const SAMPLE_BOARD = {
    Order: ["Lola", "Mateo", "Nico", "Sofi", "Pía"],
    Phase: "MISSION",
    Mission: 2,
    MissionSizes: [2, 3, 2, 3, 3],
    FailsNeeded: 1,
    Leader: "Nico",
    Rejections: 1,
    Team: ["Lola", "Sofi"],
    Voted: ["Sofi"],
    Results: [
        {Team: ["Lola", "Mateo"], Fails: 0, Success: true},
        {Team: ["Nico", "Sofi", "Pía"], Fails: 1, Success: false},
    ],
};

export function BoardMock() {
    return <PhoneMock>
        <BoardView code={SAMPLE_GAME.ID} board={SAMPLE_BOARD} me="Lola" live actions={NO_ACTIONS}
                   characterInfo={{Character: "SERVANT", Info: {}, InPlay: SAMPLE_CHARACTER.InPlay}}
                   onLeave={noop}/>
    </PhoneMock>;
}
