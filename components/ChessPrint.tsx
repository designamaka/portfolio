"use client";
import { useState } from "react";

// the top right corner of a board: files e to h, ranks 8 to 5
const still: { piece: string; white: boolean; col: number; row: number }[] = [
  { piece: "♜", white: false, col: 2, row: 0 },
  { piece: "♚", white: false, col: 3, row: 0 },
  { piece: "♟", white: false, col: 2, row: 1 },
  { piece: "♟", white: false, col: 3, row: 1 },
];

const spot = (col: number, row: number) => ({ left: `${col * 25}%`, top: `${row * 25}%` });
const glyph = "absolute grid size-1/4 place-items-center text-[clamp(14px,3.3cqw,40px)] leading-none";

/** A smothered mate in one. Tap the board and the knight finishes it. */
export function ChessPrint({ wasDragged }: { wasDragged: () => boolean }) {
  const [mate, setMate] = useState(false);
  return (
    <button type="button" aria-pressed={mate} onClick={() => !wasDragged() && setMate((m) => !m)}
      aria-label={mate ? "Checkmate. Reset the chess puzzle" : "Chess puzzle: play the knight to checkmate"}
      className="block w-full cursor-pointer bg-white p-[5%] pb-[2%] shadow-[0_18px_40px_rgba(0,0,0,0.42)]">
      <span className="relative block aspect-square bg-[#eeeed2]" aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => (
          <span key={i} className={`absolute size-1/4 ${(Math.floor(i / 4) + i) % 2 ? "bg-[#769656]" : ""}`} style={spot(i % 4, Math.floor(i / 4))} />
        ))}
        {mate && <span className="absolute size-1/4 bg-[#f6d24a]/80" style={spot(3, 0)} />}
        {still.map((p) => (
          <span key={`${p.col}${p.row}`} className={`${glyph} text-[#111]`} style={spot(p.col, p.row)}>{p.piece}{"︎"}</span>
        ))}
        <span className={`${glyph} text-white transition-all duration-500 [text-shadow:0_0_2px_#000,0_1px_3px_#000] ${mate ? "" : "group-hover:animate-[hop_0.9s_ease-in-out_infinite]"}`} style={mate ? spot(1, 1) : spot(2, 3)}>♞{"︎"}</span>
      </span>
      <span className="hand block pt-1 !text-[clamp(13px,2.1cqw,28px)] !text-[#111]">{mate ? "checkmate!" : "your move"}</span>
    </button>
  );
}
