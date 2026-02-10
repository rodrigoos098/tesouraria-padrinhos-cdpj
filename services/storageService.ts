import { Padrinho, MonthlyReport, VideoConfig } from '../types';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, getDoc, updateDoc } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { firebaseConfig } from './firebaseConfig';

const KEYS = {
  PADRINHOS: 'pioneiros_padrinhos',
  REPORTS: 'pioneiros_reports',
  VIDEOS: 'pioneiros_videos',
  SETTINGS: 'pioneiros_settings'
};

// --- Firebase Initialization ---
let db: any = null;
let storage: any = null;

try {
  const app = initializeApp(firebaseConfig);
  // Conecta especificamente ao banco de dados nomeado 'padrinhos-db'
  db = getFirestore(app, 'padrinhos-db');
  storage = getStorage(app);
  console.log("Firebase initialized successfully");
} catch (e) {
  console.error("Critical: Firebase initialization failed", e);
  dispatchDbError("Falha crítica ao iniciar conexão com o banco de dados.");
}

// Helper to dispatch global error event
function dispatchDbError(message: string) {
  if (typeof window !== 'undefined') {
    const event = new CustomEvent('db-error', { detail: message });
    window.dispatchEvent(event);
  }
}

// Helper to handle errors in async functions
function handleDbError(error: any, context: string) {
  console.error(`DB Error in ${context}:`, error);
  let msg = "Erro de conexão com o banco de dados.";
  if (error.code === 'unavailable') msg = "Servidor indisponível ou sem internet.";
  if (error.code === 'permission-denied') msg = "Permissão negada.";
  if (error.code === 'not-found') msg = "Recurso ou banco de dados não encontrado.";
  if (error.code === 'storage/unauthorized') msg = "Permissão negada ao enviar arquivo.";
  if (error.code === 'storage/canceled') msg = "Upload cancelado.";
  if (error.code === 'storage/object-not-found') msg = "Arquivo não encontrado no servidor.";
  
  dispatchDbError(msg);
  throw error;
}

// Helper to generate IDs
const generateId = () => Math.random().toString(36).substr(2, 9);

// --- Auth / Security ---

export const verifyAccessCode = async (inputCode: string): Promise<boolean> => {
  if (!db) { dispatchDbError("Banco de dados não inicializado."); return false; }
  
  try {
    const docRef = doc(db, KEYS.SETTINGS, 'security');
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      // Verifica se a senha digitada é igual a que está no banco
      return data.accessCode === inputCode;
    } 

    // Se o documento não existir, ninguém entra (segurança total)
    console.warn("Configuração de segurança não encontrada no banco de dados.");
    return false;

  } catch (e) {
    handleDbError(e, 'verifyAccessCode');
    return false;
  }
};

// --- Padrinhos ---

export const getPadrinhos = async (): Promise<Padrinho[]> => {
  if (!db) { dispatchDbError("Banco de dados não inicializado."); return []; }
  
  try {
    const querySnapshot = await getDocs(collection(db, KEYS.PADRINHOS));
    const list = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Padrinho));
    
    // Ordenar por nome alfabeticamente
    return list.sort((a, b) => a.name.localeCompare(b.name));
  } catch (e) {
    handleDbError(e, 'getPadrinhos');
    return [];
  }
};

export const getPadrinhoById = async (id: string): Promise<Padrinho | undefined> => {
  if (!db) { dispatchDbError("Banco de dados não inicializado."); return undefined; }

  try {
    const docRef = doc(db, KEYS.PADRINHOS, id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) return { id: docSnap.id, ...docSnap.data() } as Padrinho;
    return undefined;
  } catch (e) {
    handleDbError(e, 'getPadrinhoById');
    return undefined;
  }
};

