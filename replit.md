# Sistema de Indicações - LR Soluções Elétricas

## Overview
This project is a multi-tenant SaaS platform for managing professional referral systems, initially developed for LR Soluções Elétricas but designed to be scalable for multiple businesses. It allows for managing various clients with different subscription plans (Basic/PRO), offering a centralized control panel (Master Panel) and isolated systems for each tenant. The platform automates lead capture, referral submission via WhatsApp and email, and includes features like file uploads, geolocation, and UTM parameter tracking. The business vision is to provide a robust, scalable solution for companies to manage their referral programs efficiently, with future potential for advanced analytics and payment integrations.

## Recent Changes & Important Notes
- **Custom Domain**: The domain is **indicaçõeslr.com** (international .com TLD, NOT .com.br) - ✅ VERIFIED
- **Hosting**: System deployed on Replit Reserved VM - remains online 24/7 even when user's PC is off
- **DNS Status**: ✅ VERIFIED and working (propagated successfully)
- **Custom Routes**: Root domain auto-opens LR form, /admlr opens admin panel directly
- **Admin Credentials**: Username: equipedevendaslr | Password: admlrrc (must be displayed discreetly in corner popup)
- **Multi-Environment Support**: ✅ NEW - System now configured for deployment across multiple platforms:
  - Local development (XAMPP, Replit)
  - Production (Hostinger, Ubuntu Server, Docker)
  - Comprehensive deployment documentation created

## User Preferences
- Interface em Português (PT-BR)
- Design inspirado em landing pages modernas
- Foco em usabilidade mobile
- Cores vibrantes da marca LR Soluções Elétricas

## System Architecture
The platform is built on a multi-tenant architecture, allowing a single platform to manage multiple clients, each with an isolated system.

### UI/UX Decisions
- **Color Scheme**: `--laranja: #F47B20`, `--preto: #000000`, `--amarelo: #FFD700` for LR Soluções Elétricas branding. RC System branding uses `#1e5a8e` (blue), `#ff5757` (red), and `#d4af37` (gold).
- **Visual Characteristics**: Smooth orange-to-yellow gradient background, centered logo with shadow/hover effect, white cards with shadows for forms, smooth entry animations (fadeIn, fadeInUp, fadeInDown), hover effects on buttons, animated success modal, 100% responsive (mobile-first).
- **Typography**: Poppins font (Google Fonts) with weights 300-700.

### Technical Implementations
- **Backend**: Node.js with Express. `server-multi.js` handles the main multi-tenant server. `middleware/tenantMiddleware.js` manages plan and feature verification.
- **Status Verification**: Both GET (page access) and POST (form submission) are protected with status verification. Blocked/inactive accounts cannot access forms or submit referrals.
- **Real-Time Blocking System** (✅ NEW):
    - **Automatic Status Polling**: Frontend checks account status every 3 seconds via `/api/tenant/status` endpoint
    - **Instant Blocking**: When "Cobrar Agora" (Charge Now) is clicked, any open form or admin panel automatically redirects to blocked page within 3 seconds
    - **Complete Lock**: No actions possible while blocked - both page access and form submission are prevented
    - **Immediate Effect**: Users with forms already open cannot submit referrals after account is blocked
- **Database**: LowDB for JSON data storage, with `tenants.json` for client data and `data/indicacoes.json` for referral data (isolated per tenant).
- **File Uploads**: Multer for handling file uploads, organized by referral ID and tenant (`/uploads/<id_indicacao>/`).
- **Unique IDs**: Nanoid for generating unique identifiers.
- **Email System**: Nodemailer for automated email notifications with HTML templates:
    - **Confirmation Email**: Sent automatically when referrer submits referral (with referral ID, client data, pending status)
    - **Status Update Email**: Sent automatically when admin marks attendance (with status, responsible person, observations)
    - **Professional Templates**: Branded HTML emails with tenant colors, responsive design, status badges (green for attended, red for not attended)
- **Frontend**: HTML5, CSS3, and Vanilla JavaScript for a modern, responsive interface.
- **Form Features**: Data capture for referrer and client, robust validations, automatic input masks (phone, CPF/CNPJ).
- **Automatic Capture**: Geolocation API for latitude/longitude, UTM parameters from URLs, and timestamp of submission.

