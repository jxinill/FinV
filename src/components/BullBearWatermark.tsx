import { useTheme } from '@/context/ThemeContext';

/**
 * Fixed background watermark using the original uploaded silhouette PNGs:
 *   /public/52663.png — charging bull
 *   /public/52664.png — rearing bear
 *
 * Styled to match the entrance screen's bull/bear treatment:
 * both silhouettes gently breathe (opacity pulse), aligned with the
 * entrance screen's visual language. Hidden on Stock terminal page
 * and on very narrow screens.
 */
export function BullBearWatermark() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    >
      {/* Bull — left half */}
      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1/2 hidden sm:flex justify-end pr-4 lg:pr-12">
        <img
          src="/52663.png"
          alt=""
          className="w-[45vw] max-w-[520px] object-contain"
          style={{
            opacity: 0.09,
            filter: isDark ? 'invert(1)' : 'none',
            animation: 'finverse-bull-breathe 6s ease-in-out infinite',
          }}
        />
      </div>

      {/* Bear — right half */}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1/2 hidden sm:flex justify-start pl-4 lg:pl-12">
        <img
          src="/52664.png"
          alt=""
          className="w-[45vw] max-w-[520px] object-contain"
          style={{
            opacity: 0.09,
            filter: isDark ? 'invert(1)' : 'none',
            animation: 'finverse-bear-breathe 6s ease-in-out infinite',
          }}
        />
      </div>
    </div>
  );
}
