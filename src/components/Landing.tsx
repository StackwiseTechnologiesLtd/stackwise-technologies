import type { ReactNode } from "react";
import CopyCommand from "@/components/CopyCommand";
import FaqList from "@/components/FaqList";
import HeroMock from "@/components/HeroMock";
import Mark from "@/components/Mark";
import Portfolio from "@/components/Portfolio";
import ProviderTabs from "@/components/ProviderTabs";
import WorkVisual from "@/components/WorkVisual";
import {
  bookingUrl,
  EMAIL,
  type Locale,
  type SiteCopy,
} from "@/lib/content";

function SectionLabel({ children }: { children: ReactNode }) {
  return <p className="mb-3 text-sm text-muted">{children}</p>;
}

function PrimaryButton({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="inline-flex items-center justify-center rounded-xl bg-accent px-5 py-3 text-[15px] font-semibold text-white shadow-[0_8px_24px_rgba(226,75,92,0.28)] transition-colors hover:bg-accent-hover"
    >
      {children}
    </a>
  );
}

function SecondaryButton({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className="inline-flex items-center justify-center rounded-xl border border-white/12 bg-[#141414] px-5 py-3 text-[15px] font-medium text-foreground transition-colors hover:bg-white/8"
    >
      {children}
    </a>
  );
}

function Hero({ locale, copy }: { locale: Locale; copy: SiteCopy }) {
  const hero = copy.hero;
  return (
    <section
      id="home"
      className="relative scroll-mt-24 overflow-hidden px-4 pb-16 pt-14 sm:px-6 sm:pt-20"
    >
      <div className="hero-glow pointer-events-none absolute inset-0" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-10">
        <div className="relative z-10 max-w-xl">
          <div className="mb-6 flex items-center gap-3">
            <Mark className="size-6" gradientId="sw-mark-hero" />
            <span className="text-lg font-semibold tracking-tight">
              {hero.brand}
            </span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
            {hero.headline}
            <span className="mt-1 block text-accent">
              {hero.headlineEmphasis}
            </span>
          </h1>
          <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted sm:text-base">
            {hero.subtitle}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <PrimaryButton href={bookingUrl()}>{hero.primaryCta}</PrimaryButton>
            <SecondaryButton href={`mailto:${EMAIL}`}>
              {hero.secondaryCta}
            </SecondaryButton>
          </div>
          <p className="mt-5 text-sm text-muted">
            {hero.offer}
          </p>
          <p className="mt-1.5 text-sm text-muted">{hero.requirement}</p>
          <div className="mt-8">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
              {hero.installLabel}
            </p>
            <CopyCommand
              value={EMAIL}
              copyLabel={hero.copyLabel}
              copiedLabel={hero.copiedLabel}
            />
          </div>
        </div>
        <div className="relative z-10 lg:pl-4">
          <HeroMock locale={locale} copy={hero} />
        </div>
      </div>
    </section>
  );
}

function Trust({ copy }: { copy: SiteCopy["trust"] }) {
  return (
    <section
      id="trust"
      className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20 sm:px-6"
    >
      <SectionLabel>{copy.label}</SectionLabel>
      <h2 className="max-w-3xl text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
        {copy.title}
      </h2>
      <div className="mt-6 max-w-3xl space-y-4 text-[15px] leading-relaxed text-muted sm:text-base">
        {copy.paragraphs.map((paragraph) => (
          <p key={paragraph.slice(0, 40)}>{paragraph}</p>
        ))}
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-2">
        <article
          className="rounded-2xl border border-dashed border-white/14 bg-[#080808] p-6 sm:p-8"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
            {copy.beforeLabel}
          </p>
          <ul className="mt-5 space-y-3.5">
            {copy.beforeItems.map((item) => (
              <li
                key={item}
                className="flex gap-3 text-[15px] leading-relaxed text-muted"
              >
                <span
                  className="mt-2 size-1.5 shrink-0 rounded-full bg-white/25"
                  aria-hidden
                />
                {item}
              </li>
            ))}
          </ul>
        </article>
        <article className="rounded-2xl border border-accent/30 bg-panel p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            {copy.afterLabel}
          </p>
          <ul className="mt-5 space-y-3.5">
            {copy.afterItems.map((item) => (
              <li
                key={item}
                className="flex gap-3 text-[15px] leading-relaxed text-foreground"
              >
                <span
                  className="mt-2 size-1.5 shrink-0 rounded-full bg-accent"
                  aria-hidden
                />
                {item}
              </li>
            ))}
          </ul>
        </article>
      </div>
      <p className="mt-10 max-w-2xl text-lg font-medium tracking-tight text-foreground">
        {copy.closer}
      </p>
    </section>
  );
}

