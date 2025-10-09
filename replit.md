# Sistema de Indicações - LR Soluções Elétricas

## Visão Geral
**Plataforma SaaS Multi-Tenant** de sistemas de indicações profissionais. Permite gerenciar múltiplos clientes com diferentes planos de assinatura (Básico/PRO). Sistema base desenvolvido para LR Soluções Elétricas, agora escalável para múltiplas empresas.

## 🚀 NOVA ARQUITETURA MULTI-TENANT

### Sistema Multi-Cliente
- **1 plataforma** gerencia N clientes
- Cada cliente tem seu próprio sistema isolado
- Planos de assinatura: Básico e PRO
- Controle centralizado via Painel Master

### Backend (Node.js + Express)
- **server-multi.js**: Servidor multi-tenant principal ⚡
- **middleware/tenantMiddleware.js**: Sistema de verificação de planos e features
- **tenants.json**: Banco de dados de clientes/empresas
- **data/indicacoes.json**: Banco de indicações (isolado por tenant)
- **LowDB**: Banco de dados JSON leve
- **Multer**: Upload de arquivos com estrutura multi-tenant
- **Nanoid**: Geração de IDs únicos
- **Nodemailer**: E-mails personalizados por cliente

### Frontend (HTML5 + CSS3 + JavaScript Vanilla)
- **index.html**: Interface do formulário
- **style.css**: Design moderno com animações e responsividade
- **script.js**: Validações, máscaras e captura de dados

### Funcionalidades Implementadas

#### 1. Formulário Completo
- **Dados do Indicador**: Nome, telefone, e-mail (opcional)
- **Dados do Cliente**: Nome, telefone, e-mail, CPF/CNPJ, tipo de telhado, observações
- **Validações**: Campos obrigatórios com feedback visual
- **Máscaras Automáticas**: Telefone e CPF/CNPJ formatados automaticamente

#### 2. Upload de Arquivos
- **Fotos**: Múltiplas fotos com suporte a captura via câmera do celular
- **Fatura de Energia**: Upload de imagem ou PDF
- **Limite**: 10MB por arquivo
- **Organização**: Arquivos salvos em `/uploads/<id_indicacao>/`

#### 3. Captura Automática
- **Geolocalização**: Latitude e longitude via Geolocation API
- **Parâmetros UTM**: Source, medium e campaign da URL
- **Timestamp**: Data e hora do envio

#### 4. Envio de Indicações
- **WhatsApp**: Abre automaticamente wa.me com mensagem formatada
- **E-mail**: Envia via Nodemailer para o e-mail configurado
- **Opção de Envio**: WhatsApp, E-mail ou Ambos

#### 5. Mensagem Formatada
Inclui todos os dados:
- Informações do indicador e cliente
- Tipo de telhado e observações
- Links das fotos e fatura hospedadas
- Link do Google Maps com localização
- Parâmetros UTM (origem da indicação)

### Design e UX

#### Cores da Marca
```css
--laranja: #F47B20 (cor principal)
--preto: #000000 (texto e contraste)
--amarelo: #FFD700 (destaques e gradientes)
```

#### Características Visuais
- Gradiente suave laranja → amarelo no fundo
- Logo centralizada com sombra e efeito hover
- Cartões brancos com sombra para formulários
- Animações suaves de entrada (fadeIn, fadeInUp, fadeInDown)
- Efeitos hover nos botões
- Modal de sucesso com ícone animado
- 100% responsivo (mobile-first)

#### Tipografia
- Fonte: Poppins (Google Fonts)
- Pesos: 300, 400, 500, 600, 700

### Configuração

#### Variáveis Principais (server.js)
```javascript
const WHATSAPP_NUMBER = '5582999193777';
const EMAIL_DESTINO = 'rcsytems082@gmail.com';
const EMAIL_CONFIG = {
  service: 'gmail',
  auth: {
    user: 'rcsytems082@gmail.com',
    pass: process.env.EMAIL_PASSWORD
  }
};
const NOME_EMPRESA = 'LR Soluções Elétricas';
```

