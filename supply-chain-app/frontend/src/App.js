import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import SignIn      from './pages/SignIn';
import Layout      from './components/Layout';
import Dashboard   from './pages/Dashboard';
import Shipments   from './pages/Shipments';
import Routes_     from './pages/Routes';
import Disruptions from './pages/Disruptions';
import Analytics   from './pages/Analytics';
import AIChat      from './pages/AIChat';
import WorldMap    from './pages/WorldMap';
import Community   from './pages/Community';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/signin" element={<SignIn />} />
          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard"   element={<Dashboard />} />
            <Route path="shipments"   element={<Shipments />} />
            <Route path="routes"      element={<Routes_ />} />
            <Route path="disruptions" element={<Disruptions />} />
            <Route path="analytics"   element={<Analytics />} />
            <Route path="ai"          element={<AIChat />} />
            <Route path="worldmap"    element={<WorldMap />} />
            <Route path="community"   element={<Community />} />
          </Route>
          <Route path="*" element={<Navigate to="/signin" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
