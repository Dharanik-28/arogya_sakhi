import React, { useState } from 'react';
import { Layout } from './components/Layout';
import { SplashScreen } from './components/SplashScreen';
import { AuthProvider } from './context/AuthContext';
import { AdminDashboard } from './pages/AdminDashboard';
import { AuthPage } from './pages/AuthPage';
import { BeneficiaryDashboard } from './pages/BeneficiaryDashboard';
import { ChatbotPage } from './pages/ChatbotPage';
import { ChildGrowthPage } from './pages/ChildGrowthPage';
import { EmergencyPage } from './pages/EmergencyPage';
import { FieldWorkerDashboard } from './pages/FieldWorkerDashboard';
import { HomePage } from './pages/HomePage';
import { PregnancyPage } from './pages/PregnancyPage';
import { SchemesPage } from './pages/SchemesPage';
import { WomenHealthPage } from './pages/WomenHealthPage';
import { WorkerAssistantPage } from './pages/WorkerAssistantPage';
import { PageId } from './types';

function AppShell() {
  const [currentPage, setCurrentPage] = useState<PageId>('home');

  const navigate = (page: PageId) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage onNavigate={navigate} />;
      case 'auth':
        return <AuthPage onNavigate={navigate} />;
      case 'dashboard':
        return <BeneficiaryDashboard onNavigate={navigate} />;
      case 'women-health':
        return <WomenHealthPage onNavigate={navigate} />;
      case 'pregnancy':
        return <PregnancyPage onNavigate={navigate} />;
      case 'child-growth':
        return <ChildGrowthPage onNavigate={navigate} />;
      case 'schemes':
        return <SchemesPage />;
      case 'chatbot':
        return <ChatbotPage onNavigate={navigate} />;
      case 'worker-assistant':
        return <WorkerAssistantPage onNavigate={navigate} />;
      case 'emergency':
        return <EmergencyPage onNavigate={navigate} />;
      case 'worker':
        return <FieldWorkerDashboard onNavigate={navigate} />;
      case 'admin':
        return <AdminDashboard onNavigate={navigate} />;
      default:
        return <HomePage onNavigate={navigate} />;
    }
  };

  return (
    <>
      <Layout currentPage={currentPage} onNavigate={navigate}>
        {renderPage()}
      </Layout>
      <SplashScreen />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
