import servant from "../images/SERVANT.jpeg";
import minion from "../images/MINION.jpeg";
import merlin from "../images/MERLIN.jpeg";
import assassin from "../images/ASSASSIN.jpeg";
import morgana from "../images/MORGANA.jpeg";
import percival from "../images/PERCIVAL.jpeg";
import mordred from "../images/MORDRED.jpeg";
import oberon from "../images/OBERON.jpeg";
import servantThumb from "../images/thumbs/SERVANT.jpeg";
import minionThumb from "../images/thumbs/MINION.jpeg";
import merlinThumb from "../images/thumbs/MERLIN.jpeg";
import assassinThumb from "../images/thumbs/ASSASSIN.jpeg";
import morganaThumb from "../images/thumbs/MORGANA.jpeg";
import percivalThumb from "../images/thumbs/PERCIVAL.jpeg";
import mordredThumb from "../images/thumbs/MORDRED.jpeg";
import oberonThumb from "../images/thumbs/OBERON.jpeg";

const characterDesciptions = new Map();
const SERVANT = "SERVANT";
const MINION = "MINION";
const MERLIN = "MERLIN";
const ASSASSIN = "ASSASSIN";
const MORGANA = "MORGANA";
const PERCIVAL = "PERCIVAL";
const MORDRED = "MORDRED";
const OBERON = "OBERON";

const GOODS =[SERVANT,MERLIN,PERCIVAL];

characterDesciptions.set(SERVANT, "Leal a Arturo. No tiene información especial: tiene que descubrir quién miente a partir de los votos y las misiones.");
characterDesciptions.set(MINION, "Esbirro de Mordred. Conoce a los demás malos (salvo a Oberón) y busca sabotear las misiones.");
characterDesciptions.set(MERLIN, "Conoce a los malos (salvo a Mordred), pero tiene que ayudar sin delatarse: si al final el Asesino lo descubre, ganan los malos.");
characterDesciptions.set(ASSASSIN, "Es del mal. Si los buenos completan tres misiones, tiene una última oportunidad: si adivina quién es Merlín, ganan los malos.");
characterDesciptions.set(MORGANA, "Es del mal. Ante Percival aparece como si fuera Merlín, para confundirlo.");
characterDesciptions.set(PERCIVAL, "Es del bien. Sabe quiénes son Merlín y Morgana, pero no cuál es cuál. Su tarea es proteger a Merlín.");
characterDesciptions.set(MORDRED, "Es del mal y Merlín no lo ve: es el líder oculto de los malos.");
characterDesciptions.set(OBERON, "Es del mal, pero no conoce a los otros malos y ellos tampoco lo conocen a él.");

export const charactersForConfiguration = [SERVANT, MINION, MERLIN, ASSASSIN, MORGANA, PERCIVAL, MORDRED, OBERON ];

// Retrato de la carta (360px de ancho, para la pantalla del personaje).
export function getSource(character) {
    const sources = {'SERVANT':servant,'MINION':minion,'MERLIN':merlin,'ASSASSIN':assassin,'MORGANA':morgana,'PERCIVAL':percival,'MORDRED':mordred,'OBERON':oberon};
    return sources[character.toUpperCase()];
}

// Miniatura (96px) para los avatares redondos: el retrato entero pesa ~8 veces más.
export function getThumb(character) {
    const sources = {'SERVANT':servantThumb,'MINION':minionThumb,'MERLIN':merlinThumb,'ASSASSIN':assassinThumb,
        'MORGANA':morganaThumb,'PERCIVAL':percivalThumb,'MORDRED':mordredThumb,'OBERON':oberonThumb};
    return sources[character.toUpperCase()];
}

export const getCharacterDesciption =(name)=>{
    const desc= characterDesciptions.get(name.toUpperCase());
    return desc || ""
};

export const GOOD_TEAM = "Leal a Arturo";
export const EVIL_TEAM = "Esbirro de Mordred";
export const getGoodOrEvil =(character)=>GOODS.includes(character)? GOOD_TEAM : EVIL_TEAM;
export let allDescriptions =[];
characterDesciptions.forEach((description, character)=> allDescriptions.push({description,character}));
