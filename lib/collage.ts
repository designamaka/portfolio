import { picture } from "./content";
import type { Note, Piece } from "@/components/Collage";

/** `tag` is the little handwritten label that pops up on hover */
type Place = { at: [number, number, number]; small?: [number, number, number]; rotate?: number; tag?: string };

const photo = (kind: "pin" | "print", file: string, alt: string, place: Place, caption?: string): Piece =>
  ({ id: file, kind, alt, ...picture(`assets/collage/${file}`), ...place, ...(caption ? { caption } : {}) }) as Piece;

const record = (place: Place): Piece => ({
  id: "record", kind: "record", title: "Gratitude", artist: "Brandon Lake",
  href: "https://open.spotify.com/track/4VI7berVSzuaBt1BGrBksC", ...place,
});
const sticky = (place: Place): Piece => ({ id: "ravo", kind: "sticky", small_line: "currently building", big_line: "Ravo UI", href: "https://ravo-ui.vercel.app", ...place });
const journal = (place: Place): Piece => ({
  id: "flourishes", kind: "journal", title: "She Flourishes", line: "faith, finances and a life you're proud of",
  href: "https://www.tiktok.com/@she.flourishes", ...place,
});

const road = "My photo of a paved road lined with palm trees";
const wheel = "My photo of a ferris wheel at dusk";
const sunset = "My photo of a sunset behind palm trees";
const cebu = "My photo of a beach in Cebu, Philippines, with white umbrellas, a young palm and turquoise sea";

// a shopping list for ChopBetter, my meal planning product
const market = (place: Place): Piece => ({
  id: "market", kind: "list", title: "market list", href: "https://chopbetter.ng",
  items: [["egusi", true], ["ogbono", true], ["garri", false], ["yam", false]], ...place,
});
const chess = (place: Place): Piece => ({ id: "chess", kind: "chess", ...place });

export const homePieces: Piece[] = [
  photo("print", "photo-cebu.jpg", cebu, { at: [20.5, 8, 16.5], small: [2, 3, 31], rotate: -6, tag: "Cebu, Philippines" }),
  photo("print", "photo-wheel.jpg", wheel, { at: [63, 7, 16.5], small: [67, 2, 31], rotate: 6, tag: "round and round" }),
  photo("print", "portrait.jpg", "Chiamaka taking a mirror selfie", { at: [37.5, 9, 25], small: [22, 6, 56], rotate: -1.5, tag: "hey, I’m Amaka" }),
  photo("print", "gym.jpg", "My gym session on the treadmill, the screen showing 39 minutes 15 seconds and 192 calories", { at: [61.5, 45, 15.5], small: [3, 60, 33], rotate: -3, tag: "39 mins, 192 cals" }),
  sticky({ at: [81.5, 9, 12.5], small: [70, 35, 27], rotate: 6, tag: "take a look ↗" }),
  record({ at: [79, 55, 15.5], small: [60, 59, 36], rotate: 4, tag: "play it ↗" }),
  journal({ at: [9, 51, 11.5], small: [71, 78, 22], rotate: -7, tag: "come visit ↗" }),
  market({ at: [24, 54, 13], small: [35, 65, 25], rotate: 4, tag: "see ChopBetter ↗" }),
  chess({ at: [5.5, 10, 12.5], small: [3, 36, 25], rotate: -5 }),
  photo("pin", "pin.png", "My pixel avatar", { at: [34.5, 9, 7], small: [17, 28, 15], rotate: -8, tag: "pixel me" }),
];

export const homeNotes: Note[] = [
  { text: "that’s me", at: [51, 1], small: [43, 0.5], rotate: 4 },
  { text: "gym days ↑", at: [62, 92], rotate: -4 },
  { text: "on repeat ↑", at: [81, 87], rotate: -5 },
];

export const aboutPieces: Piece[] = [
  photo("print", "photo-road.jpg", road, { at: [5, 10, 20], small: [3, 2, 42], rotate: -6 }, "palm road"),
  photo("print", "photo-wheel.jpg", wheel, { at: [28, 4, 20], small: [53, 1, 42], rotate: 3 }, "round and round"),
  photo("print", "photo-sunset.jpg", sunset, { at: [51, 10, 20], small: [5, 44, 42], rotate: -3 }, "golden hour"),
  photo("print", "photo-cebu.jpg", cebu, { at: [74, 4, 20], small: [52, 41, 42], rotate: 5 }, "Cebu, Philippines"),
];

export const aboutNotes: Note[] = [{ text: "through my lens", at: [42, 90], small: [4, 90] }];
