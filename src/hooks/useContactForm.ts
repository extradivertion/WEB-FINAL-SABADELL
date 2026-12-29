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

    const payload = new FormData();

    payload.append("Nombre", formData.name);
    payload.append("Teléfono", formData.phone);
    payload.append("Email", formData.email || "No lo ha dejado");
    payload.append("Evento", formData.eventType);
    payload.append("Fecha", fecha);
    payload.append("Lugar", ubicacion);
    payload.append("Invitados", formData.guests || "No indicado");
    payload.append("Duración", formData.hours || "No indicado");
    payload.append("Espacio", formData.venueType || "No indicado");
    payload.append("Detalles", formData.details || "Nada más");
    payload.append("Página", pageLabel);
    payload.append("Origen", origen);
    // GCLID para importar en Google Ads los leads que acaben reservando. Solo
    // viaja si la persona ha aceptado las cookies.
    payload.append(
      "GCLID",
      getGclidForForm() || (cameFromGoogleAds() ? "Sin consentimiento de cookies" : "No viene de un anuncio")
    );
    payload.append("Enlace", window.location.href);

    // Asunto con lo esencial, para identificarlo desde la bandeja de entrada
    const asunto = [
      formData.eventType || "Evento",
      ubicacion !== "No indicada" ? `en ${ubicacion}` : "",
      formData.eventDate ? `· ${fechaCorta(formData.eventDate)}` : "",
      `· ${formData.name}`,
    ]
      .filter(Boolean)
      .join(" ");

    payload.append("_subject", `Presupuesto: ${asunto}`);
    if (formData.email.trim()) {
      // Solo si lo han dejado: un _replyto vacio hace fallar el envio.
      payload.append("_replyto", formData.email.trim());
    }
    payload.append("_template", "table");
    payload.append("_captcha", "false");
    payload.append("_url", `${BUSINESS.siteUrl}/`);

    try {
      const response = await fetch(BUSINESS.formSubmitAction, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: payload,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "No se pudo enviar la solicitud");
      }

      const result = await response.json();
      if (result?.success !== true && result?.success !== "true") {
        throw new Error("No se pudo enviar la solicitud");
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
