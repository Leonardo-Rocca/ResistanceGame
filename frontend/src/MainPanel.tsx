import * as React from "react";
import Navbar from "./components/Navbar";
import {Game} from "./components/Game";
import Footer from "./components/Footer";

export default function MainPanel() {
    return <div>
        <Navbar/>
        <Game/>
        <Footer/>
    </div>;
}