#### Secrets do Replit
- `EMAIL_PASSWORD`: Senha de aplicativo do Gmail
  - Gerar em: https://myaccount.google.com/apppasswords

### Estrutura de Dados

#### Indicação (db.json)
```json
{
  "id": "ID_único",
  "timestamp": "ISO_8601",
  "indicador": {
    "nome": "string",
    "telefone": "string",
    "email": "string"
  },
  "cliente": {
    "nome": "string",
    "telefone": "string",
    "email": "string",
    "cpfCnpj": "string",
    "tipoTelhado": "string",
    "observacoes": "string"
  },
  "localizacao": {
    "latitude": "float",
    "longitude": "float"
  },
  "utm": {
    "source": "string",
    "medium": "string",
    "campaign": "string"
  },
  "arquivos": {
    "fotos": ["url1", "url2"],
    "fatura": "url"
  }
}
```

### Rotas da API

#### POST /api/indicacao
- Recebe FormData com campos e arquivos
- Salva arquivos em `/uploads/<id>/`
- Registra no db.json
- Retorna ID, mensagem e URL do WhatsApp

#### POST /api/enviar-email
- Recebe mensagem e ID da indicação
- Envia e-mail via Nodemailer
- Retorna sucesso/erro

### Workflow
- **Nome**: Server
- **Comando**: `node server-multi.js` ⚡
- **Porta**: 5000
- **Output**: webview

## 🎯 PLANOS E FUNCIONALIDADES

### Plano BÁSICO (R$ 49-99/mês)
- ✅ Formulário de indicações
- ✅ WhatsApp + E-mail
- ✅ Upload de fotos
- ❌ Painel Admin
- ❌ Exportação Excel
- ❌ Estatísticas
- ❌ API
- 📊 Limite: 100 indicações/mês

### Plano PRO (R$ 149-199/mês)
- ✅ Tudo do Básico
- ✅ **Painel Admin completo**
- ✅ **Exportação Excel/CSV**
- ✅ **Estatísticas avançadas**
- ✅ **API para integrações**
- ✅ **Indicações ilimitadas**
- ✅ Domínio personalizado (futuro)

## 🛠️ PAINEL MASTER - DEVELOPER ADMIN

### Acesso: `/dev-admin`
**Seu painel de controle centralizado!**

### Funcionalidades:
- 📊 **Dashboard Geral**: Estatísticas de todos os clientes
  - Total de clientes cadastrados
  - Clientes ativos vs inativos
  - Distribuição de planos (PRO vs Básico)
  - Total de indicações da plataforma
  
- ➕ **Adicionar Novos Clientes**:
  - Nome da empresa
  - WhatsApp
  - E-mail
  - Plano (Básico/PRO)
  - Geração automática de slug único
  
- 🔧 **Controles por Cliente**:
  - 📊 Ver Admin do cliente
  - 📝 Ver Formulário do cliente
  - ✅ Ativar / ⏸️ Desativar
  - 🔒 Bloquear conta
  - 🔄 Mudar plano (Básico ↔ PRO)
  
- 📈 **Informações em Tempo Real**:
  - Status da conta (Ativo/Inativo/Bloqueado)
  - Plano atual
  - Total de indicações
  - Data de expiração
  - WhatsApp e e-mail

## 🔐 SISTEMA DE ACESSO MULTI-TENANT

### URLs por Cliente:
```
Formulário: /?tenant=SLUG_CLIENTE
Admin: /admin?tenant=SLUG_CLIENTE
```

**Exemplo - LR Soluções:**
- Formulário: `/?tenant=lr-solucoes`
- Admin: `/admin?tenant=lr-solucoes`

**Padrão (sem tenant=):** usa `lr-solucoes`

### Comandos

#### Instalação
```bash
npm install
```

#### Execução
```bash
npm start
# ou
node server.js
```

