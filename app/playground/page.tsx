import type { Metadata } from "next";
import { PlaygroundCards } from "@/components/PlaygroundCards";
import { Shell } from "@/components/Shell";

export const metadata: Metadata = { title: "Playground", description: "Products and templates Chiamaka Emmanuel has made and shipped in free time.", alternates: { canonical: "/playground" } };

export default function Playground() {
  return (
    <Shell id="playground" level="h1" title="Playground" intro="Things I've shipped, designed and found helpful." className="rise">
      <PlaygroundCards />
    </Shell>
  );
}