### Feature Specifications
- **Referral Submission**: Via WhatsApp (formatted message with `wa.me` link) and/or email.
- **File Uploads**: 
    - **Categorized Photos** (6 types): Telhado (roof), Padrão de Entrada (main entrance), Fachada da Casa (house facade), Quadro Elétrico (electrical panel), Medidor de Energia (energy meter), Área de Instalação (installation area)
    - **Energy Bill**: Image or PDF upload
    - All photos organized by category in forms, admin panel, WhatsApp messages, and emails
    - Up to 10MB per file
- **Admin Panel (`/admin`)**: Real-time statistics, referral listing, categorized photo viewing with labels, filters, quick actions (WhatsApp, Google Maps link).
- **Master Developer Admin Panel (`/dev-admin`)**: 
    - **Authentication System** (✅ NEW):
        - Secure login page with professional RC System branding
        - Username: `RC-Systems`
        - Password: `@AdmRC-Systems`
        - Session-based authentication using express-session
        - Protected route - redirects to login if not authenticated
        - Logout button in panel header
    - **Dashboard**: Overall statistics (total clients, active clients, PRO plans, total referrals)
    - **Client Management**: Add, activate/deactivate, block, change plan
    - **Billing Management**: Instant billing with "Cobrar Agora" (Charge Now) button
    - **Logs System**: Complete activity tracking with tabs:
        - **Clients Tab**: Full client grid with actions
        - **Logs Tab**: System-wide activity logs with client filtering
        - **Log Types**: 
            - ⚠️ Cobrança Iniciada (Billing Started)
            - 💳 Pagamento PIX Criado (PIX Payment Created)
            - ✅ Pagamento Confirmado (Payment Confirmed)
        - **Filtering**: View all logs or filter by specific client
        - **Details**: Timestamp, action type, client name, payment values, dates
- **Subscription Plans**:
    - **Basic**: Referral form, WhatsApp/email sending, categorized photo upload, admin panel, billing system.
    - **PRO (Future)**: Includes all Basic features plus Excel/CSV export, advanced statistics, API access, unlimited referrals, custom domain.
- **Automated Billing System**: Configurable due dates and monthly values, automatic verification, automatic blocking of services upon expiration, payment page integration.
- **Automated Payment System** (✅ PRODUCTION READY): 
    - **Mercado Pago Integration**: Full PIX payment processing with QR Code generation via official SDK
    - **Production Credentials**: Configured with live Access Token for real payments
    - **Webhook Integration**: `/api/webhook/mercadopago` endpoint to receive payment notifications
    - **PIX API**: `/api/pagamento/pix/criar` generates QR Code (Base64) and PIX copy-paste code
    - **Payment Verification**: `/api/pagamento/verificar/:paymentId` checks actual payment status with Mercado Pago
    - **Auto-activation**: Automatically unblocks client and extends subscription by 30 days upon payment confirmation
    - **Payment History**: Logs all payments with timestamp in tenants.json (ultimoPagamento field)
    - **Dedicated Payment Page** (`/pagamento.html`): 
        - Separate secure page prevents duplicate payment issues
        - Shows "💳 Pagamento via PIX" with QR Code and copy-paste code
        - Real-time verification polling (3s intervals) checks Mercado Pago payment status
        - **Smart Redirect**: Returns user to original location after payment (admin panel → admin panel, form → form)
        - Auto-redirect to correct page upon payment confirmation
        - Professional RC System branding with blue gradient
    - **Blocked Page** (`/blocked.html`): 
        - Shows "💳 Pagamento Pendente" when status is "bloqueado"
        - "PAGAR AGORA" button redirects to dedicated payment page
        - Prevents inline payment generation to avoid duplicate transactions

### System Design Choices
- **Multi-Tenant System**: Centralized platform managing N clients, each with isolated data and configurations.
- **URL Structure**: Tenant-specific URLs for forms and admin panels (e.g., `/?tenant=SLUG_CLIENTE`, `/admin?tenant=SLUG_CLIENTE`).
- **Middleware**: For verifying account status, expiration dates, and plan-specific features.

## Future Projects

### Sistema de Gestão de Equipes LR Soluções (PLANEJADO)
**Objetivo**: Sistema completo para controle e acompanhamento de equipes de campo em tempo real

**Funcionalidades para EQUIPES (Funcionários):**
- Login individual por equipe (Equipe 1, 2, 3...)
- Registro diário de atividades:
  - Local do serviço (endereço)
  - Tipo de serviço (instalação, manutenção, etc.)
  - Horário início/fim
  - Materiais utilizados
  - Fotos do serviço (antes/depois)
  - Observações
