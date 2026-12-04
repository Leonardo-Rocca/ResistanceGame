import React from 'react';

// Dentro de las pantallas de ejemplo de la landing, los títulos de cada
// pantalla (el código de partida, "Misión en curso", el nombre del rol...)
// no deben ser headings: la landing tiene su propio H1 y su estructura de
// H2/H3. Las vistas piden su tag con useHeading y en la vista previa reciben "p".
export const PreviewContext = React.createContext(false);

export const useHeading = (tag) => React.useContext(PreviewContext) ? "p" : tag;
