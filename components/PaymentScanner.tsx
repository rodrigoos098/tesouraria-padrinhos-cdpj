import React, { useState } from 'react';
import { payBoletoByNumber } from '../services/storageService';
import { CreditCard, CheckCircle, AlertCircle, Search, Loader2 } from 'lucide-react';

const PaymentScanner: React.FC = () => {
  const [boletoCode, setBoletoCode] = useState('');
  const [result, setResult] = useState<{ success: boolean; message: string; padrinhoName?: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boletoCode) return;

    setIsProcessing(true);
    try {
        const res = await payBoletoByNumber(boletoCode);
        setResult(res);
        if (res.success) {
          setBoletoCode('');
        }
    } finally {
        setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-blue-900">Baixa de Boleto</h2>
        <p className="text-gray-500 mt-2">Digite o número do boleto para registrar o pagamento automaticamente.</p>
      </div>

      <div className="bg-white p-8 rounded-xl shadow-lg border border-gray-200">
        <form onSubmit={handlePayment} className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Número do Boleto</label>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={24} />
              <input 
                type="text" 
                inputMode="numeric"
                autoFocus
                placeholder="Ex: 00000.00000..."
                className="w-full pl-12 pr-4 py-4 text-lg bg-gray-50 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:ring-4 focus:ring-blue-100 focus:border-blue-600 transition-all outline-none"
                value={boletoCode}
                onChange={(e) => {
                    setBoletoCode(e.target.value.replace(/\D/g, '')); // only numbers
                    setResult(null);
                }}
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isProcessing}
            className="w-full bg-blue-800 text-white py-4 rounded-lg hover:bg-blue-900 font-bold text-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {isProcessing ? <Loader2 className="animate-spin" size={24} /> : <CreditCard size={24} />}
            {isProcessing ? 'Processando...' : 'Confirmar Pagamento'}
          </button>
        </form>

        {result && (
          <div className={`mt-8 p-6 rounded-lg border flex items-start gap-4 animate-fade-in ${result.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            <div className={`p-2 rounded-full ${result.success ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
              {result.success ? <CheckCircle size={24} /> : <AlertCircle size={24} />}
            </div>
            <div>
              <h4 className={`font-bold text-lg ${result.success ? 'text-green-800' : 'text-red-800'}`}>
                {result.success ? 'Pagamento Registrado!' : 'Erro ao processar'}
              </h4>
              <p className={`mt-1 ${result.success ? 'text-green-700' : 'text-red-700'}`}>
                {result.message}
              </p>
              {result.padrinhoName && (
                <p className="mt-2 text-sm font-semibold text-green-800">
                  Padrinho: {result.padrinhoName}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentScanner;
