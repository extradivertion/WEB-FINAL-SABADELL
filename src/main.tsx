import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { captureGclid } from "./lib/consent";

// Antes de pintar: guarda el GCLID del anuncio si ya hay consentimiento.
captureGclid();

const root = document.getElementById("root")!;
const app = (
  <StrictMode>
    <App path={window.location.pathname} />
  </StrictMode>
);

// Las rutas publicadas llegan ya pintadas desde el build; en dev y en el 404 el root viene vacío.
if (root.hasChildNodes()) {
  hydrateRoot(root, app);
} else {
  createRoot(root).render(app);
}