- Localização GPS automática em tempo real
- Check-in/Check-out nos locais de serviço
- Lista de tarefas do dia

**Funcionalidades para GERENTE/DONO:**
- Dashboard completo com:
  - Mapa com localização de todas as equipes em tempo real
  - Relatório de produtividade por equipe
  - Horas trabalhadas por equipe
  - Serviços concluídos vs pendentes
  - Gráficos de desempenho
- Relatórios:
  - Diário (o que cada equipe fez hoje)
  - Semanal (resumo da semana)
  - Mensal (performance do mês)
  - Export para Excel/PDF
- Gestão de tarefas:
  - Criar tarefas para equipes
  - Acompanhar andamento em tempo real
  - Aprovar/reprovar serviços
- Notificações automáticas:
  - Quando equipe finaliza serviço
  - Quando tem atraso
  - Alertas importantes

**Recursos Extras:**
- 📸 Galeria de fotos dos serviços realizados
- 💰 Controle de materiais gastos por equipe
- 📊 Ranking de equipes (gamificação)
- 🔔 Notificações push no celular
- 📱 Interface mobile-friendly (funciona perfeitamente no celular)
- 🗓️ Calendário de serviços agendados
- 🗺️ Integração com Google Maps para rotas

**Arquitetura Planejada:**
- Sistema Multi-Tenant (aproveitando estrutura atual)
- Login hierárquico (Gerente → Supervisor → Equipes)
- Banco de dados: PostgreSQL (para maior escalabilidade)
- Frontend: React ou Vue.js para interface mais dinâmica
- Mobile: Progressive Web App (PWA) para funcionar offline
- Notificações: Firebase Cloud Messaging
- Mapas: Google Maps API para localização em tempo real

**Banco de Dados:**
- Tabela de usuários (equipes + gerentes + supervisores)
- Tabela de serviços (registros diários completos)
- Tabela de localizações (histórico GPS)
- Tabela de materiais (estoque e consumo)
- Tabela de fotos (galeria organizada)
- Tabela de tarefas (agendamento e controle)

**Hosting Futuro:** Sistema planejado para ser hospedado em servidor local (XAMPP) no escritório, com abertura de portas para acesso público e redundância em VPS na nuvem.

---

### Servidor Próprio - Node.js (PLANEJADO FUTURO)
**Objetivo**: Criar pacote completo de instalação para hospedar o sistema atual de indicações em servidor próprio no escritório

**Motivação do Cliente**: 
- Reduzir custos mensais de hospedagem
- Ter controle total sobre a infraestrutura
- Preparar para hospedar múltiplos clientes no futuro
- Aprendizado e autonomia

**O que será entregue**:
- ✅ Sistema completo empacotado (todos os arquivos + dependências)
- ✅ Script de instalação automática (npm install + configuração)
- ✅ Documentação passo a passo detalhada
- ✅ Configuração Node.js + PM2 (manter sistema sempre rodando)
- ✅ Configuração Nginx (gerenciar domínios e SSL)
- ✅ Instruções para configuração de roteador (abertura de portas 80/443)
- ✅ Instruções para configurar DNS dinâmico ou IP fixo
- ✅ Guia de configuração de domínio personalizado
- ✅ Script de backup automático

**Hardware Recomendado**:
- Computador dedicado (sempre ligado 24/7)
- Mínimo: 4GB RAM, processador dual-core
- Sistema operacional: Windows Server ou Linux Ubuntu Server
- Internet estável com boa velocidade de upload