### Estrutura de Arquivos Multi-Tenant
```
/
├── server-multi.js           # Servidor principal multi-tenant
├── tenants.json              # DB de clientes/empresas
├── migrate-to-multi-tenant.js # Script de migração
├── middleware/
│   └── tenantMiddleware.js   # Verificação de planos
├── data/
│   └── indicacoes.json       # DB de indicações
├── public/
│   ├── uploads/
│   │   └── [slug-cliente]/   # Arquivos por cliente
│   ├── dev-admin.html        # Painel Master
│   ├── dev-admin-script.js
│   └── ...
└── db.backup.*.json          # Backups automáticos
```

### Clientes Cadastrados

#### 1. LR Soluções Elétricas
- **ID**: `lr-solucoes`
- **Plano**: PRO
- **Status**: Ativo
- **WhatsApp**: 5582999193777
- **E-mail**: rcsytems082@gmail.com
- **Indicações**: 12 migradas com sucesso
- **Expira**: 09/10/2026

### Como Adicionar Novo Cliente

1. Acesse `/dev-admin`
2. Clique em "➕ Adicionar Novo Cliente"
3. Preencha os dados
4. Escolha o plano (Básico/PRO)
5. Sistema gera slug automaticamente
6. Cliente criado e ativo!

### Middleware de Verificação

**Automático em todas as rotas protegidas:**
- ✅ Verifica status da conta (ativo/inativo/bloqueado)
- ✅ Valida data de expiração
- ✅ Confirma features do plano
- ❌ Bloqueia acesso não autorizado com mensagem clara

### Alterações Recentes
- **09/10/2025 - 14:25**: 🔒 **SISTEMA DE BLOQUEIO COMPLETO IMPLEMENTADO!**
  - Página de conta desativada (blocked.html) criada
  - Contatos RC System integrados: WhatsApp (82) 99919-3777 e Instagram @rc_system082
  - Ao desativar cliente, bloqueia automaticamente:
    - ❌ Formulário de indicações
    - ❌ Painel admin
  - Mensagens personalizadas por tipo de bloqueio:
    - 🔒 Conta Desativada
    - 🚫 Conta Bloqueada
    - ⏰ Assinatura Expirada
    - ❌ Empresa Não Encontrada
  - Botões diretos para WhatsApp e Instagram
  - Design premium com cores RC System
  - ID do cliente enviado automaticamente no WhatsApp
- **09/10/2025 - 14:10**: 🎨 **LOGO RC SYSTEM COM DESTAQUE PREMIUM!**
  - Logo com fundo branco destacado
  - Borda gradiente vermelho → dourado (premium)
  - Sombra e efeito hover elegante
  - Logo maior (60px) para melhor visibilidade
  - Contraste perfeito contra o fundo azul
- **09/10/2025 - 14:05**: 🎨 **PAINEL RC SYSTEM PERSONALIZADO!**
  - Logo da RC System integrada ao painel master
  - Design redesenhado com identidade visual RC System
  - Paleta de cores: Azul #1e5a8e, Vermelho #ff5757, Dourado #d4af37
  - Gradientes e efeitos modernos aplicados
  - Interface profissional e elegante
- **09/10/2025 - 14:00**: 🔒 **SISTEMA DE RESTRIÇÕES CORRIGIDO!**
  - Plano Básico agora é bloqueado do painel admin
  - Sistema de desativação funcionando corretamente
  - Verificação de status e expiração implementada
  - Mensagens claras de bloqueio para usuários
  - Pesquisa de APIs de pagamento brasileiras concluída
- **09/10/2025 - 13:45**: 🚀 **SISTEMA MULTI-TENANT IMPLEMENTADO!**
  - Arquitetura SaaS completa
  - Painel Master Developer (/dev-admin)
  - Sistema de planos Básico/PRO
  - Middleware de verificação
  - 12 indicações migradas com sucesso
  - LR Soluções Elétricas rodando no novo sistema
- **09/10/2025 - 13:12**: Painel Admin + Exportação Excel
- **09/10/2025 - 10:00**: Sistema criado completo

## 🎨 BRANDING RC SYSTEM

### Identidade Visual
- **Logo**: `/public/logo-rc-system.png`
- **Cores principais**:
  - Azul RC: #1e5a8e (principal, confiança)
  - Vermelho RC: #ff5757 (destaque, crescimento)
  - Dourado RC: #d4af37 (premium, valor)
  - Azul Escuro: #0f3554 (profundidade)
  - Cinza Escuro: #2c3e50 (texto)

