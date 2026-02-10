# Padrinhos CDPJ - Sistema de Gestão de Tesouraria

Aplicação web desenvolvida para a administração financeira e comunicação do programa de apadrinhamento do Clube de Desbravadores Pioneiros do Jardim.

## Arquitetura e Tecnologias

- **Frontend:** React 19 com TypeScript.
- **Estilização:** Tailwind CSS para interface responsiva.
- **Backend-as-a-Service:** Firebase (Firestore para dados estruturados, Storage para arquivos de mídia).
- **Processamento de Documentos:** jsPDF para geração dinâmica de relatórios em formato PDF.

## Funcionalidades Técnicas

- **Persistência de Dados:** CRUD completo de padrinhos com armazenamento no Firestore.
- **Controle de Pagamentos:** Sistema de indexação mensal (0-11) para rastreamento de status de boletos.
- **Gestão de Mídia:** Upload de vídeos via Firebase Storage com validação de client-side para arquivos de até 100MB.
- **Segurança de Acesso:** Verificação de credenciais via Access Code consultado dinamicamente no banco de dados.
- **Integração de Mensageria:** Geração de deep links para WhatsApp com formatação de mensagens e inclusão de URLs de mídia.

## Configuração do Ambiente

### Requisitos
- Node.js instalado.
- Projeto configurado no Firebase Console.

### Variáveis e Chaves
As configurações do Firebase devem ser inseridas em `services/firebaseConfig.ts`. Certifique-se de habilitar o Firestore e o Storage no seu console do Firebase.

### Estrutura do Banco (Firestore)
- `padrinhos-db/pioneiros_padrinhos`: Documentos dos doadores e array de objetos de boletos.
- `padrinhos-db/pioneiros_reports`: Histórico de relatórios gerados.
- `padrinhos-db/pioneiros_videos`: Metadados dos vídeos armazenados.
- `padrinhos-db/pioneiros_settings`: Configurações globais e códigos de acesso.

## Instalação e Execução

1. Instalar dependências:
   ```bash
   npm install
   ```
2. Iniciar em ambiente de desenvolvimento:
   ```bash
   npm start
   ```

## Limitações Técnicas Implementadas
- **Vídeos:** Limite de 100MB por upload para otimização de banda e armazenamento.
- **Busca:** Filtros client-side por Nome e CPF.
- **Offline:** Tratamento de erros de conexão e feedback visual de indisponibilidade do banco.