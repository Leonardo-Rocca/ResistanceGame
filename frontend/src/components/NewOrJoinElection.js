import React from 'react';
import {Link} from "react-router-dom";
import Button from "@material-ui/core/Button";
import Box from "@material-ui/core/Box";
import Container from "@material-ui/core/Container";
import Typography from "@material-ui/core/Typography";
import MenuBookIcon from '@material-ui/icons/LibraryBooks';
import MainFeaturedPost from "./MainImage";
import RulesDialog, {RoleList} from "./Rules";
import castle from "../images/castle.jpeg";

export default function NewOrJoinGame() {
    const [rulesOpen, setRulesOpen] = React.useState(false);

    return (<>
        <MainFeaturedPost post={{title: 'Avalon', description: 'Roles ocultos para jugar en persona', image: castle}}/>
        <Container maxWidth="sm">
            <Typography color="textSecondary" paragraph>
                Creá una partida, compartí el link con tus amigos y cada uno ve su personaje secreto en su celular.
            </Typography>

            <Button variant="contained" color="primary" size="large" fullWidth component={Link} to="/new">
                Crear partida
            </Button>
            <Box mt={1}>
                <Button component={Link} to="/join">Unirse con un código</Button>
            </Box>

            <Box mt={5} textAlign="left">
                <Typography variant="h5" component="h2" gutterBottom align="center">Cómo se juega</Typography>
                <Typography variant="body2" color="textSecondary" paragraph align="center">
                    Los leales a Arturo intentan completar misiones mientras los esbirros de Mordred, infiltrados
                    entre ellos, intentan sabotearlas.
                </Typography>
                <Box textAlign="center">
                    <Button variant="outlined" color="primary" onClick={() => setRulesOpen(true)}>
                        <MenuBookIcon style={{marginRight: 8}}/> Ver reglas
                    </Button>
                </Box>
                <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)}/>

                <Typography variant="h5" component="h2" align="center" style={{marginTop: 32}}>Personajes</Typography>
                <RoleList/>
            </Box>
        </Container>
    </>);
}
