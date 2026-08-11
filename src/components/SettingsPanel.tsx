import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Settings, Info, Mail, FileText, ChevronRight } from 'lucide-react';

type SectionKey = 'settings' | 'about' | 'contact' | 'disclaimer' | null;

const NAV_ITEMS: { key: SectionKey; to: string; icon: React.ReactNode; label: string }[] = [
  { key: 'settings', to: '/settings', icon: <Settings className="w-4 h-4" />, label: 'Settings' },
  { key: 'about', to: '/about', icon: <Info className="w-4 h-4" />, label: 'About Us' },
  { key: 'contact', to: '/contact', icon: <Mail className="w-4 h-4" />, label: 'Contact' },
  { key: 'disclaimer', to: '/disclaimer', icon: <FileText className="w-4 h-4" />, label: 'Disclaimer' },
];

export function HamburgerMenu() {
  const [open, setOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open && !mobileNavOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        setMobileNavOpen(false);
      }
    }
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setMobileNavOpen(false);
      }
    }
    document.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleClick);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleClick);
    };
  }, [open, mobileNavOpen]);

  const handleNavigate = useCallback(
    (to: string) => {
      setOpen(false);
      setMobileNavOpen(false);
      navigate(to);
    },
    [navigate]
  );

  return (
    <div className="relative" ref={containerRef}>
      {/* Single hamburger button — works at all screen sizes */}
      <button
        onClick={() => {
          setOpen((o) => !o);
          setMobileNavOpen(false);
        }}
        className="p-2 rounded-full text-ink-muted hover:text-ink hover:bg-bull/10 transition-colors"
        aria-label="Open menu"
        aria-expanded={open}
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Dropdown navigation panel */}
      {open && (
        <div
          className="menu-panel absolute right-0 mt-2 w-[min(92vw,340px)] rounded-2xl border shadow-xl overflow-hidden z-50"
          style={{
            background: 'rgb(var(--card))',
            borderColor: 'rgb(var(--border))',
            color: 'rgb(var(--text))',
          }}
          role="menu"
        >
          {NAV_ITEMS.map((item, idx) => (
            <div key={item.key}>
              {idx > 0 && <div className="h-px" style={{ background: 'rgb(var(--border))' }} />}
              <button
                onClick={() => handleNavigate(item.to)}
                className="flex items-center gap-3 w-full px-4 py-3 text-sm transition-colors hover:bg-[var(--card-hover)]"
                style={{ color: 'rgb(var(--text))' }}
                role="menuitem"
              >
                <span style={{ color: 'rgb(var(--text-muted, var(--text)))' }}>{item.icon}</span>
                <span>{item.label}</span>
                <ChevronRight
                  className="w-4 h-4 ml-auto"
                  style={{ color: 'rgb(var(--text-muted, var(--text)))' }}
                />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
