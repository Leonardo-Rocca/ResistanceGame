import React from 'react';

const POLL_INTERVAL = 3000;

// Estado de la partida en vivo con Server-Sent Events (GET /games/:id/events).
// Si el navegador no soporta EventSource o el stream se cierra del todo,
// vuelve a pedir el estado cada 3 segundos con getGame.
//
// Devuelve {game, live, notFound}: game es el GameView ({ID, Admin, Players,
// Started}) o null mientras carga.
export default function useLiveGame(gameId, getGame) {
    const [game, setGame] = React.useState(null);
    const [live, setLive] = React.useState(false);
    const [notFound, setNotFound] = React.useState(false);

    React.useEffect(() => {
        if (!gameId) return;
        setGame(null);
        setNotFound(false);

        let poll = null;
        const refresh = () => getGame().then(r => {
            if (r.data) setGame(r.data);
            else if (r.error === "game not found") setNotFound(true);
        });
        const startPolling = () => {
            if (poll) return;
            refresh();
            poll = setInterval(refresh, POLL_INTERVAL);
        };

        if (!window.EventSource) {
            startPolling();
            return () => clearInterval(poll);
        }

        const source = new EventSource("/games/" + encodeURIComponent(gameId) + "/events");
        source.addEventListener("game", e => setGame(JSON.parse(e.data)));
        source.onopen = () => setLive(true);
        source.onerror = () => {
            setLive(false);
            // CONNECTING: el navegador reintenta solo. CLOSED: el servidor
            // rechazó el stream (por ejemplo, la partida ya no existe).
            if (source.readyState === EventSource.CLOSED) startPolling();
        };
        return () => {
            source.close();
            if (poll) clearInterval(poll);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [gameId]);

    return {game, live, notFound};
}