**Software Necessário**:
- Node.js (substitui XAMPP - sistema usa Node.js, não PHP)
- PM2 (process manager - mantém sistema rodando mesmo após reinicialização)
- Nginx (reverse proxy - gerencia domínios e SSL)
- Certbot (SSL gratuito via Let's Encrypt)

**Custos Estimados**:
- Computador: R$ 1.500-3.000 (uma vez)
- Energia 24/7: ~R$ 50-100/mês
- IP fixo (opcional): ~R$ 30-50/mês
- **Total inicial**: ~R$ 1.500-3.000 + R$ 50-150/mês operacional

**Comparação com Replit**:
- Replit atual: $0/mês (créditos Core cobrem Reserved VM de $20)
- Servidor próprio: Investimento inicial + custos operacionais
- Vantagem Replit: Sem manutenção, SSL automático, sempre online
- Vantagem Servidor Próprio: Controle total, escalabilidade ilimitada, hospedar múltiplos clientes

**Status**: ✅ GUIA COMPLETO CRIADO!

**Arquivo HTML:** `/public/guia-instalacao-servidor.html`

**Conteúdo (14 Seções Completas):**
1. ✅ Introdução e Visão Geral
2. ✅ Requisitos de Hardware e Software
3. ✅ Downloads Necessários (Ubuntu, Rufus, PuTTY)
4. ✅ Instalação do Ubuntu Server (muito detalhada com cada passo)
5. ✅ Configuração Inicial do Servidor (SSH, atualizações, firewall)
6. ✅ Instalação do Nextcloud (arquivos locais apenas)
7. ✅ Instalação do Node.js e Ferramentas (Node, PM2, Nginx, PostgreSQL)
8. ✅ Instalação do Sistema de Indicações
9. ✅ Configuração do Nginx (proxy reverso)
10. ✅ Configuração do Roteador (port forwarding 80/443)
11. ✅ Configuração do Domínio (DNS no Hostinger)
12. ✅ Configuração de SSL/HTTPS (Let's Encrypt gratuito)
13. ✅ Manutenção e Backups (comandos PM2, backup automático)
14. ✅ Resolução de Problemas (troubleshooting completo)

**Recursos do Guia:**
- Design profissional responsivo
- Passos numerados com explicações detalhadas
- Caixas coloridas (avisos, sucesso, informações)
- Códigos prontos para copiar/colar
- Placeholders para screenshots
- Diagramas de arquitetura
- Checklists
- Tabelas comparativas
- Índice navegável
- Botão de impressão
- Scroll suave
- Totalmente ilustrativo

**Acesso:** https://lr-solucoes-rcsytems082.replit.app/guia-instalacao-servidor.html

---

### Multi-Environment Deployment Configuration (✅ NEW - October 2025)

**Objetivo**: Permitir deployment flexível do sistema em diferentes ambientes sem modificar código

**Arquivos Criados:**
1. ✅ `.env.example` - Template de variáveis de ambiente
2. ✅ `Dockerfile` - Containerização para Docker
3. ✅ `docker-compose.yml` - Orquestração de containers
4. ✅ `.dockerignore` - Otimização de build Docker
5. ✅ `install.sh` - Script de instalação automatizada
6. ✅ `DEPLOYMENT.md` - Guia completo de deployment (400+ linhas)
7. ✅ `README.md` - Documentação profissional atualizada
8. ✅ `package.json` - Scripts npm para diferentes ambientes

**Ambientes Suportados:**
- ☁️ **Replit** (Cloud) - Atual deployment
- 🌐 **Hostinger** (cPanel/VPS) - Produção web hosting
- 🐳 **Docker** (Container) - Deployment portável
- 🖥️ **Ubuntu Server** (Dedicated/VPS) - Self-hosted
- 💻 **XAMPP/Local** (Development) - Ambiente local

**Scripts NPM Disponíveis:**
```bash
npm start              # Inicia servidor (modo padrão)
npm run dev            # Modo desenvolvimento
npm run prod           # Modo produção
npm run docker:build   # Build Docker image
npm run docker:compose # Inicia com Docker Compose
npm run docker:stop    # Para containers Docker
```

**Configuração de Ambiente:**
- Variáveis de ambiente centralizadas em `.env`
- Detecção automática de ambiente (development/production)
- Secrets gerenciados de forma segura
- Documentação completa de cada método de deployment

**Documentação:**
- `DEPLOYMENT.md` - Guia detalhado com 9 seções principais
- Scripts de instalação automática
- Troubleshooting completo
- Checklist de deployment

**Status**: ✅ Sistema pronto para deployment em qualquer ambiente

---

## External Dependencies
- **Node.js**: Backend runtime environment.
- **Express**: Web framework for Node.js.
- **LowDB**: Lightweight JSON database.
- **Multer**: Middleware for handling `multipart/form-data`.
- **Nanoid**: Small, secure, URL-friendly unique string ID generator.
- **Nodemailer**: Module for sending emails.
- **Google Fonts**: Poppins for typography.
- **Geolocation API**: For capturing user location.
- **WhatsApp API**: For direct message integration.
- **Asaas, Banco Inter, Efí Bank**: Researched payment APIs (PIX, Boleto) for future integration.