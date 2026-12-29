import { useEffect, useState, useSyncExternalStore } from "react";
import { CONSENT_OPEN_EVENT, getConsent, saveConsent, type ConsentDecision } from "../lib/consent";

/**
 * Aviso de cookies. Solo se pinta en el navegador (nunca en el HTML del
 * prerender), cuando no hay decisión guardada o desde "Configurar cookies"
 * del pie. Aceptar y rechazar tienen el mismo peso, como pide la AEPD.
 */
export default function CookieBanner() {
  // false en el prerender y durante la hidratación; true después, ya en el navegador.
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [decided, setDecided] = useState(false);
  const [reopened, setReopened] = useState(false);

  useEffect(() => {
    const open = () => setReopened(true);
    window.addEventListener(CONSENT_OPEN_EVENT, open);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, open);
  }, []);

  const visible = isClient && (reopened || (!decided && getConsent() === null));

  if (!visible) return null;

  const decide = (decision: ConsentDecision) => {
    saveConsent(decision);
    setDecided(true);
    setReopened(false);
  };

  // Abre la política de cookies del pie (es un <details>) y baja hasta ella.
  const openPolicy = () => {
    const policy = document.getElementById("politica-cookies");
    if (policy instanceof HTMLDetailsElement) policy.open = true;
  };

  const buttonClasses =
    "rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400";

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Aviso de cookies"
      className="fixed bottom-3 left-3 right-3 z-[60] flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-slate-900/95 px-3.5 py-2.5 text-xs text-slate-200 shadow-lg backdrop-blur sm:right-auto sm:max-w-sm"
    >
      <p className="min-w-0 flex-1 leading-5">
        Usamos cookies para medir nuestros anuncios.{" "}
        <a href="#politica-cookies" onClick={openPolicy} className="underline underline-offset-2 hover:text-white">
          Más info
        </a>
      </p>
      <div className="flex shrink-0 gap-2">
        <button type="button" onClick={() => decide("denied")} className={`${buttonClasses} text-slate-300 hover:text-white`}>
          Rechazar
        </button>
        <button type="button" onClick={() => decide("granted")} className={`${buttonClasses} bg-white text-slate-900 hover:bg-slate-100`}>
          Aceptar
        </button>
      </div>
    </div>
  );
}
