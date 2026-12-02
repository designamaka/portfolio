"use client";
import { useEffect, useRef, useState } from "react";

/** The email, big and underlined like a link. Clicking it copies the address and a small toast says so. */
export function CopyEmail({ email }: { email: string }) {
  const [message, setMessage] = useState("");
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const tell = (text: string, ok: boolean) => {
    setMessage(text);
    setFailed(!ok);
    setVisible(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setVisible(false), 2200);
  };
  // the clipboard API first; an old-style copy as a backup where it is blocked
  const fallback = () => {
    const box = document.createElement("textarea");
    box.value = email;
    box.setAttribute("readonly", "");
    box.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(box);
    box.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch {}
    box.remove();
    tell(ok ? "Email copied" : "Could not copy", ok);
  };
  const copy = () => {
    if (!navigator.clipboard) return fallback();
    navigator.clipboard.writeText(email).then(() => tell("Email copied", true), fallback);
  };

  return (
    <>
      {/* the box measures its own width, and the text is sized to fill exactly one line of it at any screen size */}
      <div className="[container-type:inline-size]">
        <button type="button" onClick={copy} aria-label={`Copy email address ${email}`}
          className="block cursor-pointer text-left text-[min(6cqw,56px)] leading-tight font-medium tracking-tight whitespace-nowrap text-fg underline decoration-[0.06em] underline-offset-[0.14em] transition-colors hover:text-muted focus-visible:text-muted">
          {email}
        </button>
      </div>
      {/* the toast drops in from the top and stays in the page so screen readers hear it too */}
      <div role="status" aria-live="polite"
        className={`pointer-events-none fixed top-[72px] left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-fg px-4 py-2.5 text-sm font-medium whitespace-nowrap text-bg shadow-lg transition-all duration-200 ${visible ? "translate-y-0 opacity-100" : "-translate-y-3 opacity-0"}`}>
        {message && (
          <>
            {!failed && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>}
            {message}
          </>
        )}
      </div>
    </>
  );
}
