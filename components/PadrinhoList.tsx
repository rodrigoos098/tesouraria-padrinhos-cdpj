import React, { useState, useEffect } from 'react';
import { Padrinho } from '../types';
import { getPadrinhos } from '../services/storageService';
import { Plus, Search, User, Loader2 } from 'lucide-react';

interface PadrinhoListProps {
  onAdd: () => void;
  onSelect: (padrinho: Padrinho) => void;
  refreshTrigger: number;
}

const PadrinhoList: React.FC<PadrinhoListProps> = ({ onAdd, onSelect, refreshTrigger }) => {
  const [padrinhos, setPadrinhos] = useState<Padrinho[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
        setLoading(true);
        const data = await getPadrinhos();
        setPadrinhos(data);
        setLoading(false);
    };
    fetch();
  }, [refreshTrigger]);

  const filteredPadrinhos = padrinhos.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.cpf.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-gray-800">Lista de Padrinhos</h2>
        <button 
          onClick={onAdd}
          className="bg-blue-800 text-white px-6 py-2 rounded-lg hover:bg-blue-900 font-semibold shadow flex items-center gap-2"
        >
          <Plus size={20} /> Cadastrar Padrinho
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
        <input 
          type="text"
          placeholder="Buscar por nome ou CPF..."
          className="w-full pl-10 pr-4 py-3 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-sm outline-none"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {loading ? (
          <div className="flex justify-center py-12 text-blue-800">
              <Loader2 className="animate-spin" size={32} />
          </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPadrinhos.map(padrinho => {
            const boletosComNumero = padrinho.boletos.filter(b => b.number).length;
            const pagos = padrinho.boletos.filter(b => b.isPaid).length;
            
            return (
                <div 
                key={padrinho.id} 
                onClick={() => onSelect(padrinho)}
                className="bg-white p-5 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer group"
                >
                <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                    <User size={20} />
                    </div>
                    <div>
                    <h3 className="font-semibold text-gray-800 group-hover:text-blue-800 transition-colors">{padrinho.name}</h3>
                    <p className="text-xs text-gray-500">CPF: {padrinho.cpf}</p>
                    </div>
                </div>
                
                <div className="flex justify-between items-center text-sm border-t border-gray-100 pt-3">
                    <span className="text-gray-500">Boletos Pagos:</span>
                    <span className={`font-bold ${pagos === boletosComNumero && boletosComNumero > 0 ? 'text-green-600' : 'text-gray-700'}`}>
                        {pagos} / {boletosComNumero}
                    </span>
                </div>
                </div>
            );
            })}
            
            {filteredPadrinhos.length === 0 && (
            <div className="col-span-full text-center py-10 text-gray-400 bg-white rounded-lg border border-dashed border-gray-300">
                Nenhum padrinho encontrado.
            </div>
            )}
        </div>
      )}
    </div>
  );
};

export default PadrinhoList;
