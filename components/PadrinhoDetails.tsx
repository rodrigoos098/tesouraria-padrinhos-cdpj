import React, { useState } from 'react';
import { Padrinho } from '../types';
import { toggleBoletoPayment, deletePadrinho } from '../services/storageService';
import { Edit, CheckCircle, Circle, MapPin, Phone, Mail, Calendar, ArrowLeft, Loader2, Trash2, Copy, Check } from 'lucide-react';

interface PadrinhoDetailsProps {
  padrinho: Padrinho;
  onEdit: (padrinho: Padrinho) => void;
  onBack: () => void;
  onUpdate: () => void; // Trigger refresh
}

const MONTHS = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
  "Jul", "Ago", "Set", "Out", "Nov", "Dez"
];

const PadrinhoDetails: React.FC<PadrinhoDetailsProps> = ({ padrinho, onEdit, onBack, onUpdate }) => {
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const handlePaymentToggle = async (monthIndex: number) => {
    setLoadingId(monthIndex);
    try {
        await toggleBoletoPayment(padrinho.id, monthIndex);
        onUpdate();
    } catch (error) {
        console.error("Failed to toggle payment", error);
    } finally {
        setLoadingId(null);
    }
  };

  const handleDelete = async () => {
    const confirm = window.confirm("ATENÇÃO: Você está prestes a EXCLUIR este padrinho e todo seu histórico de pagamentos. Esta ação NÃO pode ser desfeita. Deseja continuar?");
    if (confirm) {
        setIsDeleting(true);
        try {
            await deletePadrinho(padrinho.id);
            onBack(); // Go back to list
        } catch (error) {
            alert("Erro ao excluir padrinho.");
            setIsDeleting(false);
        }
    }
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text).then(() => {
        setCopiedId(index);
        setTimeout(() => setCopiedId(null), 2000);
    }).catch(err => {
        console.error('Failed to copy: ', err);
    });
  };

  const getPercentagePaid = () => {
    const total = padrinho.boletos.filter(b => b.number).length;
    if (total === 0) return 0;
    const paid = padrinho.boletos.filter(b => b.isPaid).length;
    return Math.round((paid / total) * 100);
  };

  if (isDeleting) {
      return (
          <div className="flex flex-col items-center justify-center h-64">
              <Loader2 className="animate-spin text-red-600 mb-2" size={40} />
              <p className="text-gray-600">Excluindo cadastro...</p>
          </div>
      )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
         <button onClick={onBack} className="text-gray-500 hover:text-gray-700 flex items-center gap-1">
          <ArrowLeft size={18} /> Voltar
        </button>
        
        <div className="flex gap-2">
            <button 
            onClick={handleDelete}
            className="bg-red-50 text-red-700 px-4 py-2 rounded-lg hover:bg-red-100 font-medium flex items-center gap-2 border border-red-200"
            >
            <Trash2 size={18} /> Excluir
            </button>
            <button 
            onClick={() => onEdit(padrinho)}
            className="bg-blue-100 text-blue-800 px-4 py-2 rounded-lg hover:bg-blue-200 font-medium flex items-center gap-2"
            >
            <Edit size={18} /> Editar Cadastro
            </button>
        </div>
      </div>

      {/* Header Info */}
      <div className="bg-white p-6 rounded-lg shadow-sm border-l-4 border-blue-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-800">{padrinho.name}</h2>
          <div className="flex flex-wrap gap-4 mt-2 text-gray-600">
            <span className="flex items-center gap-1"><Phone size={16} /> {padrinho.phone}</span>
            <span className="flex items-center gap-1"><Mail size={16} /> {padrinho.email || 'Sem e-mail'}</span>
            <span className="flex items-center gap-1"><Calendar size={16} /> Nasc: {padrinho.birthDate || '--/--/----'}</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-sm text-gray-500">Progresso de Contribuição</div>
          <div className="text-3xl font-bold text-blue-800">{getPercentagePaid()}%</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Address Card */}
        <div className="bg-white p-6 rounded-lg shadow-sm col-span-1">
          <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <MapPin size={20} className="text-blue-600" /> Endereço
          </h3>
          <div className="text-gray-600 space-y-2 text-sm">
            <p className="font-medium">{padrinho.address.street}, {padrinho.address.number}</p>
            <p>{padrinho.address.neighborhood}</p>
            <p>{padrinho.address.cityState}</p>
            <p>CEP: {padrinho.address.zipCode}</p>
            {padrinho.address.reference && (
              <p className="mt-2 text-xs bg-gray-100 p-2 rounded">Ref: {padrinho.address.reference}</p>
            )}
          </div>
        </div>

        {/* Payments Grid */}
        <div className="bg-white p-6 rounded-lg shadow-sm col-span-1 md:col-span-2">
          <h3 className="text-lg font-semibold text-gray-700 mb-4">Carnê (Boletos)</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {MONTHS.map((month, idx) => {
              const boleto = padrinho.boletos.find(b => b.monthIndex === idx) || { number: '', isPaid: false };
              const hasNumber = !!boleto.number;

              return (
                <div 
                  key={idx} 
                  className={`border rounded-lg p-3 flex flex-col items-center justify-between transition-all ${
                    boleto.isPaid 
                      ? 'bg-green-50 border-green-200' 
                      : hasNumber 
                        ? 'bg-white border-gray-200 hover:shadow-md'
                        : 'bg-gray-50 border-gray-100 opacity-60'
                  }`}
                >
                  <div className="flex justify-between w-full items-center mb-2">
                    <span className="font-bold text-gray-500 uppercase text-xs">{month}</span>
                    {hasNumber && (
                        <button 
                            onClick={() => copyToClipboard(boleto.number, idx)}
                            className="text-gray-400 hover:text-blue-600 transition-colors"
                            title="Copiar código"
                        >
                            {copiedId === idx ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
                        </button>
                    )}
                  </div>
                  
                  {hasNumber ? (
                    <>
                      <span className="text-sm font-mono text-gray-800 mb-2 truncate w-full text-center select-all" title={boleto.number}>
                        {boleto.number}
                      </span>
                      <button
                        onClick={() => handlePaymentToggle(idx)}
                        disabled={loadingId === idx}
                        className={`w-full py-1.5 px-2 rounded text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
                          loadingId === idx
                            ? 'bg-blue-100 text-blue-700 cursor-wait'
                            : boleto.isPaid 
                              ? 'bg-green-600 text-white hover:bg-green-700' 
                              : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                        }`}
                      >
                         {loadingId === idx ? (
                           <><Loader2 size={12} className="animate-spin" /> Processando...</>
                         ) : boleto.isPaid ? (
                           <><CheckCircle size={12} /> PAGO</>
                         ) : (
                           <><Circle size={12} /> PAGAR</>
                         )}
                      </button>
                    </>
                  ) : (
                    <span className="text-xs text-gray-400 italic py-3">Sem boleto</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PadrinhoDetails;