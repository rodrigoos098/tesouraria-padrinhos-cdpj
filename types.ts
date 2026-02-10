export interface Boleto {
  monthIndex: number; // 0-11 representing the 12 months of the cycle
  number: string;
  isPaid: boolean;
  paidDate?: string;
}

export interface Address {
  street: string;
  number: string;
  neighborhood: string;
  cityState: string;
  zipCode: string;
  reference: string;
}

export interface Padrinho {
  id: string;
  name: string;
  cpf: string;
  birthDate: string;
  phone: string;
  email: string;
  address: Address;
  boletos: Boleto[];
  createdAt: string;
}

export interface MonthlyReport {
  id: string;
  monthReference: string; // e.g. "Outubro/2023"
  summary: string;
  highlights: string;
  biblicalValue: string;
  impact: string;
  videoUrl?: string; // We will simulate storing a file URL or base64
  createdAt: string;
}

export interface VideoConfig {
  id?: string;
  monthReference: string;
  videoUrl: string; // Simulated URL/Base64
  description: string;
}