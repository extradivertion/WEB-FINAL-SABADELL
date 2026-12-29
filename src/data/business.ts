export const BUSINESS = {
  name: "Extradivertion",
  phoneDisplay: "644 353 133",
  phoneHref: "+34644353133",
  email: "smextradivertion@gmail.com",
  whatsappHref:
    "https://wa.me/34644353133?text=Hola%2C%20quiero%20pedir%20presupuesto%20para%20un%20evento.",
  // Formulario: Web3Forms es el principal y FormSubmit la reserva. La clave de
  // Web3Forms es pública por diseño (va en el navegador); solo sirve para
  // mandar correos a la cuenta de Extradivertion.
  web3formsAction: "https://api.web3forms.com/submit",
  web3formsAccessKey: "180598c3-ecf6-419f-bba6-54e60549d2e7",
  formSubmitAction: "https://formsubmit.co/ajax/smextradivertion@gmail.com",
  siteUrl: "https://extradivertion.com",
  thankYouPath: "/gracias",
} as const;

/**
 * Etiquetas de conversión de Google Ads.
 * El tag global (AW-18165194989) se carga en index.html; aquí solo van los
 * `send_to` de cada conversión.
 */
export const GOOGLE_ADS = {
  formConversionSendTo: "AW-18165194989/fue-CO-i8tocEO3B69VD",
  whatsappConversionSendTo: "AW-18165194989/DFQsCL7lt9McEO3B69VD",
  phoneConversionSendTo: "AW-18165194989/lN16CIiJuNMcEO3B69VD",
} as const;

export const getCanonicalUrl = (path: string) =>
  path === "/" ? `${BUSINESS.siteUrl}/` : `${BUSINESS.siteUrl}${path}`;
