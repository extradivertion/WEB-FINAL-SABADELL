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

  const buttonClasses =
    "flex-1 rounded-full px-5 py-2.5 text-sm font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:flex-none";

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Aviso de cookies"
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-4 text-slate-700 shadow-[0_20px_55px_rgba(15,23,42,0.25)] md:bottom-5 md:p-5"
    >
      <p className="text-sm leading-6">
        Usamos cookies propias técnicas y cookies de Google Ads para saber qué anuncios funcionan. Las de Google Ads
        solo se activan si las aceptas. Puedes cambiar tu elección cuando quieras desde "Configurar cookies", al
        final de la página.
      </p>
      <div className="mt-3 flex gap-3">
        <button type="button" onClick={() => decide("denied")} className={`${buttonClasses} border border-slate-300 bg-white text-slate-900 hover:bg-slate-50`}>
          Rechazar
        </button>
        <button type="button" onClick={() => decide("granted")} className={`${buttonClasses} border border-sky-700 bg-sky-700 text-white hover:bg-sky-800`}>
          Aceptar
        </button>
      </div>
    </div>
  );
}
