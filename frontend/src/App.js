import React from 'react';
import './App.css';
import {ThemeProvider} from "@material-ui/styles";
import CssBaseline from "@material-ui/core/CssBaseline";
import {BrowserRouter as Router} from "react-router-dom";
import MainPanel from "./MainPanel";
import theme from "./theme";

function App() {
    return (
        <div className="App">
            <ThemeProvider theme={theme}>
                <CssBaseline/>
                <Router>
                    <MainPanel/>
                </Router>
            </ThemeProvider>
        </div>
    );
}

export default App;
