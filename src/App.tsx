import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { HomeAuditPage } from './pages/HomeAuditPage';
import { GeneratorPage } from './pages/GeneratorPage';
import { HeaderAnalyzerPage } from './pages/HeaderAnalyzerPage';
import { DnsCheckerPage } from './pages/DnsCheckerPage';
import { GuidesIndexPage } from './pages/GuidesIndexPage';
import { GuideDetailPage } from './pages/GuideDetailPage';
import { FixKitPage } from './pages/FixKitPage';
import { SponsorPage } from './pages/SponsorPage';

export function AppRoutes() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomeAuditPage />} />
        <Route path="/audit/:domain" element={<HomeAuditPage />} />
        <Route path="/generator" element={<GeneratorPage />} />
        <Route path="/headers" element={<HeaderAnalyzerPage />} />
        <Route path="/dns" element={<DnsCheckerPage />} />
        <Route path="/guides" element={<GuidesIndexPage />} />
        <Route path="/guides/:slug" element={<GuideDetailPage />} />
        <Route path="/kit" element={<FixKitPage />} />
        <Route path="/sponsor" element={<SponsorPage />} />
        <Route path="*" element={<HomeAuditPage />} />
      </Routes>
    </Layout>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