function Process({ copy }: { copy: SiteCopy["process"] }) {
  const [first, second] = copy.steps;
  return (
    <section
      id="process"
      className="scroll-mt-24 border-y border-white/8 bg-[#050505] px-4 py-20 sm:px-6"
    >
      <div className="mx-auto max-w-6xl">
        <SectionLabel>{copy.label}</SectionLabel>
        <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">
          {copy.title}
        </h2>
        <p className="mt-4 max-w-2xl text-muted sm:text-lg">{copy.subtitle}</p>

        <ol className="mt-12 space-y-0 border-t border-white/10">
          {first ? (
            <li className="border-b border-white/10 py-10">
              <h3 className="text-2xl font-semibold tracking-tight">
                {first.title}
              </h3>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">
                {first.body}
              </p>
              <p className="mt-4 text-sm text-foreground/90">{first.detail}</p>
            </li>
          ) : null}
          {second ? (
            <li className="py-10">
              <h3 className="text-2xl font-semibold tracking-tight">
                {second.title}
              </h3>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">
                {second.body}
              </p>
              <p className="mt-4 text-sm text-foreground/90">{second.detail}</p>
            </li>
          ) : null}
        </ol>
        <p className="max-w-3xl text-sm leading-relaxed text-muted">
          {copy.timelineNote}
        </p>
      </div>
    </section>
  );
}

