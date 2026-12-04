import React from 'react';
import Typography from '@material-ui/core/Typography';
import Box from '@material-ui/core/Box';

export default function Footer() {
    return <Box component="footer" py={4}>
        <Typography variant="caption" color="textSecondary" display="block" align="center">
            Desarrollado por Leonardo R. · © {new Date().getFullYear()}
        </Typography>
        <Typography variant="caption" color="textSecondary" display="block" align="center" style={{marginTop: 4}}>
            App no oficial. The Resistance: Avalon es un juego de Indie Boards &amp; Cards.
        </Typography>
    </Box>;
}
