import React, { useEffect, useState } from 'react';
import { getPadrinhos } from '../services/storageService';
import { Users, CheckCircle, AlertCircle, Calendar, Loader2, ArrowRight } from 'lucide-react';

interface DashboardProps {
    onNavigate?: (view: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalPadrinhos: 0,
    boletosPaid: 0,
    boletosPending: 0,
    currentMonthPaid: 0
  });

  useEffect(() => {
    const fetchData = async () => {
        try {
            const padrinhos = await getPadrinhos();
            const currentMonthIndex = new Date().getMonth();

            let totalPaid = 0;
            let totalPending = 0;
            let currentMonthPaidCount = 0;

            padrinhos.forEach(p => {
            p.boletos.forEach(b => {
                if (b.number) { // Only count if boleto exists/is assigned
                    if (b.isPaid) {
                        totalPaid++;
                        if (b.monthIndex === currentMonthIndex) currentMonthPaidCount++;
                    } else {
                        totalPending++;
                    }
                }
            });
            });

            setStats({
            totalPadrinhos: padrinhos.length,
            boletosPaid: totalPaid,
            boletosPending: totalPending,
            currentMonthPaid: currentMonthPaidCount
            });
        } catch (e) {
            console.error("Failed loading stats", e);
        } finally {
            setLoading(false);
        }
    };
    fetchData();
  }, []);

  const StatCard = ({ icon: Icon, title, value, color }: any) => (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex items-center space-x-4">
      <div className={`p-3 rounded-full ${color}`}>
        <Icon size={24} className="text-white" />
      </div>
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className="text-2xl font-bold text-gray-800">{loading ? '...' : value}</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Painel Geral</h2>
        {onNavigate && (
            <button 
                onClick={() => onNavigate('payment-scanner')}
                className="bg-blue-800 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-900 transition-colors flex items-center gap-2 shadow-sm"
            >
                Baixa de Boleto <ArrowRight size={16} />
            </button>
        )}
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          icon={Users} 
          title="Total de Padrinhos" 
          value={stats.totalPadrinhos} 
          color="bg-blue-600" 
        />
        <StatCard 
          icon={CheckCircle} 
          title="Boletos Pagos (Total)" 
          value={stats.boletosPaid} 
          color="bg-green-500" 
        />
        <StatCard 
          icon={AlertCircle} 
          title="Boletos Pendentes" 
          value={stats.boletosPending} 
          color="bg-yellow-500" 
        />
        <StatCard 
          icon={Calendar} 
          title="Pagos Mês Atual" 
          value={stats.currentMonthPaid} 
          color="bg-purple-500" 
        />
      </div>

      <div className="bg-blue-50 border border-blue-100 p-6 rounded-lg shadow-sm">
        <h3 className="text-lg font-semibold text-blue-900 mb-2">Bem-vindo a Gestão de Padrinhos</h3>
        <p className="text-blue-800">
          Utilize o menu lateral para cadastrar novos padrinhos, gerenciar os pagamentos mensais e enviar os relatórios de gratidão.
        </p>
      </div>
    </div>
  );
};

export default Dashboard;