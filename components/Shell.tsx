/** Every subheading ends with a full stop, whatever the text file says. */
const stop = (text: string) => (/[.!?…]$/.test(text.trim()) ? text : `${text.trim()}.`);

/** Section layout: a small title on top, everything else underneath. */
export function Shell({ id, title, intro, aside, children, level = "h2", className = "" }: {
  id: string; title: string; intro?: string; aside?: React.ReactNode; children: React.ReactNode; level?: "h1" | "h2"; className?: string;
}) {
  const Title = level;
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`py-8 sm:py-12 ${className}`}>
      <div className="wrap">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div className="min-w-0">
            <Title id={`${id}-title`} className="flex items-center gap-2.5 text-base font-medium text-fg">
              <span className="size-2 rounded-full bg-fg" aria-hidden="true" />
              {title}
            </Title>
            {intro && <p className="mt-2 max-w-[56ch] text-base leading-relaxed text-pretty">{stop(intro)}</p>}
          </div>
          {aside}
        </div>
        {children}
      </div>
    </section>
  );
}
