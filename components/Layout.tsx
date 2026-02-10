import React, { ReactNode, useEffect, useState } from 'react';
import { Users, FileText, Home, Menu, X, CreditCard, LogOut } from 'lucide-react';
import { getAppSettings } from '../services/storageService';

interface LayoutProps {
  children: ReactNode;
  currentView: string;
  onNavigate: (view: string) => void;
  onLogout: () => void;
}

const Layout: React.FC<LayoutProps> = ({ children, currentView, onNavigate, onLogout }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  
  // Caminho direto para o arquivo local
  const LOGO_PATH = "public/logo-cdpj.png";
  
  const [clubName, setClubName] = useState("Pioneiros do Jardim");

  useEffect(() => {
    // Buscamos apenas o nome do clube, mas o logo será fixo do arquivo local
    const fetchSettings = async () => {
        const settings = await getAppSettings();
        if (settings.clubName) setClubName(settings.clubName);
    };
    fetchSettings();
  }, []);

  const NavItem = ({ view, icon: Icon, label }: { view: string; icon: any; label: string }) => (
    <button
      onClick={() => {
        onNavigate(view);
        setIsMobileMenuOpen(false);
      }}
      className={`flex items-center space-x-3 w-full px-4 py-3 rounded-lg transition-colors duration-200 ${
        currentView === view
          ? 'bg-blue-800 text-white shadow-md'
          : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      <Icon size={20} />
      <span className="font-medium">{label}</span>
    </button>
  );

  const LogoImage = ({ className }: { className: string }) => (
    <img 
      src={LOGO_PATH} 
      alt="Logo Clube" 
      className={className}
      onError={(e) => {
         const img = e.currentTarget;
         if (img.src.includes('public/') && !img.getAttribute('data-retried')) {
             img.setAttribute('data-retried', 'true');
             img.src = "logo-cdpj.png"; // Tenta na raiz
         } else {
             img.style.display = 'none';
             if (img.parentElement && !img.parentElement.querySelector('.fallback-text')) {
                const txt = document.createElement('div');
                txt.className = "fallback-text text-blue-800 font-bold flex items-center justify-center h-full w-full border-2 border-dashed border-blue-200 rounded-lg p-2 text-center text-sm";
                txt.innerText = "Logo (public/logo-cdpj.png)";
                img.parentElement.appendChild(txt);
             }
         }
      }}
    />
  );

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`fixed md:relative z-30 w-72 h-full bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out flex flex-col ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="p-6 border-b border-gray-100 flex flex-col items-center text-center">
          <div className="mb-4 flex justify-center w-full h-32 relative">
            <LogoImage className="h-full w-auto object-contain hover:scale-105 transition-transform duration-300" />
          </div>
          <h1 className="text-xl font-bold text-blue-900 leading-tight">
            Gestão de Padrinhos
          </h1>
          <p className="text-xs text-gray-500 mt-2 font-medium">Clube de Desbravadores<br/>{clubName}</p>
        </div>

        <nav className="p-4 space-y-2 flex-1 overflow-y-auto">
          <NavItem view="dashboard" icon={Home} label="Início" />
          <NavItem view="list" icon={Users} label="Padrinhos" />
          <NavItem view="payment-scanner" icon={CreditCard} label="Baixa de Boleto" />
          <NavItem view="reports" icon={FileText} label="Relatórios" />
        </nav>

        <div className="p-4 border-t border-gray-100">
             <button
              onClick={onLogout}
              className="flex items-center space-x-3 w-full px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 transition-colors duration-200"
            >
              <LogOut size={20} />
              <span className="font-medium">Sair do Sistema</span>
            </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Mobile Header */}
        <header className="md:hidden bg-white border-b border-gray-200 p-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 relative">
               <LogoImage className="h-full w-full object-contain" />
            </div>
            <span className="font-bold text-lg text-blue-900">Gestão</span>
          </div>
          <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-gray-600">
            {isMobileMenuOpen ? <X /> : <Menu />}
          </button>
        </header>

        {/* Scrollable Content Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;