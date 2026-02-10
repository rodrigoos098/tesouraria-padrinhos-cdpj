import React, { useState, useEffect } from 'react';
import { MonthlyReport, VideoConfig, Padrinho } from '../types';
import { getReports, saveReport, getVideos, saveVideo, getPadrinhos, uploadVideoFile, deleteVideo, deleteReport } from '../services/storageService';
import { generateReportPDF } from '../services/pdfService';
import { Download, Video, Share2, UploadCloud, Loader2, Trash2 } from 'lucide-react';

const ReportManager: React.FC = () => {
  const [reports, setReports] = useState<MonthlyReport[]>([]);
  const [videos, setVideos] = useState<VideoConfig[]>([]);
  const [padrinhos, setPadrinhos] = useState<Padrinho[]>([]);
  const [activeTab, setActiveTab] = useState<'report' | 'video'>('report');
  
  // Report Form State
  const [reportForm, setReportForm] = useState<Partial<MonthlyReport>>({
    monthReference: '',
    summary: '',
    highlights: '',
    biblicalValue: '',
    impact: ''
  });

  // Video Form State
  const [videoForm, setVideoForm] = useState({
    monthReference: '',
    description: '',
    file: null as File | null
  });
  const [isUploading, setIsUploading] = useState(false);
  const [isDeletingVideo, setIsDeletingVideo] = useState<string | null>(null);

  const [monthOptions, setMonthOptions] = useState<string[]>([]);

  useEffect(() => {
    const fetchData = async () => {
        setReports(await getReports());
        setVideos(await getVideos());
        setPadrinhos(await getPadrinhos());
    };
    fetchData();

    // Generate month options (Last 12 months + Next 12 months)
    const options = [];
    const date = new Date();
    date.setMonth(date.getMonth() - 12);
    
    for (let i = 0; i < 24; i++) {
        const monthName = date.toLocaleString('pt-BR', { month: 'long' });
        const year = date.getFullYear();
        const formatted = `${monthName.charAt(0).toUpperCase() + monthName.slice(1)}/${year}`;
        options.push(formatted);
        date.setMonth(date.getMonth() + 1);
    }
    setMonthOptions(options);
    
    // Set default month to current
    const current = new Date();
    const currentFormatted = `${current.toLocaleString('pt-BR', { month: 'long' }).replace(/^\w/, c => c.toUpperCase())}/${current.getFullYear()}`;
    setReportForm(prev => ({ ...prev, monthReference: currentFormatted }));
    setVideoForm(prev => ({ ...prev, monthReference: currentFormatted }));
  }, []);

  const inputClass = "w-full p-3 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-sm outline-none";
  const labelClass = "block text-sm font-semibold text-gray-700 mb-1";

  // --- Report Logic ---

  const handleReportChange = (field: keyof MonthlyReport, value: string) => {
    setReportForm(prev => ({ ...prev, [field]: value }));
  };

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportForm.monthReference) return;
    
    const saved = await saveReport(reportForm as MonthlyReport);
    setReports(prev => [saved, ...prev]); // Add to top for instant feedback
    setReportForm(prev => ({
        ...prev,
        summary: '',
        highlights: '',
        biblicalValue: '',
        impact: ''
    }));
    alert("Relatório salvo com sucesso!");
  };

  const handleDeleteReport = async (id: string) => {
    if (!window.confirm("Tem certeza que deseja excluir este relatório?")) return;
    try {
        await deleteReport(id);
        setReports(prev => prev.filter(r => r.id !== id));
    } catch (e) {
        alert("Erro ao excluir relatório.");
    }
  };

  // --- Video Logic ---

  const submitVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!videoForm.file) {
      alert("Por favor, selecione um arquivo de vídeo.");
      return;
    }

    setIsUploading(true);
    try {
      // 1. Upload file to Firebase Storage
      const downloadUrl = await uploadVideoFile(videoForm.file);

      // 2. Save metadata to Firestore
      const newVideoData: VideoConfig = {
        monthReference: videoForm.monthReference,
        description: videoForm.description,
        videoUrl: downloadUrl
      };
      
      const savedVideo = await saveVideo(newVideoData);
      
      setVideos(prev => [...prev, savedVideo]);
      setVideoForm(prev => ({ ...prev, description: '', file: null }));
      alert("Vídeo enviado e registrado com sucesso!");
    } catch (error) {
      console.error(error);
      alert("Erro ao fazer upload do vídeo.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteVideo = async (e: React.MouseEvent, video: VideoConfig) => {
    e.preventDefault();
    e.stopPropagation();

    if (!window.confirm("Tem certeza que deseja excluir este vídeo? Isso removerá o arquivo permanentemente.")) return;
    
    if (!video.id) {
        alert("Erro: ID do vídeo não encontrado. Atualize a página.");
        return;
    }

    setIsDeletingVideo(video.id);
    try {
        await deleteVideo(video);
        setVideos(prev => prev.filter(v => v.id !== video.id));
    } catch (e) {
        console.error(e);
        alert("Erro ao excluir vídeo.");
    } finally {
        setIsDeletingVideo(null);
    }
  };

  // --- WhatsApp Sharing Logic ---

  const sharePDF = (padrinho: Padrinho, report: MonthlyReport) => {
    generateReportPDF(report);
    
    const message = `Olá ${padrinho.name}! Segue em anexo o relatório mensal de ${report.monthReference} do Clube de Desbravadores. Obrigado pelo seu apoio!`;
    const url = `https://wa.me/55${padrinho.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const shareVideo = (padrinho: Padrinho, video: VideoConfig) => {
    const message = `Olá ${padrinho.name}! Veja nosso vídeo do mês de ${video.monthReference}: ${video.description}. Assista aqui: ${video.videoUrl}`;
    const url = `https://wa.me/55${padrinho.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-6">
      <div className="flex space-x-4 border-b border-gray-200">
        <button 
          className={`pb-2 px-4 font-medium transition-colors ${activeTab === 'report' ? 'border-b-2 border-blue-800 text-blue-800' : 'text-gray-500 hover:text-gray-700'}`}
          onClick={() => setActiveTab('report')}
        >
          Relatório Mensal
        </button>
        <button 
          className={`pb-2 px-4 font-medium transition-colors ${activeTab === 'video' ? 'border-b-2 border-blue-800 text-blue-800' : 'text-gray-500 hover:text-gray-700'}`}
          onClick={() => setActiveTab('video')}
        >
          Vídeo Mensal
        </button>
      </div>

      {activeTab === 'report' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Form */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-xl font-bold mb-6 text-gray-800">Novo Relatório</h3>
            <form onSubmit={submitReport} className="space-y-5">
              <div>
                <label className={labelClass}>Mês de Referência</label>
                <select 
                  className={inputClass}
                  value={reportForm.monthReference}
                  onChange={e => handleReportChange('monthReference', e.target.value)}
                  required
                >
                    {monthOptions.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                    ))}
                </select>
              </div>

              {[
                { key: 'summary', label: 'Resumo do Mês', placeholder: 'O que aconteceu de importante?' },
                { key: 'highlights', label: 'Destaques do Mês', placeholder: 'Eventos, premiações...' },
                { key: 'biblicalValue', label: 'Valor ou Ensinamento Bíblico', placeholder: 'O que foi ensinado?' },
                { key: 'impact', label: 'Impacto do Apoio', placeholder: 'Como a doação ajudou?' },
              ].map((field) => (
                <div key={field.key}>
                   <div className="mb-1">
                      <label className={labelClass}>{field.label}</label>
                   </div>
                   <textarea 
                      className={`${inputClass} h-24 min-h-[6rem]`}
                      placeholder={field.placeholder}
                      value={reportForm[field.key as keyof MonthlyReport] || ''}
                      onChange={e => handleReportChange(field.key as keyof MonthlyReport, e.target.value)}
                   />
                </div>
              ))}

              <button type="submit" className="w-full bg-blue-800 text-white py-3 rounded-lg hover:bg-blue-900 font-bold shadow-md transition-all mt-4">
                Salvar Relatório
              </button>
            </form>
          </div>

          {/* List */}
          <div className="space-y-6">
            <h3 className="text-xl font-bold text-gray-800">Relatórios Salvos</h3>
            {reports.length === 0 && <p className="text-gray-500 italic">Nenhum relatório criado.</p>}
            {reports.map(report => (
              <div key={report.id} className="bg-white p-5 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-3">
                  <h4 className="font-bold text-lg text-blue-900">{report.monthReference}</h4>
                  <div className="flex items-center gap-2">
                    <button 
                        onClick={() => generateReportPDF(report)}
                        className="text-gray-500 hover:text-blue-700 p-1.5 rounded hover:bg-blue-50 transition-colors"
                        title="Baixar PDF"
                    >
                        <Download size={20} />
                    </button>
                    <button 
                        onClick={() => handleDeleteReport(report.id)}
                        className="text-gray-400 hover:text-red-600 p-1.5 rounded hover:bg-red-50 transition-colors"
                        title="Excluir Relatório"
                    >
                        <Trash2 size={20} />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-gray-700 line-clamp-3 mb-4 leading-relaxed">{report.summary}</p>
                
                <div className="border-t pt-3">
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Enviar para Padrinhos:</p>
                  <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                    {padrinhos.map(p => (
                      <button 
                        key={p.id}
                        onClick={() => sharePDF(p, report)}
                        className="text-xs bg-green-50 text-green-700 border border-green-200 px-2 py-1.5 rounded flex items-center gap-1 hover:bg-green-100 transition-colors"
                      >
                        <Share2 size={12} /> {p.name.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
           {/* Video Form */}
           <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-xl font-bold mb-6 text-gray-800">Upload de Vídeo Mensal</h3>
            <form onSubmit={submitVideo} className="space-y-5">
              <div>
                <label className={labelClass}>Mês de Referência</label>
                <select 
                  className={inputClass}
                  value={videoForm.monthReference}
                  onChange={e => setVideoForm({...videoForm, monthReference: e.target.value})}
                  required
                >
                    {monthOptions.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                    ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Descrição/Título</label>
                <input 
                  type="text" 
                  className={inputClass}
                  value={videoForm.description}
                  onChange={e => setVideoForm({...videoForm, description: e.target.value})}
                />
              </div>
              <div>
                 <label className={labelClass}>Arquivo de Vídeo</label>
                 <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:bg-gray-50 transition-colors">
                    <div className="space-y-1 text-center">
                      <UploadCloud className="mx-auto h-12 w-12 text-gray-400" />
                      <div className="flex text-sm text-gray-600 justify-center">
                        <label className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500">
                          <span>Upload um arquivo</span>
                          <input 
                            type="file" 
                            accept="video/*"
                            className="sr-only" 
                            onChange={e => {
                                const file = e.target.files ? e.target.files[0] : null;
                                // Validação imediata de 100MB
                                if (file && file.size > 100 * 1024 * 1024) {
                                    alert("Erro: O vídeo selecionado é maior que 100MB. Por favor, escolha um arquivo menor.");
                                    e.target.value = ""; // Limpa a seleção
                                    return;
                                }
                                setVideoForm({...videoForm, file});
                            }} 
                          />
                        </label>
                      </div>
                      <p className="text-xs text-gray-500">MP4, MOV até 100MB</p>
                    </div>
                  </div>
                  {videoForm.file && <p className="text-sm text-green-600 mt-2 font-medium">Arquivo selecionado: {videoForm.file.name}</p>}
              </div>
              
              <button 
                type="submit" 
                disabled={isUploading}
                className="w-full bg-blue-800 text-white py-3 rounded-lg hover:bg-blue-900 font-bold shadow-md transition-all mt-4 flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {isUploading ? <Loader2 className="animate-spin" size={20} /> : <UploadCloud size={20} />}
                {isUploading ? 'Enviando Vídeo (Aguarde)...' : 'Fazer Upload e Salvar'}
              </button>
            </form>
           </div>

           {/* Video List */}
           <div className="space-y-6">
            <h3 className="text-xl font-bold text-gray-800">Vídeos do Mês</h3>
            {videos.length === 0 && <p className="text-gray-500 italic">Nenhum vídeo registrado.</p>}
            {videos.map((vid, idx) => (
               <div key={vid.id || idx} className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 group relative">
                 <div className="flex items-center gap-3 mb-2">
                    <div className="bg-red-100 p-2 rounded-full text-red-600"><Video size={20} /></div>
                    <div className="flex-1 overflow-hidden">
                      <h4 className="font-bold text-gray-800">{vid.monthReference}</h4>
                      <p className="text-sm text-gray-600 truncate">{vid.description}</p>
                      <a href={vid.videoUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline mt-1 block truncate">
                        Ver vídeo online
                      </a>
                    </div>
                    {/* Botão de Excluir */}
                    <button 
                        type="button"
                        onClick={(e) => handleDeleteVideo(e, vid)}
                        disabled={isDeletingVideo === vid.id}
                        className="text-gray-400 hover:text-red-600 p-2 rounded hover:bg-red-50 transition-colors z-10"
                        title="Excluir vídeo"
                    >
                        {isDeletingVideo === vid.id ? <Loader2 className="animate-spin" size={20} /> : <Trash2 size={20} />}
                    </button>
                 </div>
                 <div className="border-t pt-3 mt-2">
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Enviar Link para Padrinhos:</p>
                  <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                    {padrinhos.map(p => (
                      <button 
                        key={p.id}
                        onClick={() => shareVideo(p, vid)}
                        className="text-xs bg-green-50 text-green-700 border border-green-200 px-2 py-1 rounded flex items-center gap-1 hover:bg-green-100 transition-colors"
                      >
                        <Share2 size={10} /> {p.name.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>
               </div>
            ))}
           </div>
        </div>
      )}
    </div>
  );
};

export default ReportManager;