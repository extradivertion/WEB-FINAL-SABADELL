import { useState, type ChangeEvent, type FormEvent } from "react";
import { BUSINESS } from "../data/business";
import { reportConversionAndRedirect } from "./useGoogleAds";
import { cameFromGoogleAds, getGclidForForm } from "../lib/consent";

export type ContactFormData = {
  name: string;
  phone: string;
  email: string;
  eventType: string;
  eventDate: string;
  location: string;
  guests: string;
  hours: string;
  venueType: string;
  details: string;
};

const emptyForm = (location: string): ContactFormData => ({
  name: "",
  phone: "",
  email: "",
  eventType: "",
  eventDate: "",
  location,
  guests: "",
  hours: "",
  venueType: "",
  details: "",
});

/**
 * El campo <input type="date"> entrega la fecha como "2026-10-15". Se
 * construye el Date con los tres numeros por separado y no con `new Date(iso)`,
 * porque esa forma interpreta la cadena como UTC y en España adelanta o
 * atrasa un dia segun la hora.
 */
const formatearFecha = (iso: string) => {
  const [anio, mes, dia] = iso.split("-").map(Number);
  if (!anio || !mes || !dia) return iso;

  const fecha = new Date(anio, mes - 1, dia);
  const largo = fecha.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const corto = `${String(dia).padStart(2, "0")}/${String(mes).padStart(2, "0")}/${anio}`;

  return `${largo.charAt(0).toUpperCase()}${largo.slice(1)} — ${corto}`;
};

const fechaCorta = (iso: string) => {
  const [anio, mes, dia] = iso.split("-").map(Number);
  if (!anio || !mes || !dia) return "";
  return `${String(dia).padStart(2, "0")}/${String(mes).padStart(2, "0")}/${anio}`;
};

type UseContactFormOptions = {
  defaultLocation: string;
  pageLabel: string;
};

