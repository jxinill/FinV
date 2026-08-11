import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useState, useCallback } from 'react';
import { ThemeProvider } from '@/context/ThemeContext';
import { CurrencyProvider } from '@/context/CurrencyContext';
import { Layout } from '@/components/Layout';
import { EntranceScreen, hasEntered } from '@/components/EntranceScreen';
import { HomePage } from '@/pages/HomePage';
import { StockPage } from '@/pages/StockPage';
import { LearnPage } from '@/pages/LearnPage';
import { QuantPage } from '@/pages/QuantPage';
import { MacroPage } from '@/pages/MacroPage';
import { LegalPage } from '@/pages/LegalPage';
import { DisclaimerPage } from '@/pages/DisclaimerPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { AboutPage } from '@/pages/AboutPage';
import { ContactPage } from '@/pages/ContactPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

export default function App() {
  const [showEntrance, setShowEntrance] = useState(() => !hasEntered());

  const handleEnter = useCallback(() => setShowEntrance(false), []);

  return (
    <ThemeProvider>
      <CurrencyProvider>
        {showEntrance && <EntranceScreen onEnter={handleEnter} />}
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/stock/:ticker" element={<StockPage />} />
              <Route path="/learn" element={<LearnPage />} />
              <Route path="/quant" element={<QuantPage />} />
              <Route path="/macro" element={<MacroPage />} />
              <Route path="/legal" element={<LegalPage />} />
              <Route path="/disclaimer" element={<DisclaimerPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </CurrencyProvider>
    </ThemeProvider>
  );
}
