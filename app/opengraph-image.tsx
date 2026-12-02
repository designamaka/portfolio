import { ogCard, ogSize } from "@/lib/og";

export const alt = "Chiamaka Emmanuel, Product Designer";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogCard("Product Designer", "4 years designing fintech, marketplace and AI products for web and mobile");
}