function Features({ copy }: { copy: SiteCopy["features"] }) {
  return (
    <section id="features" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20 sm:px-6">
      <SectionLabel>{copy.label}</SectionLabel>
      <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">
        {copy.title}
      </h2>
      <p className="mt-4 max-w-2xl text-muted sm:text-lg">{copy.subtitle}</p>

      <div className="mt-10 overflow-hidden rounded-2xl border border-white/10">
        <div className="grid gap-px bg-white/8 md:grid-cols-2">
          <article className="bg-black p-6 sm:p-8 md:col-span-2 md:row-span-2">
            <p className="text-sm text-muted">{copy.featuredKicker}</p>
            <p className="mt-3 text-5xl font-semibold tracking-tight sm:text-6xl">
              {copy.featuredValue}
              <span className="text-accent">.</span>
            </p>
            <p className="mt-2 font-mono text-sm text-accent">{copy.featuredHint}</p>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              {copy.featuredBody}
            </p>
          </article>
          {copy.cards.map((card) => (
            <article key={card.kicker} className="bg-black p-6 sm:p-8">
              <p className="text-sm text-muted">{card.kicker}</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight">
                {card.value}
              </p>
              <p className="mt-1 font-mono text-xs text-accent">{card.hint}</p>
              <p className="mt-3 text-sm leading-relaxed text-muted">{card.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Work({
  locale,
  copy,
}: {
  locale: Locale;
  copy: SiteCopy["work"];
}) {
  return (
    <section id="work" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20 sm:px-6">
      <SectionLabel>{copy.label}</SectionLabel>
      <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">
        {copy.title}
      </h2>
      <p className="mt-4 max-w-2xl text-muted sm:text-lg">{copy.subtitle}</p>
      <div className="mt-10 grid gap-3 sm:grid-cols-2">
        {copy.items.map((item, index) => (
          <article
            key={item.title}
            className="overflow-hidden rounded-2xl border border-white/10 bg-panel transition-colors hover:bg-panel-hover"
          >
            <WorkVisual index={index} locale={locale} />
            <div className="border-t border-white/8 p-6 sm:p-7">
              <h3 className="text-lg font-semibold tracking-tight sm:text-xl">
                {item.title}
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">
                {item.body}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Providers({ copy }: { copy: SiteCopy["providers"] }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-accent">
        {copy.kicker}
      </p>
      <SectionLabel>{copy.label}</SectionLabel>
      <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">
        {copy.title}
      </h2>
      <p className="mt-4 max-w-2xl text-muted sm:text-lg">{copy.subtitle}</p>
      <p className="mt-3 max-w-2xl text-sm text-muted">{copy.aside}</p>
      <ProviderTabs key={copy.tabs.map((tab) => tab.label).join("-")} copy={copy} />
      <p className="mt-4 text-xs text-muted">{copy.note}</p>

      <div className="mt-14 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {copy.inventoryLabel}
          </h3>
          <p className="mt-1 text-sm text-muted">{copy.inventoryCount}</p>
        </div>
      </div>
      <ul className="mt-8 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
        {copy.inventory.map((item) => (
          <li key={item.title} className="border-t border-white/8 pt-3">
            <p className="font-medium tracking-tight">{item.title}</p>
            <p className="mt-0.5 text-sm text-muted">{item.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CompareTable({
  id,
  copy,
}: {
  id?: string;
  copy: SiteCopy["compare"] | SiteCopy["cost"];
}) {
  const isCompare = "rows" in copy && "feature" in copy.rows[0];
  return (
    <section
      id={id}
      className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20 sm:px-6"
    >
      <SectionLabel>{copy.label}</SectionLabel>
      <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">
        {copy.title}
      </h2>
      <p className="mt-4 max-w-2xl text-muted sm:text-lg">{copy.subtitle}</p>
      <p className="mt-3 text-sm text-muted">{copy.scroll}</p>
      <div className="-mx-1 overflow-x-auto rounded-2xl border border-white/10 overscroll-x-contain sm:mx-0">
        <table className="w-full min-w-[20rem] border-collapse text-left text-sm sm:min-w-xl">
          <thead>
            <tr className="border-b border-white/10 text-muted">
              {copy.columns.map((column) => (
                <th key={column} className="px-5 py-4 font-medium">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isCompare
              ? (copy as SiteCopy["compare"]).rows.map((row) => (
                <tr
                  key={row.feature}
                  className="border-b border-white/8 last:border-0"
                >
                  <td className="px-5 py-4 font-medium">{row.feature}</td>
                  <td className="px-5 py-4 text-muted">{row.typical}</td>
                  <td className="px-5 py-4 text-accent">{row.stackwise}</td>
                </tr>
              ))
              : (copy as SiteCopy["cost"]).rows.map((row) => (
                <tr
                  key={row.need}
                  className="border-b border-white/8 last:border-0"
                >
                  <td className="px-5 py-4 font-medium">{row.need}</td>
                  <td className="px-5 py-4 text-muted">{row.scattered}</td>
                  <td className="px-5 py-4 text-accent">{row.stackwise}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted">{copy.footnote}</p>
    </section>
  );
}

function Architecture({ copy }: { copy: SiteCopy["architecture"] }) {
  return (
    <section
      id="delivery"
      className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20 sm:px-6"
    >
      <SectionLabel>{copy.label}</SectionLabel>
      <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">
        {copy.title}
      </h2>
      <p className="mt-4 max-w-2xl text-muted sm:text-lg">{copy.subtitle}</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {copy.pills.map((pill) => (
          <span
            key={pill}
            className="rounded-full border border-white/10 px-3 py-1 text-xs text-muted"
          >
            {pill}
          </span>
        ))}
      </div>
      <div className="mt-12 grid gap-10 md:grid-cols-3">
        {copy.steps.map((step) => (
          <article key={step.title}>
            <h3 className="text-xl font-semibold tracking-tight">
              {step.title}
            </h3>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">
              {step.body}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Faq({ copy }: { copy: SiteCopy["faq"] }) {
  return (
    <section id="faq" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20 sm:px-6">
      <h2 className="mb-8 text-3xl font-semibold tracking-tight sm:text-5xl">
        {copy.title}
      </h2>
      <FaqList items={copy.items} />
    </section>
  );
}

function Cta({ copy }: { copy: SiteCopy }) {
  const { cta, hero } = copy;
  return (
    <section className="px-2 pb-28 pt-8 sm:px-6">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-4xl border border-white/10 bg-[#0c0c0c] px-6 py-10 sm:px-10 sm:py-14 lg:px-14">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">
              {cta.kicker}
            </p>
            <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
              {cta.title}
            </h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted sm:text-base">
              {cta.subtitle}
            </p>
          </div>

          <div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <PrimaryButton href={bookingUrl()}>{hero.primaryCta}</PrimaryButton>
              <SecondaryButton href={`mailto:${EMAIL}`}>
                {hero.secondaryCta}
              </SecondaryButton>
            </div>
            <p className="mt-5 text-sm text-muted">{cta.offer}</p>
            <p className="mt-1.5 text-sm text-muted">{cta.requirement}</p>
            <div className="mt-8">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                {cta.installLabel}
              </p>
              <CopyCommand
                value={EMAIL}
                copyLabel={hero.copyLabel}
                copiedLabel={hero.copiedLabel}
              />
            </div>
            <p className="mt-4 text-sm text-muted">
              {cta.enterpriseBefore}{" "}
              <a
                href={bookingUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline decoration-white/25 underline-offset-4 hover:decoration-accent"
              >
                {cta.enterpriseLink}
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Landing({
  locale,
  copy,
}: {
  locale: Locale;
  copy: SiteCopy;
}) {
  return (
    <main>
      <Hero locale={locale} copy={copy} />
      <Trust copy={copy.trust} />
      <Process copy={copy.process} />
      <Features copy={copy.features} />
      <Portfolio copy={copy.portfolio} />
      <Work locale={locale} copy={copy.work} />
      <Providers copy={copy.providers} />
      <CompareTable id="compare" copy={copy.compare} />
      <CompareTable copy={copy.cost} />
      <Architecture copy={copy.architecture} />
      <Faq copy={copy.faq} />
      <Cta copy={copy} />
    </main>
  );
}