### Elementos de Design
- Gradientes modernos azul → azul escuro
- Cards com bordas coloridas (vermelho/azul)
- Badges com gradiente dourado para plano PRO
- Efeitos hover e animações suaves
- Layout responsivo mobile-first

## 💳 SISTEMA DE PAGAMENTOS (Próxima Fase)

### APIs Brasileiras Pesquisadas - PIX e Boleto

#### 🥇 **ASAAS** (Recomendado para Começar)
- ✅ **Conta 100% GRATUITA** para criar
- ✅ **Sem mensalidade fixa**
- ✅ API completa: PIX + Boleto + Cartão
- ✅ Cobrança automática e recorrente
- ✅ Webhook para notificações
- ✅ Documentação em português
- 💰 **Custos**: Apenas taxa por transação
- 🔗 **Site**: https://www.asaas.com

#### 🥈 **BANCO INTER**
- ✅ Conta PJ 100% gratuita e digital
- ✅ API completa de PIX e Boleto
- ✅ Portal do desenvolvedor robusto
- ✅ Integração rápida (15 dias)
- 💰 **Custos**: Tarifas por transação
- 🔗 **Site**: https://developers.inter.co

#### 🥉 **EFÍ BANK** (ex-Gerencianet)
- ✅ Nota A do Banco Central
- ✅ PIX + Boleto híbrido (Bolix®)
- ✅ Split de pagamentos
- ✅ API robusta e completa
- 💰 **Custos**: Consultar comercial
- 🔗 **Site**: https://sejaefi.com.br

### Funcionalidades a Implementar

#### 📊 **Painel de Cobranças** (no /dev-admin)
1. Botão "💸 Gerar Cobrança"
2. Selecionar cliente e plano
3. Sistema gera automaticamente:
   - QR Code PIX (Copia e Cola)
   - Link do Boleto
   - Envia por e-mail para cliente
   
#### 🔄 **Automação de Pagamentos**
- Webhook recebe confirmação de pagamento
- Sistema ativa/renova automaticamente
- Gera próxima cobrança no mês seguinte
- Mudança de plano atualiza valor automaticamente
- Notificação 7 dias antes do vencimento

#### 📧 **E-mails Automáticos**
- Cobrança gerada (com PIX e Boleto)
- Lembrete 7 dias antes
- Lembrete 1 dia antes
- Confirmação de pagamento
- Aviso de atraso

### Próximas Implementações
- **Escolher API**: Asaas, Banco Inter ou Efí Bank
- **Integração Completa**: PIX + Boleto no dev-admin
- **Automação**: Webhooks e renovação automática
- **Notificações**: E-mails e avisos de vencimento

### Preferências do Usuário
- Interface em Português (PT-BR)
- Design inspirado em landing pages modernas
- Foco em usabilidade mobile
- Cores vibrantes da marca LR Soluções Elétricas

### Funcionalidades Adicionais Implementadas

#### Painel Administrativo (/admin)
- **URL**: `/admin`
- **Estatísticas em tempo real**: Total de indicações, fotos, indicações do dia, com localização
- **Listagem completa**: Todas as indicações com dados do indicador e cliente
- **Visualização de fotos**: Thumbnails clicáveis que abrem em nova aba
- **Filtros**: Por nome (indicador/cliente) e tipo de telhado
- **Ações rápidas**: WhatsApp direto com cliente, ver localização no Google Maps
- **Design responsivo**: Funciona perfeitamente em mobile e desktop

#### Exportação de Relatórios
- **Formato**: CSV (compatível com Excel)
- **Botão**: "Exportar Excel" no painel admin
- **Dados exportados**: Todos os campos das indicações
- **Codificação**: UTF-8 com BOM para Excel reconhecer acentos

### Próximas Melhorias Sugeridas
- Sistema de autenticação para proteger /admin
- Notificações push para novas indicações
- Integração com CRM
