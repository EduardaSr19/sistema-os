import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import App from "./App.jsx";
import { queryClient } from "./lib/queryClient.js";
import { iniciarTema } from "./lib/tema.js";
import { AvisosProvider } from "./components/ui/Avisos.jsx";
import "./index.css";

iniciarTema();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <AvisosProvider>
        <App />
      </AvisosProvider>
    </QueryClientProvider>
  </React.StrictMode>
);
