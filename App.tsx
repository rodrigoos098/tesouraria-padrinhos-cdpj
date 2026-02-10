import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import PadrinhoList from './components/PadrinhoList';
import PadrinhoForm from './components/PadrinhoForm';
import PadrinhoDetails from './components/PadrinhoDetails';
import ReportManager from './components/ReportManager';
import PaymentScanner from './components/PaymentScanner';
import LoginScreen from './components/LoginScreen';
import { Padrinho } from './types';
import { savePadrinho, getPadrinhoById } from './services/storageService';
import { WifiOff, RefreshCw } from 'lucide-react';

const App: React.FC = () => {
  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
      return sessionStorage.getItem('app_auth') === 'true';
  });

  // Load initial state from session storage if available
  const [currentView, setCurrentView] = useState(() => sessionStorage.getItem('app_view') || 'dashboard');
  const [selectedPadrinho, setSelectedPadrinho] = useState<Padrinho | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  
  // DB Error State
  const [dbError, setDbError] = useState<string | null>(null);

  useEffect(() => {
    // Listen for database errors from storageService
    const handleDbError = (e: CustomEvent) => {
      setDbError(e.detail);
    };

    window.addEventListener('db-error', handleDbError as EventListener);

    return () => {
      window.removeEventListener('db-error', handleDbError as EventListener);
    };
  }, []);

  // Restore selected padrinho if needed
  useEffect(() => {
    const restoreState = async () => {
        if (dbError) return; // Don't try to fetch if DB is down
        if (!isAuthenticated) return; // Don't fetch if not logged in

        const savedId = sessionStorage.getItem('app_pid');
        if (savedId && currentView === 'details') {
            const p = await getPadrinhoById(savedId);
            if (p) setSelectedPadrinho(p);
            else setCurrentView('list'); // Fallback if deleted
        }
    };
    restoreState();
  }, [dbError, isAuthenticated]); 

  // Persist state changes
  useEffect(() => {
    sessionStorage.setItem('app_view', currentView);
    if (selectedPadrinho) {
        sessionStorage.setItem('app_pid', selectedPadrinho.id);
    } else {
        sessionStorage.removeItem('app_pid');
    }
  }, [currentView, selectedPadrinho]);

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    sessionStorage.setItem('app_auth', 'true');
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem('app_auth');
    setCurrentView('dashboard');
  };

  const handleNavigate = (view: string) => {
    setCurrentView(view);
    setSelectedPadrinho(null);
    setIsEditing(false);
  };

  const handleSavePadrinho = async (data: Omit<Padrinho, 'id' | 'createdAt'> & { id?: string }) => {
    try {
      const saved = await savePadrinho(data);
      setRefreshTrigger(prev => prev + 1);
      setIsEditing(false);
      
      if (saved.id && data.id) {
        // If editing, refresh details
        const updated = await getPadrinhoById(saved.id);
        if (updated) setSelectedPadrinho(updated);
        setCurrentView('details');
      }
    } catch (e) {
      // Error is handled globally by the event listener
    }
  };

  // --- Render Auth Screen if not logged in ---
  if (!isAuthenticated) {
    return (
      <>
       {dbError && (
        <div className="fixed top-0 left-0 right-0 z-50 p-2 text-center bg-red-600 text-white text-sm">
          Aviso: {dbError}
        </div>
       )}
       <LoginScreen onLoginSuccess={handleLoginSuccess} />
      </>
    );
  }

  // --- Render Main App ---
  
  const renderContent = () => {
    if (currentView === 'dashboard') {
      return <Dashboard onNavigate={handleNavigate} />;
    }

    if (currentView === 'payment-scanner') {
      return <PaymentScanner />;
    }

    if (currentView === 'reports') {
      return <ReportManager />;
    }

    if (currentView === 'list') {
      return (
        <PadrinhoList 
          onAdd={() => setCurrentView('create')} 
          onSelect={(p) => {
            setSelectedPadrinho(p);
            setCurrentView('details');
          }}
          refreshTrigger={refreshTrigger}
        />
      );
    }

    if (currentView === 'create') {
      return (
        <PadrinhoForm 
          onSave={handleSavePadrinho} 
          onCancel={() => setCurrentView('list')} 
        />
      );
    }

    if (currentView === 'details' && selectedPadrinho) {
      if (isEditing) {
        return (
          <PadrinhoForm 
            initialData={selectedPadrinho} 
            onSave={handleSavePadrinho} 
            onCancel={() => setIsEditing(false)} 
          />
        );
      }
      return (
        <PadrinhoDetails 
          padrinho={selectedPadrinho} 
          onEdit={() => setIsEditing(true)} 
          onBack={() => {
            setSelectedPadrinho(null);
            setCurrentView('list');
          }}
          onUpdate={async () => {
            setRefreshTrigger(prev => prev + 1);
            const updated = await getPadrinhoById(selectedPadrinho.id);
            if (updated) setSelectedPadrinho(updated);
          }}
        />
      );
    }

    return <Dashboard onNavigate={handleNavigate} />;
  };

  return (
    <>
      {dbError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-80 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 text-center border-t-8 border-red-600">
            <div className="bg-red-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
               <WifiOff className="text-red-600" size={40} />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Conexão Falhou</h2>
            <p className="text-gray-600 mb-6">{dbError}</p>
            <p className="text-sm text-gray-500 mb-6">Verifique sua internet ou tente novamente mais tarde.</p>
            <button 
              onClick={() => window.location.reload()}
              className="bg-red-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-red-700 transition-colors flex items-center justify-center gap-2 w-full"
            >
              <RefreshCw size={20} /> Tentar Reconectar
            </button>
          </div>
        </div>
      )}
      
      <Layout currentView={currentView} onNavigate={handleNavigate} onLogout={handleLogout}>
        {renderContent()}
      </Layout>
    </>
  );
};

export default App;