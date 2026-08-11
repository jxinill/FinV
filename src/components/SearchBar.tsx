import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { searchCompanies, type SearchResult } from '@/lib/api';

export function SearchBar({
  placeholder = 'Search ticker or company…',
  autoFocus = false,
  size = 'md',
}: {
  placeholder?: string;
  autoFocus?: boolean;
  size?: 'md' | 'lg';
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length < 1) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const r = await searchCompanies(query, 8);
        setResults(r);
        setActiveIdx(-1);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const go = (r: SearchResult) => {
    navigate(`/stock/${r.ticker}`);
    setQuery('');
    setResults([]);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIdx >= 0 && results[activeIdx]) go(results[activeIdx]);
      else if (results[0]) go(results[0]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const inputClasses =
    size === 'lg'
      ? 'w-full pl-11 pr-10 py-3.5 text-base font-data'
      : 'w-full pl-10 pr-9 py-2.5 text-sm font-data';

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <Search
          className={`absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted ${
            size === 'lg' ? 'w-5 h-5' : 'w-4 h-4'
          }`}
          aria-hidden
        />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          autoFocus={autoFocus}
          placeholder={placeholder}
          aria-label="Search companies by ticker or name"
          aria-expanded={open}
          aria-autocomplete="list"
          role="combobox"
          className={`${inputClasses} rounded-card surface text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-neutral/50`}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {open && (query.trim().length > 0) && (
        <div
          className="absolute z-50 mt-1 w-full surface rounded-card shadow-card overflow-hidden max-h-80 overflow-y-auto"
          role="listbox"
        >
          {loading && (
            <div className="px-4 py-3 text-sm text-ink-muted font-data">Searching…</div>
          )}
          {!loading && results.length === 0 && query.trim().length > 0 && (
            <div className="px-4 py-3 text-sm text-ink-muted">
              No matches for "{query}".
            </div>
          )}
          {!loading &&
            results.map((r, i) => (
              <button
                key={r.cik}
                type="button"
                role="option"
                aria-selected={i === activeIdx}
                onMouseEnter={() => setActiveIdx(i)}
                onClick={() => go(r)}
                className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 ${
                  i === activeIdx ? 'bg-bull/10' : ''
                } hover:bg-bull/10 transition-colors`}
              >
                <div className="min-w-0">
                  <div className="font-data font-semibold text-sm text-ink">
                    {r.ticker}
                  </div>
                  <div className="text-xs text-ink-muted truncate">{r.title}</div>
                </div>
                <span className="text-[10px] uppercase tracking-wide text-ink-muted font-data shrink-0">
                  {r.exchange}
                </span>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
