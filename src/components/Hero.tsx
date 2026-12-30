import { BUSINESS } from "../data/business";
import type { PageConfig } from "../data/pageConfigs";
import { useHeroRotation } from "../hooks/useHeroRotation";
import { CtaButton, InstantReplyBadge, LightningIcon, WhatsAppIcon } from "./ui";

export default function Hero({ pageConfig }: { pageConfig: PageConfig }) {
  const currentImage = useHeroRotation(pageConfig.heroImages.length);
  const [subtitleLead, ...subtitleRest] = pageConfig.heroSubtitle.split(". ");
  const subtitleTail = subtitleRest.join(". ");

  return (
    <section
      id="inicio"
      className="relative flex min-h-[calc(100svh-11.5rem)] items-center overflow-hidden bg-slate-950 md:min-h-[calc(100svh-14rem)]"
    >
      {pageConfig.heroImages.map((image, index) => (
        <img
          key={image}
          src={image}
          alt=""
          aria-hidden="true"
          fetchPriority={index === 0 ? "high" : "low"}
          loading="eager"
          decoding={index === 0 ? "sync" : "async"}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
            pageConfig.heroImages.length === 2
              ? `lg:w-[54%] lg:opacity-100 lg:transition-none ${
                  index === 0
                    ? "lg:left-0 lg:right-auto lg:object-[center_48%]"
                    : "lg:left-auto lg:right-0 lg:object-[center_38%] lg:[mask-image:linear-gradient(to_right,transparent,black_15%)]"
                }`
              : ""
          } ${index === currentImage ? "opacity-100" : "opacity-0"}`}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/60 via-slate-950/38 to-slate-950/30" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.05),transparent_28%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(125,211,252,0.08),transparent_32%)]" />
      {/* Oscurece el pie de la foto para que la tarjeta blanca de abajo destaque limpia */}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-slate-950/70 md:h-56" />

      <div className="relative mx-auto w-full max-w-7xl px-4 pb-14 pt-10 md:px-6 md:pt-[clamp(1.5rem,5vh,3.5rem)] md:pb-[clamp(4rem,8vh,5rem)]">
        <div className="mx-auto max-w-5xl text-center">
          <h1
            className="text-[40px] min-[380px]:text-[46px] font-display uppercase leading-[0.9] tracking-[0.005em] text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.35)] sm:text-6xl md:text-[clamp(3.25rem,min(7.6vw,13.5vh),7rem)]"
          >
            <span className="block">{pageConfig.heroLine1}</span>
            <span className="mt-2 block bg-gradient-to-r from-sky-100 via-cyan-200 to-sky-400 bg-clip-text text-transparent drop-shadow-[0_8px_26px_rgba(56,189,248,0.25)] md:mt-3">
              {pageConfig.heroLine2}
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-4xl text-base leading-6 min-[380px]:text-lg min-[380px]:leading-7 font-semibold text-slate-100 drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)] sm:text-2xl md:mt-[clamp(0.75rem,2.5vh,1.75rem)] md:text-[clamp(1.25rem,min(2.4vw,3.7vh),2.15rem)] md:leading-tight">
            {subtitleTail ? (
              <>
                <span className="text-sky-200/90">
                  ¡{subtitleLead}!
                </span>
                <br />
                {subtitleTail}
              </>
            ) : (
              pageConfig.heroSubtitle
            )}
          </p>

          <div className="mt-7 flex flex-col justify-center gap-3.5 sm:flex-row sm:flex-wrap sm:gap-5 md:mt-[clamp(2.5rem,4.8vh,3rem)]">
            <CtaButton href="#formulario" size="xl" variant="solid-invert" pulse className="w-full sm:w-auto">
              <InstantReplyBadge />
              <LightningIcon />
              Pedir presupuesto
            </CtaButton>
            <CtaButton href={BUSINESS.whatsappHref} size="xl" variant="outline-dark" className="w-full sm:w-auto">
              <WhatsAppIcon />
              Hablar por WhatsApp
            </CtaButton>
          </div>
        </div>
      </div>
    </section>
  );
}
