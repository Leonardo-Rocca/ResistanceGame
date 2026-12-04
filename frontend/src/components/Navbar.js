import React from "react";
import AppBar from "@material-ui/core/AppBar";
import Toolbar from "@material-ui/core/Toolbar";
import Typography from "@material-ui/core/Typography";
import IconButton from "@material-ui/core/IconButton";
import HomeIcon from '@material-ui/icons/Home';
import HelpIcon from '@material-ui/icons/Help';
import {Link} from "react-router-dom";
import RulesDialog from "./Rules";

export default function Navbar() {
    const [rulesOpen, setRulesOpen] = React.useState(false);

    return <AppBar position="static">
        <Toolbar>
            <IconButton edge="start" color="inherit" component={Link} to="/" aria-label="Inicio">
                <HomeIcon/>
            </IconButton>
            <Typography variant="h6" component="div" align="center" style={{flexGrow: 1}}>
                Avalon
            </Typography>
            <IconButton edge="end" color="inherit" onClick={() => setRulesOpen(true)} aria-label="Reglas">
                <HelpIcon/>
            </IconButton>
        </Toolbar>
        <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)}/>
    </AppBar>;
}
