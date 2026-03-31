import { HashRouter, Routes, Route } from 'react-router-dom';
import { ActionsProvider } from '@/context/ActionsContext';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import TesterfassungPage from '@/pages/TesterfassungPage';
import BatchTestfaellePage from '@/pages/intents/BatchTestfaellePage';
import TestergebnissePage from '@/pages/intents/TestergebnissePage';

export default function App() {
  return (
    <HashRouter>
      <ActionsProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<DashboardOverview />} />
            <Route path="testerfassung" element={<TesterfassungPage />} />
            <Route path="admin" element={<AdminPage />} />
            <Route path="intents/batch-testfaelle" element={<BatchTestfaellePage />} />
            <Route path="intents/testergebnisse" element={<TestergebnissePage />} />
          </Route>
        </Routes>
      </ActionsProvider>
    </HashRouter>
  );
}
