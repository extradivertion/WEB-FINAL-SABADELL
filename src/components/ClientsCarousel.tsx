import { useState } from "react";

type LogoSize = "xs" | "sm" | "md" | "lg" | "xl";
type Client = { name: string; logo: string | null; size?: LogoSize };

const SIZE_CLASSES: Record<LogoSize, string> = {
  // xs: logos recortados al borde (sin aire alrededor), para que no se coman a los demás
  xs: "h-9 md:h-12",
  sm: "h-14 md:h-20",
  md: "h-16 md:h-24",
  lg: "h-20 md:h-32",
  xl: "h-24 md:h-36",
};

// Copias de la lista que forman la cinta. La animación desplaza exactamente
// una copia (-25% de la pista), así que el salto de vuelta es invisible.
// Con 4 copias siempre queda cinta de sobra para cubrir pantallas anchas.
const COPIES = 4;

const CLIENTS: Client[] = [
  { name: "La Roca Village", logo: "/logos/la-roca-village.png" },
  { name: "Discobus Barcelona", logo: "/logos/discobus-barcelona.png", size: "lg" },
  { name: "Kadora", logo: "/logos/kadora.webp", size: "xs" },
  { name: "Coca-Cola", logo: "/logos/coca-cola.png" },
  { name: "Mobster's Barcelona", logo: "/logos/mobsters.webp", size: "xs" },
  { name: "Bodas.net", logo: "/logos/bodas-net.png" },
  { name: "Club Natació Terrassa", logo: "/logos/club-natacio-terrassa.webp", size: "xs" },
  { name: "Bacardí", logo: "/logos/bacardi.png", size: "lg" },
  { name: "Corso Iluzione", logo: "/logos/corso-iluzione.png", size: "lg" },
  { name: "Poupée", logo: "/logos/poupee.webp", size: "xs" },
  { name: "Messika Paris", logo: "/logos/messika.webp", size: "xs" },
  { name: "Caprinos", logo: "/logos/caprinos.webp", size: "sm" },
  { name: "El Secret de Vilassar", logo: "/logos/el-secret-vilassar.png", size: "xl" },
  { name: "BBVA", logo: "/logos/bbva.webp", size: "xs" },
  { name: "Veolia", logo: "/logos/veolia.webp", size: "xs" },
  { name: "RobSurgical", logo: "/logos/robsurgical.webp", size: "xs" },
  { name: "Prosegur", logo: "/logos/prosegur.webp", size: "xs" },
  { name: "Forcadell", logo: "/logos/forcadell.webp", size: "xs" },
  { name: "Club Natació Catalunya", logo: "/logos/club-natacio-catalunya.webp", size: "sm" },
  { name: "Hospital de Sant Pau", logo: "/logos/sant-pau.webp", size: "sm" },
];

// Cifras del equipo (Lucas + DJ socio, con su permiso): CRM desde junio 2026 + historial del socio.
// Sin año porque incluyen eventos de antes de 2026. Reseñas = las de Google, solo de Extradivertion.
const STATS: { icon: string; value: string; label: string }[] = [
  { icon: "🎉", value: "+400", label: "eventos realizados" },
  { icon: "💍", value: "+100", label: "bodas" },
  { icon: "🎂", value: "+110", label: "cumpleaños" },
  { icon: "🥂", value: "+70", label: "fiestas privadas" },
  { icon: "💼", value: "+60", label: "eventos de empresa" },
  { icon: "🎧", value: "+60", label: "sesiones en locales" },
  { icon: "⭐", value: "+40", label: "reseñas de 5 estrellas" },
];

