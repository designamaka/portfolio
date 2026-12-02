import Link from "next/link";

export type Part = string | { text: string; href: string };

export function RichText({ parts }: { parts: Part[] }) {
  return parts.map((part, i) =>
    typeof part === "string" ? part
    : part.href.startsWith("http") ? <a key={i} className="link" href={part.href} target="_blank" rel="noopener noreferrer">{part.text}</a>
    : <Link key={i} className="link" href={part.href}>{part.text}</Link>,
  );
}
