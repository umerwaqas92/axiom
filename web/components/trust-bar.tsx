const companies = [
  "Northwind",
  "Lumen",
  "Atlas",
  "Verve",
  "Kite",
  "Odeon",
  "Halcyon",
  "Meridian",
  "Cobalt",
  "Arbor",
];

export function TrustBar() {
  return (
    <section className="border-y border-ink-200/70 bg-cream/60 py-8">
      <div className="container-x">
        <div className="flex flex-col items-center gap-6">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-ink-400">
            Powering 10,000+ customer teams
          </p>

          <div className="mask-fade-x relative w-full overflow-hidden">
            <div className="flex w-max animate-marquee items-center gap-12 pr-12">
              {[...companies, ...companies].map((name, i) => (
                <span
                  key={`${name}-${i}`}
                  className="whitespace-nowrap text-[18px] font-medium tracking-[-0.02em] text-ink-300 transition hover:text-ink-500"
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
