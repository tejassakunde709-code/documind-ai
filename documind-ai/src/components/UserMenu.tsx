import { useState, useRef, useEffect } from "react";

interface Props {
  email: string;
  onLogout: () => void;
}

export default function UserMenu({ email, onLogout }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const initial = email ? email[0].toUpperCase() : "?";

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-label-md font-semibold hover:brightness-110 transition-all flex-shrink-0"
        aria-label="Account menu"
        aria-expanded={open}
      >
        {initial}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-lg py-1 z-50 animate-in fade-in slide-in-from-top-1 duration-150"
        >
          <div className="px-4 py-3 border-b border-outline-variant/50">
            <p className="text-[10px] uppercase tracking-wide text-on-surface-variant/70 mb-0.5">
              Signed in as
            </p>
            <p className="text-body-md font-medium text-on-surface truncate">{email}</p>
          </div>
          <button
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            role="menuitem"
            className="w-full flex items-center gap-2 px-4 py-2.5 text-body-md text-error hover:bg-error-container/30 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            Log out
          </button>
        </div>
      )}
    </div>
  );
}