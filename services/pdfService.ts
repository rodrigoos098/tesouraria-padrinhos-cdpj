import { MonthlyReport } from "../types";

// Declare global jsPDF types from the CDN script
declare const jspdf: any;

export const generateReportPDF = (report: MonthlyReport): void => {
  if (typeof jspdf === 'undefined') {
    alert("Erro: Biblioteca PDF não carregada.");
    return;
  }

  const { jsPDF } = jspdf;
  const doc = new jsPDF();
  
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const maxWidth = pageWidth - (margin * 2);

  // Colors
  const primaryColor = [30, 64, 175]; // Blue 800

  // Header Function
  const addHeader = (y: number) => {
    doc.setFontSize(22);
    doc.setTextColor(...primaryColor);
    doc.text("Clube de Desbravadores Pioneiros do Jardim", pageWidth / 2, y, { align: "center" });
    
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text(`Relatório Mensal - ${report.monthReference}`, pageWidth / 2, y + 10, { align: "center" });

    doc.setLineWidth(0.5);
    doc.setDrawColor(200, 200, 200);
    doc.line(margin, y + 15, pageWidth - margin, y + 15);
    
    return y + 25; // Return new Y
  };

  let yPos = addHeader(20);

  const checkPageBreak = (heightNeeded: number) => {
    if (yPos + heightNeeded > pageHeight - margin) {
      doc.addPage();
      yPos = 20; // Reset Y
    }
  };

  const addSection = (title: string, content: string) => {
    checkPageBreak(20); // Title space

    doc.setFontSize(12);
    doc.setTextColor(...primaryColor);
    doc.setFont("helvetica", "bold");
    doc.text(title, margin, yPos);
    yPos += 7;

    doc.setFontSize(11);
    doc.setTextColor(50, 50, 50);
    doc.setFont("helvetica", "normal");
    
    const splitText = doc.splitTextToSize(content || "Sem conteúdo.", maxWidth);
    const textHeight = splitText.length * 5;

    checkPageBreak(textHeight + 5);

    doc.text(splitText, margin, yPos);
    yPos += textHeight + 10;
  };

  addSection("Resumo do Mês", report.summary);
  addSection("Destaques", report.highlights);
  addSection("Valor ou Ensinamento Bíblico", report.biblicalValue);
  addSection("Impacto do Apoio dos Padrinhos", report.impact);

  // Footer
  checkPageBreak(20);
  doc.setFontSize(10);
  doc.setTextColor(150, 150, 150);
  doc.text("Este documento foi gerado automaticamente pelo Sistema de Padrinhos CDPJ.", pageWidth / 2, pageHeight - 10, { align: "center" });

  doc.save(`Relatorio_${report.monthReference.replace(/\//g, '-')}.pdf`);
};
