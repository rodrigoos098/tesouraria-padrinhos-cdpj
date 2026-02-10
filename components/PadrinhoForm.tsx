import React, { useState, useEffect } from 'react';
import { Padrinho, Boleto } from '../types';
import { getPadrinhos, getWelcomeVideoUrl } from '../services/storageService';
import { Save, ArrowLeft, Video, CheckCircle, Loader2 } from 'lucide-react';

interface PadrinhoFormProps {
  initialData?: Padrinho;
  onSave: (data: Omit<Padrinho, 'id' | 'createdAt'> & { id?: string }) => void;
  onCancel: () => void;
}

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

const maskCPF = (value: string) => {
  return value
    .replace(/\D/g, '')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})/, '$1-$2')
    .replace(/(-\d{2})\d+?$/, '$1');
};

const maskPhone = (value: string) => {
  return value
    .replace(/\D/g, '')
    .replace(/(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2')
    .replace(/(-\d{4})\d+?$/, '$1');
};

const maskCEP = (value: string) => {
  return value
    .replace(/\D/g, '')
    .replace(/(\d{5})(\d)/, '$1-$2')
    .replace(/(-\d{3})\d+?$/, '$1');
};

const PadrinhoForm: React.FC<PadrinhoFormProps> = ({ initialData, onSave, onCancel }) => {
  const [formData, setFormData] = useState<Omit<Padrinho, 'id' | 'createdAt'>>({
    name: '',
    cpf: '',
    birthDate: '',
    phone: '',
    email: '',
    address: {
      street: '',
      number: '',
      neighborhood: '',
      cityState: '',
      zipCode: '',
      reference: ''
    },
    boletos: MONTHS.map((_, index) => ({
      monthIndex: index,
      number: '',
      isPaid: false
    }))
  });

  const [showVideoPrompt, setShowVideoPrompt] = useState(false);
  const [isLoadingAddress, setIsLoadingAddress] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSendingVideo, setIsSendingVideo] = useState(false);

  useEffect(() => {
    if (initialData) {
      const mergedBoletos = MONTHS.map((_, index) => {
        const existing = initialData.boletos.find(b => b.monthIndex === index);
        return existing || { monthIndex: index, number: '', isPaid: false };
      });

      setFormData({
        ...initialData,
        boletos: mergedBoletos
      });
    }
  }, [initialData]);

  const handleChange = (field: string, value: string) => {
    let formattedValue = value;
    if (field === 'cpf') formattedValue = maskCPF(value);
    if (field === 'phone') formattedValue = maskPhone(value);
    
    setFormData(prev => ({ ...prev, [field]: formattedValue }));
  };

  const handleAddressChange = (field: string, value: string) => {
    let formattedValue = value;
    
    if (field === 'zipCode') {
        formattedValue = maskCEP(value);
        if (formattedValue.length === 9) {
            fetchAddress(formattedValue);
        }
    }

    setFormData(prev => ({
      ...prev,
      address: { ...prev.address, [field]: formattedValue }
    }));
  };

  const fetchAddress = async (cep: string) => {
    const cleanCep = cep.replace(/\D/g, '');
    if (cleanCep.length !== 8) return;

    setIsLoadingAddress(true);
    try {
        const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
        const data = await response.json();
        if (!data.erro) {
            setFormData(prev => ({
                ...prev,
                address: {
                    ...prev.address,
                    street: data.logradouro || prev.address.street,
                    neighborhood: data.bairro || prev.address.neighborhood,
                    cityState: `${data.localidade}/${data.uf}`,
                    zipCode: cep // Ensure formatting stays
                }
            }));
        }
    } catch (error) {
        console.error("Erro ao buscar CEP", error);
    } finally {
        setIsLoadingAddress(false);
    }
  };

  const handleBoletoChange = (index: number, value: string) => {
    // Permitir apenas números
    const numericValue = value.replace(/\D/g, '');
    const newBoletos = [...formData.boletos];
    newBoletos[index] = { ...newBoletos[index], number: numericValue };
    setFormData(prev => ({ ...prev, boletos: newBoletos }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
        // Validar duplicidade de boletos
        const allPadrinhos = await getPadrinhos();
        const currentId = initialData?.id;

        for (const boleto of formData.boletos) {
        if (!boleto.number) continue;

        // Verificar duplicidade dentro do próprio formulário
        const internalDuplicates = formData.boletos.filter(b => b.number === boleto.number);
        if (internalDuplicates.length > 1) {
            alert(`Você digitou o número de boleto ${boleto.number} mais de uma vez neste cadastro.`);
            setIsSaving(false);
            return;
        }

        // Verificar duplicidade com outros padrinhos
        for (const p of allPadrinhos) {
            // Pular o próprio padrinho se estiver editando
            if (currentId && p.id === currentId) continue;

            const exists = p.boletos.some(b => b.number === boleto.number);
            if (exists) {
            alert(`O número do boleto ${boleto.number} já está cadastrado para o padrinho(a) ${p.name}. Não é permitido duplicar números de boleto.`);
            setIsSaving(false);
            return;
            }
        }
        }

        await onSave({ ...formData, id: initialData?.id });
        
        if (!initialData) {
            setShowVideoPrompt(true);
        }
    } catch (err) {
        console.error(err);
        alert("Erro ao salvar.");
    } finally {
        setIsSaving(false);
    }
  };

  const sendWelcomeVideo = async () => {
    setIsSendingVideo(true);
    try {
      const videoUrl = await getWelcomeVideoUrl();
      
      let linkText = '';
      if (videoUrl) {
        linkText = ` Assista ao nosso vídeo de boas-vindas clicando aqui: ${videoUrl}`;
      } else {
        console.warn("URL do vídeo não encontrada.");
      }

      const message = `Olá ${formData.name}! Muito obrigado por se tornar um padrinho do Clube de Desbravadores Pioneiros do Jardim.${linkText}`;
      const url = `https://wa.me/55${formData.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
      window.open(url, '_blank');
    } catch (error) {
      alert("Não foi possível gerar o link do vídeo. O WhatsApp será aberto apenas com o texto.");
      // Fallback text
      const message = `Olá ${formData.name}! Muito obrigado por se tornar um padrinho do Clube de Desbravadores Pioneiros do Jardim.`;
      const url = `https://wa.me/55${formData.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
      window.open(url, '_blank');
    } finally {
      setIsSendingVideo(false);
    }
  };

  const inputClass = "w-full p-3 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-sm outline-none";
  const labelClass = "block text-sm font-semibold text-gray-700 mb-1";

  if (showVideoPrompt) {
    return (
      <div className="flex flex-col items-center justify-center py-12 bg-white rounded-lg shadow-sm border border-gray-200 animate-fade-in">
        <div className="h-16 w-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
          <CheckCircle size={32} />
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Cadastro realizado com sucesso!</h2>
        <p className="text-gray-600 mb-8 text-center max-w-md">
          O padrinho foi salvo. Deseja enviar o vídeo de agradecimento agora?
        </p>
        <div className="flex gap-4">
          <button 
            onClick={onCancel}
            className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium transition-colors"
          >
            Voltar para lista
          </button>
          <button 
            onClick={sendWelcomeVideo}
            disabled={isSendingVideo}
            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2 font-medium transition-colors disabled:opacity-70"
          >
            {isSendingVideo ? <Loader2 className="animate-spin" size={18} /> : <Video size={18} />}
            {isSendingVideo ? "Gerando Link..." : "Enviar no WhatsApp"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">
          {initialData ? 'Editar Padrinho' : 'Novo Padrinho'}
        </h2>
        <button type="button" onClick={onCancel} className="text-gray-500 hover:text-gray-700 flex items-center gap-1 transition-colors">
          <ArrowLeft size={18} /> Voltar
        </button>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b">Dados do Padrinho/Madrinha</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className={labelClass}>Nome Completo</label>
            <input 
              required
              type="text" 
              className={inputClass}
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>CPF</label>
            <input 
              required
              type="text" 
              placeholder="000.000.000-00"
              className={inputClass}
              value={formData.cpf}
              onChange={(e) => handleChange('cpf', e.target.value)}
              maxLength={14}
            />
          </div>
          <div>
            <label className={labelClass}>Data Nasc.</label>
            <input 
              type="date" 
              className={inputClass}
              value={formData.birthDate}
              onChange={(e) => handleChange('birthDate', e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>Telefone / WhatsApp</label>
            <input 
              required
              type="tel" 
              placeholder="(00) 00000-0000"
              className={inputClass}
              value={formData.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              maxLength={15}
            />
          </div>
          <div>
            <label className={labelClass}>E-mail</label>
            <input 
              type="email" 
              className={inputClass}
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 relative">
        {isLoadingAddress && (
            <div className="absolute inset-0 bg-white bg-opacity-80 z-10 flex items-center justify-center rounded-lg">
                <div className="flex flex-col items-center gap-2 text-blue-600">
                    <Loader2 className="animate-spin" size={32} />
                    <span className="font-semibold text-sm">Buscando endereço...</span>
                </div>
            </div>
        )}
        <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b">Endereço</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Moved CEP to top */}
          <div className="md:col-span-1">
            <label className={labelClass}>CEP</label>
            <input 
              type="text" 
              placeholder="00000-000"
              className={inputClass}
              value={formData.address.zipCode}
              onChange={(e) => handleAddressChange('zipCode', e.target.value)}
              maxLength={9}
            />
          </div>
          <div className="md:col-span-3">
            <label className={labelClass}>Rua/Av</label>
            <input 
              type="text" 
              className={inputClass}
              value={formData.address.street}
              onChange={(e) => handleAddressChange('street', e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>Número</label>
            <input 
              type="text" 
              className={inputClass}
              value={formData.address.number}
              onChange={(e) => handleAddressChange('number', e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>Bairro</label>
            <input 
              type="text" 
              className={inputClass}
              value={formData.address.neighborhood}
              onChange={(e) => handleAddressChange('neighborhood', e.target.value)}
            />
          </div>
          <div className="md:col-span-1">
            <label className={labelClass}>Cidade/Estado</label>
            <input 
              type="text" 
              className={inputClass}
              value={formData.address.cityState}
              onChange={(e) => handleAddressChange('cityState', e.target.value)}
            />
          </div>
          <div className="md:col-span-4">
            <label className={labelClass}>Ponto de Referência</label>
            <input 
              type="text" 
              className={inputClass}
              value={formData.address.reference}
              onChange={(e) => handleAddressChange('reference', e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b">Atribuição de Boletos (Nº do Boleto)</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {formData.boletos.map((boleto, index) => (
            <div key={index} className="bg-gray-50 p-3 rounded-lg border border-gray-200 hover:border-blue-300 transition-colors">
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2">{MONTHS[index]}</label>
              <input 
                type="text" 
                inputMode="numeric"
                placeholder="Nº..."
                className="w-full p-2 text-sm bg-white border border-gray-300 rounded text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                value={boleto.number}
                onChange={(e) => handleBoletoChange(index, e.target.value)}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end pt-4 pb-8">
        <button 
          type="submit" 
          disabled={isSaving}
          className="bg-blue-800 text-white px-8 py-3 rounded-lg hover:bg-blue-900 font-semibold shadow-lg flex items-center gap-2 transition-all disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
          {isSaving ? 'Salvando...' : 'Salvar Cadastro'}
        </button>
      </div>
    </form>
  );
};

export default PadrinhoForm;