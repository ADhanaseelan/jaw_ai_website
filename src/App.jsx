import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { ToastViewport } from './components/ui';
import { useApp } from './lib/store';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Plants from './pages/Plants';
import PlantDetail from './pages/PlantDetail';
import MachineDetail from './pages/MachineDetail';
import Reports from './pages/Reports';
import Alerts from './pages/Alerts';
import Registry from './pages/Registry';
import Users from './pages/Users';
import Settings from './pages/Settings';

function AdminOnly({ children }) {
  const { isAdmin } = useApp();
  return isAdmin ? children : <Navigate to="/" replace />;
}

export default function App() {
  const { restoring } = useApp();
  if(restoring)return <div className="flex min-h-screen items-center justify-center bg-bg text-sm text-mute" role="status">Verifying your website session…</div>;
  return (
    <>
    <ToastViewport />
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="plants" element={<Plants />} />
        <Route path="plants/:pid" element={<PlantDetail />} />
        <Route path="plants/:pid/machines/:mid" element={<MachineDetail />} />
        <Route path="reports" element={<Reports />} />
        <Route path="alerts" element={<Alerts />} />
        <Route path="registry" element={<AdminOnly><Registry /></AdminOnly>} />
        <Route path="users" element={<AdminOnly><Users /></AdminOnly>} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
    </>
  );
}
