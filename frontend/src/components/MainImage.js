import React from 'react';
import PropTypes from 'prop-types';
import Box from '@material-ui/core/Box';
import Typography from '@material-ui/core/Typography';

// Portada de la landing. La imagen es la más pesada de la página y suele ser
// el LCP, así que va como <picture> (AVIF con JPEG de respaldo, 800px en
// celulares y 1376px en pantallas grandes) en lugar de fondo CSS, y desde
// public/ con nombre fijo para que index.html la pueda precargar.
const HERO = {
    avif: "/hero-800.avif 800w, /hero-1376.avif 1376w",
    jpg: "/hero-800.jpg 800w, /hero-1376.jpg 1376w",
    sizes: "100vw",
};

export default function MainFeaturedPost({post}) {
    return <Box position="relative" mb={3} overflow="hidden" style={{backgroundColor: "#001943", color: "#fff"}}>
        <picture>
            <source type="image/avif" srcSet={HERO.avif} sizes={HERO.sizes}/>
            <img src="/hero-800.jpg" srcSet={HERO.jpg} sizes={HERO.sizes} alt="" width="1376" height="768"
                 fetchpriority="high" decoding="async"
                 style={{position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover"}}/>
        </picture>
        <Box position="absolute" top={0} left={0} right={0} bottom={0}
             style={{background: 'linear-gradient(180deg, rgba(0,25,67,0.15) 0%, rgba(0,25,67,0.8) 100%)'}}/>
        <Box position="relative" px={3} py={{xs: 3, md: 6}}>
            <Typography component="h1" variant="h3" color="inherit" gutterBottom align="center">
                {post.title}
            </Typography>
            <Typography variant="h6" component="p" color="inherit" align="center"
                        style={{fontFamily: "inherit", fontWeight: 400, maxWidth: 560, margin: "0 auto"}}>
                {post.description}
            </Typography>
        </Box>
    </Box>;
}

MainFeaturedPost.propTypes = {
    post: PropTypes.object,
};
