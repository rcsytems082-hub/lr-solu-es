# Sistema de Indicações - LR Soluções Elétricas

## Visão Geral
Sistema completo e profissional de indicações para a empresa LR Soluções Elétricas, com design moderno, dinâmico e responsivo nas cores da marca (laranja #F47B20, preto #000000 e amarelo #FFD700).

## Arquitetura do Projeto

### Backend (Node.js + Express)
- **server.js**: Servidor principal com rotas de API
- **LowDB**: Banco de dados JSON leve para armazenamento
- **Multer**: Gerenciamento de upload de arquivos (fotos e faturas)
- **Nanoid**: Geração de IDs únicos para cada indicação
- **Nodemailer**: Envio automático de e-mails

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
- **Comando**: `node server.js`
- **Porta**: 5000
- **Output**: webview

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

### Alterações Recentes
- **09/10/2025**: Sistema criado completo com todas as funcionalidades
- Design moderno nas cores da marca
- Configurações para WhatsApp 5582999193777
- E-mail rcsytems082@gmail.com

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
