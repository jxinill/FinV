import { NavLink, Link, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Mail, Linkedin, Github, Menu, Search as SearchIcon, X } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { SearchBar } from '@/components/SearchBar';
import { BullBearWatermark } from '@/components/BullBearWatermark';
import { GrainOverlay, TickRing } from '@/components/BrandMotifs';
import { HamburgerMenu } from '@/components/SettingsPanel';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/learn', label: 'Learn' },
  { to: '/quant', label: 'Quant' },
  { to: '/macro', label: 'Macro' },
  { to: '/legal', label: 'Legal & Risk' },
];

const MOBILE_NAV = [
  ...NAV,
  { to: '/settings', label: 'Settings', end: false },
  { to: '/about', label: 'About Us', end: false },
  { to: '/contact', label: 'Contact', end: false },
  { to: '/disclaimer', label: 'Disclaimer', end: false },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
  }, [location.pathname]);

  const isStockPage = location.pathname.startsWith('/stock/');

  return (
    <div className="min-h-screen flex flex-col theme-transition relative" style={{ background: 'rgb(var(--bg))' }}>
      {/* Bull & bear watermark — editorial pages only */}
      {!isStockPage && <BullBearWatermark />}
      {/* Animated grain texture — site-wide, subtle on all pages */}
      <GrainOverlay />

      {/* Flat sticky top bar */}
      <header
        className="sticky top-0 z-40 border-b border-line"
        style={{ background: 'rgb(var(--bg))' }}
      >
        <div className="w-full px-4 sm:px-6">
          <div className="flex items-center h-16 gap-3 sm:gap-6">
            {/* LEFT: hamburger + logo */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={() => setMobileMenuOpen((o) => !o)}
                className="p-2 rounded-md text-ink-muted hover:text-ink hover:bg-bull/10 transition-colors lg:hidden"
                aria-label="Open menu"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
              <Link to="/" className="font-sans font-bold text-lg text-ink tracking-tight hover:text-bull transition-colors">
                Fin<span className="text-bull">Verse</span>
              </Link>
            </div>

            {/* CENTER: search bar — wide on desktop, icon on mobile */}
            <div className="flex-1 flex items-center justify-center min-w-0">
              <div className="w-full max-w-xl hidden sm:block">
                <SearchBar />
              </div>
              <button
                onClick={() => setMobileSearchOpen((o) => !o)}
                className="sm:hidden p-2 rounded-md text-ink-muted hover:text-ink hover:bg-bull/10 transition-colors"
                aria-label="Search"
                aria-expanded={mobileSearchOpen}
              >
                <SearchIcon className="w-5 h-5" />
              </button>
            </div>

            {/* RIGHT: nav links on desktop, hamburger on desktop right */}
            <nav className="hidden lg:flex items-center gap-1 shrink-0" aria-label="Primary">
              {NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-md text-sm font-data transition-colors ${
                      isActive
                        ? 'text-ink bg-bull/10'
                        : 'text-ink-muted hover:text-ink hover:bg-bull/5'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            {/* Desktop hamburger for Settings/About/Contact/Disclaimer */}
            <div className="hidden lg:block shrink-0">
              <HamburgerMenu />
            </div>
          </div>

          {/* Mobile search bar — expands on tap */}
          {mobileSearchOpen && (
            <div className="sm:hidden pb-3">
              <SearchBar />
            </div>
          )}

          {/* Mobile menu — full nav list */}
          {mobileMenuOpen && (
            <nav className="lg:hidden border-t border-line py-3" aria-label="Mobile">
              {MOBILE_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `block px-4 py-2.5 text-sm font-data transition-colors ${
                      isActive
                        ? 'text-ink bg-bull/10'
                        : 'text-ink-muted hover:text-ink hover:bg-bull/5'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          )}
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 relative z-10">
        {children}
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}

function Footer() {
  return (
    <footer
      className="border-t border-line mt-12 relative"
      style={{ background: 'rgb(var(--surface))' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {/* Column 1 — Brand */}
          <div className="col-span-2 md:col-span-1">
            <Logo size={28} />
            <p className="text-sm text-ink-muted mt-3 max-w-xs leading-relaxed">
              Multi-factor US equity research, built for learners.
            </p>
            <div className="flex items-center gap-3 mt-4">
              <a
                href="https://www.linkedin.com/in/jainilmajmundar"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink-muted hover:text-bull transition-colors"
                aria-label="LinkedIn"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href="https://github.com/jxinill/FinVerse"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink-muted hover:text-bull transition-colors"
                aria-label="GitHub"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href="mailto:contact.jainilm@gmail.com"
                className="text-ink-muted hover:text-bull transition-colors"
                aria-label="Email"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Column 2 — Product */}
          <div>
            <h3 className="font-data text-xs uppercase tracking-wider text-ink-muted mb-3">
              Product
            </h3>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-sm font-data text-ink hover:text-bull transition-colors">Home</Link>
              </li>
              <li>
                <Link to="/quant" className="text-sm font-data text-ink hover:text-bull transition-colors">Quant</Link>
              </li>
              <li>
                <Link to="/macro" className="text-sm font-data text-ink hover:text-bull transition-colors">Macro</Link>
              </li>
              <li>
                <Link to="/legal" className="text-sm font-data text-ink hover:text-bull transition-colors">Legal & Risk</Link>
              </li>
            </ul>
          </div>

          {/* Column 3 — Resources */}
          <div>
            <h3 className="font-data text-xs uppercase tracking-wider text-ink-muted mb-3">
              Resources
            </h3>
            <ul className="space-y-2">
              <li>
                <Link to="/learn" className="text-sm font-data text-ink hover:text-bull transition-colors">Learn</Link>
              </li>
              <li>
                <Link to="/about" className="text-sm font-data text-ink hover:text-bull transition-colors">About Us</Link>
              </li>
              <li>
                <Link to="/contact" className="text-sm font-data text-ink hover:text-bull transition-colors">Contact</Link>
              </li>
            </ul>
          </div>

          {/* Column 4 — Data & Legal */}
          <div className="col-span-2 md:col-span-1">
            <h3 className="font-data text-xs uppercase tracking-wider text-ink-muted mb-3">
              Data & Legal
            </h3>
            <ul className="space-y-2">
              <li>
                <Link to="/settings" className="text-sm font-data text-ink hover:text-bull transition-colors">Settings</Link>
              </li>
              <li>
                <Link to="/disclaimer" className="text-sm font-data text-ink hover:text-bull transition-colors">Disclaimer</Link>
              </li>
            </ul>
            <p className="text-xs text-ink-muted mt-3 leading-relaxed">
              Market and company data provided by SEC EDGAR, FRED, Finnhub, and TradingView.
            </p>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-8 pt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs font-data text-ink-muted">
            © 2026 FinVerse. Educational project — not financial advice.
          </p>
          <p className="text-xs font-data text-ink-muted">
            Built by Jainil Majmundar
          </p>
        </div>
      </div>
      {/* Subtle tick-ring motif in footer corner */}
      <div className="absolute top-4 right-4 pointer-events-none hidden sm:block">
        <TickRing size={56} speed={120} opacity={0.15} />
      </div>
    </footer>
  );
}