export const savePadrinho = async (padrinho: Omit<Padrinho, 'id' | 'createdAt'> & { id?: string }): Promise<Padrinho> => {
  if (!db) { dispatchDbError("Banco de dados não inicializado."); throw new Error("No DB"); }

  try {
    let newPadrinho: Padrinho;

    if (padrinho.id) {
      const ref = doc(db, KEYS.PADRINHOS, padrinho.id);
      await setDoc(ref, padrinho, { merge: true });
      const updated = await getPadrinhoById(padrinho.id);
      if (!updated) throw new Error("Failed to retrieve updated document");
      return updated;
    } else {
      const id = generateId();
      newPadrinho = {
        ...padrinho,
        id: id,
        createdAt: new Date().toISOString(),
        boletos: padrinho.boletos || []
      };
      await setDoc(doc(db, KEYS.PADRINHOS, id), newPadrinho);
      return newPadrinho;
    }
  } catch (e) {
    handleDbError(e, 'savePadrinho');
    throw e;
  }
};

export const deletePadrinho = async (id: string): Promise<void> => {
  if (!db) { dispatchDbError("Banco de dados não inicializado."); return; }
  try {
    await deleteDoc(doc(db, KEYS.PADRINHOS, id));
  } catch (e) {
    handleDbError(e, 'deletePadrinho');
  }
};

// --- Boletos ---

export const toggleBoletoPayment = async (padrinhoId: string, monthIndex: number) => {
  if (!db) { dispatchDbError("Banco de dados não inicializado."); return; }

  try {
    const p = await getPadrinhoById(padrinhoId);
    if (p) {
      const boletos = [...p.boletos];
      const boleto = boletos.find(b => b.monthIndex === monthIndex);
      if (boleto) {
          boleto.isPaid = !boleto.isPaid;
          boleto.paidDate = boleto.isPaid ? new Date().toISOString() : undefined;
      } else {
          boletos.push({ monthIndex, number: '', isPaid: true, paidDate: new Date().toISOString() });
      }
      await updateDoc(doc(db, KEYS.PADRINHOS, padrinhoId), { boletos });
    }
  } catch (e) {
    handleDbError(e, 'toggleBoletoPayment');
  }
};

export const payBoletoByNumber = async (number: string): Promise<{ success: boolean, padrinhoName?: string, message: string }> => {
  if (!db) { dispatchDbError("Banco de dados não inicializado."); return { success: false, message: "Erro de conexão." }; }

  const cleanNumber = number.trim();
  if (!cleanNumber) return { success: false, message: "Número inválido." };

  try {
    const list = await getPadrinhos();
    for (let i = 0; i < list.length; i++) {
      const padrinho = list[i];
      const boletoIndex = padrinho.boletos.findIndex(b => b.number === cleanNumber);

      if (boletoIndex > -1) {
        const boleto = padrinho.boletos[boletoIndex];
        if (boleto.isPaid) {
          return { success: false, padrinhoName: padrinho.name, message: "Este boleto já consta como pago." };
        }
        boleto.isPaid = true;
        boleto.paidDate = new Date().toISOString();
        await updateDoc(doc(db, KEYS.PADRINHOS, padrinho.id), { boletos: padrinho.boletos });
        return { success: true, padrinhoName: padrinho.name, message: "Pagamento registrado com sucesso!" };
      }
    }
    return { success: false, message: "Boleto não encontrado no sistema." };
  } catch (e) {
    handleDbError(e, 'payBoletoByNumber');
    return { success: false, message: "Erro de sistema." };
  }
};

// --- Reports ---