export function useContactForm({ defaultLocation, pageLabel }: UseContactFormOptions) {
  const [formData, setFormData] = useState<ContactFormData>(() => emptyForm(defaultLocation));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  // Si FormSubmit falla, el lead no se pierde: le damos sus respuestas ya
  // escritas en un WhatsApp para que las mande con un toque.
  const [fallbackWhatsappHref, setFallbackWhatsappHref] = useState("");

  const handleInputChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const field = e.target.dataset.field as keyof ContactFormData | undefined;
    const { value } = e.target;
    if (!field) return;
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const setField = (field: keyof ContactFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError("");
    setFallbackWhatsappHref("");
    setIsSubmitting(true);

    const ubicacion = formData.location || defaultLocation || "No indicada";
    const fecha = formData.eventDate ? formatearFecha(formData.eventDate) : "Sin fecha cerrada";

    // FormSubmit sustituye los espacios del nombre del campo por guiones bajos
    // ("Fecha del evento" se lee "Fecha_del_evento"), asi que cada etiqueta va
    // en una sola palabra para que la tabla del correo quede limpia.
    const origen = cameFromGoogleAds()
      ? "Google Ads"
      : document.referrer
        ? document.referrer.replace(/^https?:\/\//, "").split("/")[0]
        : "Directo";

    // Correo corto: 4 o 5 líneas para leerlo de un vistazo, también en el móvil.
    // Lo que no ha rellenado no sale.
    const espacio =
      formData.venueType === "Ambos"
        ? "interior y exterior"
        : formData.venueType && formData.venueType !== "No lo sé"
          ? formData.venueType.toLowerCase()
          : "";
    const detalles = [
      formData.guests ? `${formData.guests} invitados` : "",
      formData.hours,
      espacio,
    ]
      .filter(Boolean)
      .join(" · ");
    // GCLID para importar en Google Ads los leads que acaben reservando. Solo
    // viaja si la persona ha aceptado las cookies.
    const gclid = getGclidForForm();
    const origenCompleto = [
      cameFromGoogleAds() ? (gclid ? `Google Ads (GCLID ${gclid})` : "Google Ads (sin cookies)") : origen,
      `página ${pageLabel}`,
    ].join(" · ");

    // Fecha corta con el día de la semana: "sáb 20/03/2027".
    const fechaEvento = formData.eventDate
      ? `${new Date(`${formData.eventDate}T12:00:00`).toLocaleDateString("es-ES", { weekday: "short" }).replace(".", "")} ${fechaCorta(formData.eventDate)}`
      : "Sin fecha cerrada";

    const campos: [string, string][] = [
      ["Cliente", [formData.name, formData.phone, formData.email.trim()].filter(Boolean).join(" · ")],
      ["Evento", [formData.eventType, fechaEvento, ubicacion].filter(Boolean).join(" · ")],
      ...(detalles ? [["Detalles", detalles] as [string, string]] : []),
      ...(formData.details.trim() ? [["Comentario", formData.details.trim()] as [string, string]] : []),
      ["Origen", origenCompleto],
    ];

    // Asunto con lo esencial, para identificarlo desde la bandeja de entrada
    const asunto = [
      formData.eventType || "Evento",
      ubicacion !== "No indicada" ? `en ${ubicacion}` : "",
      formData.eventDate ? `· ${fechaCorta(formData.eventDate)}` : "",
      `· ${formData.name}`,
    ]
      .filter(Boolean)
      .join(" ");
    const replyTo = formData.email.trim();

    // Web3Forms es el servicio principal. "email" es un nombre reservado allí
    // (lo usa como responder a), por eso el correo del cliente va dentro de "Cliente".
    const web3formsPayload = new FormData();
    web3formsPayload.append("access_key", BUSINESS.web3formsAccessKey);
    web3formsPayload.append("subject", `Presupuesto: ${asunto}`);
    web3formsPayload.append("from_name", "Web Extradivertion");
    if (replyTo) web3formsPayload.append("replyto", replyTo);
    // Web3Forms estropea las tildes en los nombres de campo (sale "TelÃ©fono"),
    // así que ahí van sin tilde. Los valores sí llegan bien.
    const nombreWeb3forms = (nombre: string) => nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    campos.forEach(([nombre, valor]) => web3formsPayload.append(nombreWeb3forms(nombre), valor));

    // FormSubmit queda de reserva por si Web3Forms falla.
    // FormSubmit sustituye los espacios del nombre del campo por guiones bajos,
    // asi que cada etiqueta va en una sola palabra para que la tabla quede limpia.
    const formSubmitPayload = new FormData();
    campos.forEach(([nombre, valor]) => formSubmitPayload.append(nombre, valor));
    formSubmitPayload.append("_subject", `Presupuesto: ${asunto}`);
    if (replyTo) {
      // Solo si lo han dejado: un _replyto vacio hace fallar el envio.
      formSubmitPayload.append("_replyto", replyTo);
    }
    formSubmitPayload.append("_template", "table");
    formSubmitPayload.append("_captcha", "false");
    formSubmitPayload.append("_url", `${BUSINESS.siteUrl}/`);

    const enviar = async (url: string, body: FormData) => {
      const response = await fetch(url, { method: "POST", headers: { Accept: "application/json" }, body });
      if (!response.ok) throw new Error(`${url} respondió ${response.status}`);
      const result = await response.json();
      if (result?.success !== true && result?.success !== "true") {
        throw new Error(`${url}: ${result?.message || "sin éxito"}`);
      }
    };

    try {
      try {
        await enviar(BUSINESS.web3formsAction, web3formsPayload);
      } catch (errorPrincipal) {
        console.error(errorPrincipal);
        await enviar(BUSINESS.formSubmitAction, formSubmitPayload);
      }

      reportConversionAndRedirect(BUSINESS.thankYouPath);
    } catch (error) {
      console.error(error);
      const resumen = [
        "Hola, quiero pedir presupuesto. Os paso mis datos:",
        `Nombre: ${formData.name}`,
        `Teléfono: ${formData.phone}`,
        formData.email.trim() ? `Email: ${formData.email.trim()}` : "",
        `Evento: ${formData.eventType || "No indicado"}`,
        `Fecha: ${fecha}`,
        `Lugar: ${ubicacion}`,
        `Invitados: ${formData.guests || "No indicado"}`,
        `Duración: ${formData.hours || "No indicado"}`,
        `Espacio: ${formData.venueType || "No indicado"}`,
        formData.details.trim() ? `Detalles: ${formData.details.trim()}` : "",
      ]
        .filter(Boolean)
        .join("\n");
      setFallbackWhatsappHref(`${BUSINESS.whatsappHref.split("?")[0]}?text=${encodeURIComponent(resumen)}`);
      setFormError(
        "No hemos podido enviar el formulario. Mándanos tus respuestas por WhatsApp, ya están escritas: solo tienes que darle a enviar."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return { formData, isSubmitting, formError, fallbackWhatsappHref, handleInputChange, setField, handleSubmit };
}
