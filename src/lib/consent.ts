/**
 * Consentimiento de cookies (Consent Mode v2 de Google) y GCLID.
 *
 * - index.html arranca gtag con todo "denied" y, si la persona ya aceptó en
 *   una visita anterior, lo pasa a "granted" antes del primer `config`.
 * - Aquí se guarda la decisión, se avisa a gtag cuando cambia y se guarda el
 *   GCLID (90 días) solo si hay consentimiento, para mandarlo con el formulario
 *   e importar luego en Google Ads qué leads acaban reservando.
 *
 * Las claves de localStorage las lee también el script de index.html: si se
 * cambian aquí, hay que cambiarlas allí.
 */

const CONSENT_KEY = "xd_cookie_consent";
const CONSENT_DATE_KEY = "xd_cookie_consent_date";
const GCLID_KEY = "xd_gclid";

/** Se vuelve a preguntar pasado un año. */
const CONSENT_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;
/** Google Ads acepta conversiones importadas hasta 90 días después del clic. */
const GCLID_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;

export const CONSENT_OPEN_EVENT = "xd:abrir-cookies";

export type ConsentDecision = "granted" | "denied";

type GtagWindow = typeof window & { gtag?: (...args: unknown[]) => void };

const safeGet = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeSet = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Navegación privada o almacenamiento bloqueado: seguimos sin guardar.
  }
};

const safeRemove = (key: string) => {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Nada que hacer.
  }
};

/** Decisión guardada, o null si no la hay o ha caducado. */
export function getConsent(): ConsentDecision | null {
  const value = safeGet(CONSENT_KEY);
  const date = Number(safeGet(CONSENT_DATE_KEY));
  if (value !== "granted" && value !== "denied") return null;
  if (!date || Date.now() - date > CONSENT_MAX_AGE_MS) return null;
  return value;
}

/** GCLID de la URL de esta visita (también gbraid/wbraid de iPhone). */
let gclidFromUrl = "";

/** Se llama una vez al cargar la página, antes de pintar. */
export function captureGclid() {
  const params = new URLSearchParams(window.location.search);
  gclidFromUrl = params.get("gclid") || params.get("gbraid") || params.get("wbraid") || "";
  if (gclidFromUrl && getConsent() === "granted") {
    safeSet(GCLID_KEY, JSON.stringify({ id: gclidFromUrl, t: Date.now() }));
  }
}

const storedGclid = () => {
  try {
    const saved = JSON.parse(safeGet(GCLID_KEY) || "null") as { id?: string; t?: number } | null;
    if (saved?.id && saved.t && Date.now() - saved.t <= GCLID_MAX_AGE_MS) return saved.id;
  } catch {
    // Valor corrupto: se ignora.
  }
  return "";
};

/** True si la visita viene de un anuncio (ahora o en los últimos 90 días). */
export function cameFromGoogleAds() {
  return Boolean(gclidFromUrl || storedGclid());
}

/** GCLID para el formulario: solo si la persona ha aceptado las cookies. */
export function getGclidForForm() {
  if (getConsent() !== "granted") return "";
  return gclidFromUrl || storedGclid();
}

export function saveConsent(decision: ConsentDecision) {
  safeSet(CONSENT_KEY, decision);
  safeSet(CONSENT_DATE_KEY, String(Date.now()));

  const state = decision === "granted" ? "granted" : "denied";
  (window as GtagWindow).gtag?.("consent", "update", {
    ad_storage: state,
    ad_user_data: state,
    ad_personalization: state,
    analytics_storage: state,
  });

  if (decision === "granted") {
    if (gclidFromUrl) safeSet(GCLID_KEY, JSON.stringify({ id: gclidFromUrl, t: Date.now() }));
  } else {
    safeRemove(GCLID_KEY);
  }
}

/** Vuelve a mostrar el aviso (enlace "Configurar cookies" del pie). */
export function openConsentBanner() {
  window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));
}
