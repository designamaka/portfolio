import Image from "next/image";
import { Shell } from "./Shell";
import { home, picture, section } from "@/lib/content";

const clients = section(home, "clients");

/** Same heading as every section; the clients are quiet tags, as wide as their names, in rows that use the full width. */
export function Clients() {
  return (
    <Shell id="clients" title={clients.heading} intro={clients.subheading}>
      <ul className="flex flex-wrap gap-x-2.5 gap-y-3">
        {clients.items.map((client: { name: string; logo: string }) => {
          const logo = picture(client.logo);
          return (
            <li key={client.name} className="flex h-8 items-center gap-2 rounded-lg border border-line px-3 transition-colors duration-200 hover:bg-surface">
              <span className="relative size-4 shrink-0 overflow-hidden rounded-[4px]">
                <Image src={logo.src} alt="" fill sizes="16px" className="object-contain" />
              </span>
              <span className="text-sm whitespace-nowrap text-fg/85">{client.name}</span>
            </li>
          );
        })}
      </ul>
    </Shell>
  );
}