function StatsStrip() {
  return (
    <div className="relative overflow-hidden pb-3 pt-4 md:pb-6 md:pt-5" aria-label="Eventos realizados">
      <div
        className="flex w-max animate-clients-scroll"
        style={{ animationDirection: "reverse", animationDuration: "30s" }}
      >
        {Array.from({ length: COPIES }, (_, copy) => (
          <ul
            key={copy}
            className="flex shrink-0 list-none items-center gap-5 pr-5 md:gap-7 md:pr-7"
            aria-hidden={copy > 0}
          >
            {STATS.map((stat) => (
              <li key={stat.label} className="flex shrink-0 items-center gap-2.5 md:gap-3">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-lg md:h-14 md:w-14 md:text-2xl"
                  aria-hidden="true"
                >
                  {stat.icon}
                </span>
                <span className="whitespace-nowrap text-lg font-extrabold tracking-tight text-slate-800 md:text-[1.7rem]">
                  <span className="text-sky-600">{stat.value}</span> {stat.label}
                </span>
                <span className="ml-5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300 md:ml-7" aria-hidden="true" />
              </li>
            ))}
          </ul>
        ))}
      </div>
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-white to-transparent md:w-24"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white to-transparent md:w-24"
        aria-hidden="true"
      />
    </div>
  );
}


function ClientLogo({ client }: { client: Client }) {
  const [failed, setFailed] = useState(false);

  if (!client.logo || failed) {
    return (
      <span className="shrink-0 text-lg font-black uppercase tracking-tight text-slate-400 transition hover:text-sky-700 md:text-xl">
        {client.name}
      </span>
    );
  }

  return (
    <img
      src={client.logo}
      alt={client.name}
      className={`w-auto max-h-[20vh] shrink-0 object-contain mix-blend-multiply transition hover:scale-105 ${SIZE_CLASSES[client.size ?? "md"]}`}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

export default function ClientsCarousel() {
  return (
    <section
      className="relative z-10 -mt-px w-full bg-white pb-4 pt-1 md:pb-8 md:pt-2"
      aria-label="Marcas y espacios donde ha pinchado Extradivertion"
    >
      {/*
        Fundido de entrada desde el hero, suave: curva en S (smoothstep) en 11
        pasos para que no se note dónde empieza ni dónde acaba, y debajo un
        desenfoque que también entra poco a poco, como si la foto se disolviera.
      */}
      <div
        className="pointer-events-none absolute inset-x-0 -top-24 h-24 backdrop-blur-[6px] [mask-image:linear-gradient(to_bottom,transparent,black_85%)] md:-top-[22vh] md:h-[22vh]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 -top-24 h-24 bg-[linear-gradient(to_bottom,rgba(255,255,255,0)_0%,rgba(255,255,255,0.028)_10%,rgba(255,255,255,0.104)_20%,rgba(255,255,255,0.216)_30%,rgba(255,255,255,0.352)_40%,rgba(255,255,255,0.5)_50%,rgba(255,255,255,0.648)_60%,rgba(255,255,255,0.784)_70%,rgba(255,255,255,0.896)_80%,rgba(255,255,255,0.972)_90%,rgba(255,255,255,1)_100%)] md:-top-[22vh] md:h-[22vh]"
        aria-hidden="true"
      />

      <StatsStrip />

      <div className="relative overflow-hidden">
        {/* 20 logos: más lento que antes para que se puedan leer */}
        <div className="flex w-max animate-clients-scroll" style={{ animationDuration: "55s" }}>
          {Array.from({ length: COPIES }, (_, copy) => (
            <ul
              key={copy}
              className="flex shrink-0 list-none items-center gap-10 pr-10 md:gap-16 md:pr-16"
              aria-hidden={copy > 0}
            >
              {CLIENTS.map((client) => (
                <li key={client.name} className="flex shrink-0 items-center">
                  <ClientLogo client={client} />
                </li>
              ))}
            </ul>
          ))}
        </div>

        {/* Fundidos laterales: los logos entran y salen sin corte seco */}
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-white to-transparent md:w-24"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white to-transparent md:w-24"
          aria-hidden="true"
        />
      </div>

      {/* Fundido de salida al gris de la pagina, por debajo de los logos */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-b from-white to-slate-100 md:h-8"
        aria-hidden="true"
      />
    </section>
  );
}