export const getReports = async (): Promise<MonthlyReport[]> => {
  if (!db) { dispatchDbError("Banco de dados não inicializado."); return []; }
  try {
    const q = await getDocs(collection(db, KEYS.REPORTS));
    const list = q.docs.map(doc => ({ id: doc.id, ...doc.data() } as MonthlyReport));
    
    // Ordenar por data de criação (recente primeiro)
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (e) {
    handleDbError(e, 'getReports');
    return [];
  }
};

export const saveReport = async (report: Omit<MonthlyReport, 'id' | 'createdAt'>): Promise<MonthlyReport> => {
  if (!db) { dispatchDbError("Banco de dados não inicializado."); throw new Error("No DB"); }
  try {
    const newReport: MonthlyReport = {
      ...report,
      id: generateId(),
      createdAt: new Date().toISOString()
    };
    await setDoc(doc(db, KEYS.REPORTS, newReport.id), newReport);
    return newReport;
  } catch (e) {
    handleDbError(e, 'saveReport');
    throw e;
  }
};

export const deleteReport = async (id: string): Promise<void> => {
  if (!db) { dispatchDbError("Banco de dados não inicializado."); return; }
  try {
    await deleteDoc(doc(db, KEYS.REPORTS, id));
  } catch (e) {
    handleDbError(e, 'deleteReport');
  }
};

// --- Monthly Videos & Storage ---

export const getVideos = async (): Promise<VideoConfig[]> => {
  if (!db) { dispatchDbError("Banco de dados não inicializado."); return []; }
  try {
    const q = await getDocs(collection(db, KEYS.VIDEOS));
    const list = q.docs.map(doc => ({ id: doc.id, ...doc.data() } as VideoConfig));
    return list;
  } catch (e) {
    handleDbError(e, 'getVideos');
    return [];
  }
};

export const uploadVideoFile = async (file: File): Promise<string> => {
  if (!storage) { dispatchDbError("Storage não inicializado."); throw new Error("No Storage"); }
  
  try {
    // Cria uma referência única para o arquivo: videos/timestamp_nomearquivo
    const storageRef = ref(storage, `videos/${Date.now()}_${file.name}`);
    
    // Faz o upload
    const snapshot = await uploadBytes(storageRef, file);
    
    // Pega a URL pública
    const downloadURL = await getDownloadURL(snapshot.ref);
    return downloadURL;
  } catch (e) {
    handleDbError(e, 'uploadVideoFile');
    throw e;
  }
}

export const getWelcomeVideoUrl = async (): Promise<string | null> => {
  if (!storage) { dispatchDbError("Storage não inicializado."); return null; }
  try {
    const storageRef = ref(storage, 'videos/video-boas-vindas-padrinhos.mp4');
    const url = await getDownloadURL(storageRef);
    return url;
  } catch (e) {
    console.warn("Vídeo de boas vindas não encontrado no storage.", e);
    // Não lança erro global para não travar a UI, apenas retorna null
    return null;
  }
};

export const saveVideo = async (video: VideoConfig): Promise<VideoConfig> => {
  if (!db) { dispatchDbError("Banco de dados não inicializado."); throw new Error("No DB"); }
  try {
    const id = generateId();
    // Salvamos e retornamos o objeto completo com ID
    const newVideo = { ...video, id };
    await setDoc(doc(db, KEYS.VIDEOS, id), newVideo);
    return newVideo;
  } catch (e) {
    handleDbError(e, 'saveVideo');
    throw e;
  }
};

export const deleteVideo = async (video: VideoConfig): Promise<void> => {
    if (!db) { dispatchDbError("Serviços não inicializados."); return; }
    
    try {
        // 1. Deletar registro do Firestore
        if (video.id) {
            await deleteDoc(doc(db, KEYS.VIDEOS, video.id));
        }

        // 2. Deletar arquivo do Storage
        if (storage && video.videoUrl) {
            try {
                // Tenta criar uma referência a partir da URL completa
                // Envolvemos em try/catch pois ref() pode falhar se a URL for malformada
                const videoRef = ref(storage, video.videoUrl);
                await deleteObject(videoRef);
            } catch (storageError) {
                console.warn("Arquivo do storage já não existe ou erro ao deletar:", storageError);
                // Não propagamos erro do storage para não bloquear a exclusão visual se o registro do DB já foi
            }
        }
    } catch (e) {
        handleDbError(e, 'deleteVideo');
    }
}

// --- Settings ---

export const getAppSettings = async (): Promise<{ clubName?: string }> => {
  if (!db) { dispatchDbError("Banco de dados não inicializado."); return {}; }
  try {
    const docRef = doc(db, KEYS.SETTINGS, 'general');
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as { clubName?: string };
    }
    return {};
  } catch (e) {
    handleDbError(e, 'getAppSettings');
    return {};
  }
};

export const saveAppSettings = async (settings: { clubName?: string }) => {
  if (!db) { dispatchDbError("Banco de dados não inicializado."); return; }
  try {
    await setDoc(doc(db, KEYS.SETTINGS, 'general'), settings, { merge: true });
  } catch (e) {
    handleDbError(e, 'saveAppSettings');
  }
};