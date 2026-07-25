import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./AuthContext";
import { ThemeProvider } from "./ThemeContext";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/*
      Order matters here:
      1. BrowserRouter must be the outermost wrapper so that
         useLocation(), useNavigate(), Link etc. all work anywhere
         inside the tree — including inside Navbar, AuthContext, etc.
      2. ThemeProvider wraps everything so dark/light mode applies globally.
      3. AuthProvider wraps App so every page can access the logged-in user.
      4. App contains Navbar, Routes, Footer — all of which now have
         Router context available because BrowserRouter is above them.
    */}
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
