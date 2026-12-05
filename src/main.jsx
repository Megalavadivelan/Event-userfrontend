
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import App from "./App.jsx";
import "./styles/Theme.css";
import { installHttpDiagnostics } from "./services/httpDiagnostics.js";

installHttpDiagnostics();

const savedTheme = localStorage.getItem("theme");
document.documentElement.dataset.theme =
  savedTheme === "light" ||
  savedTheme === "blue" ||
  savedTheme === "orange" ||
  savedTheme === "pink" ||
  savedTheme === "green"
    ? savedTheme
    : "dark";

ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </GoogleOAuthProvider>
);
