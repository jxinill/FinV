import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center text-center">
      <div className="font-sans font-bold text-6xl text-ink-muted">404</div>
      <p className="text-ink mt-4 text-lg">This page wandered off the chart.</p>
      <p className="text-ink-muted mt-2 text-sm">The page you're looking for doesn't exist.</p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-card surface text-ink hover:text-bull transition-colors"
      >
        <Home className="w-4 h-4" aria-hidden />
        Back to home
      </Link>
    </div>
  );
}
