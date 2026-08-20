import { useState, useRef, useEffect } from "react";

interface Props {
  user: { email: string; name?: string | null } | null;
  onLogout: () => void;
}

export default function ProfileMenu({ user, onLogout }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const displayName = user?.name || user?.email || "Account";
  const initial = displayName.charAt(0).toUpperCase() || "?";

  return (
    <div className="relative flex-shrink-0" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-label-md font-bold hover:brightness-110 transition-all"
        aria-label="Account menu"
      >
        {initial}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-outline-variant min-w-0">
            <p className="font-label-md text-label-md text-on-surface-variant">Signed in as</p>
            <p className="font-body-md text-body-md text-on-surface truncate">{displayName}</p>
          </div>
          <button
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            className="w-full text-left px-4 py-3 flex items-center gap-2 text-error hover:bg-error-container/20 transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">logout</span>
            <span className="font-label-md text-label-md">Log out</span>
          </button>
        </div>
      )}
    </div>
  );
}