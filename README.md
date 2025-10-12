# 🚀 Sistema Multi-Tenant de Indicações - RC Systems

Sistema profissional de gestão de indicações com arquitetura multi-tenant, desenvolvido para **LR Soluções Elétricas** e escalável para múltiplos clientes.

![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)
![License](https://img.shields.io/badge/license-ISC-blue.svg)
![Status](https://img.shields.io/badge/status-production-success.svg)

---

## 📋 Índice

- [Sobre](#sobre)
- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Instalação](#instalação)
- [Configuração](#configuração)
- [Deployment](#deployment)
- [Uso](#uso)
- [Suporte](#suporte)

---

## 📖 Sobre

Sistema SaaS multi-tenant para gerenciamento de programas de indicação profissional. Oferece:

- ✅ **Multi-Tenant**: Gerenciar múltiplos clientes em uma única plataforma
- ✅ **Planos Flexíveis**: Basic e PRO com recursos personalizados
- ✅ **Pagamento Automático**: Integração com Mercado Pago (PIX)
- ✅ **Notificações**: E-mail automático para indicadores e admins
- ✅ **Gestão Completa**: Upload de fotos, geolocalização, estatísticas em tempo real

---

## ⚡ Funcionalidades

### 👤 **Para Indicadores (Usuários Finais)**
- Formulário responsivo para indicação de clientes
- Upload de fotos categorizadas (6 tipos + conta de luz)
- Captura automática de localização GPS
- Notificações por e-mail (confirmação e status)
- Envio automático para WhatsApp

### 🔧 **Painel Admin (Por Tenant)**
- Dashboard com estatísticas em tempo real
- Visualização de todas indicações
- Galeria de fotos organizada por categoria
- Filtros e busca avançada
- Registro de atendimento
- Integração WhatsApp e Google Maps

### 👨‍💼 **Painel Master (RC Systems)**
- Gerenciamento de todos os tenants
- Criação e configuração de clientes
- Sistema de cobrança automática
- Bloqueio/ativação de contas
- Logs completos do sistema
- Estatísticas globais

### 💳 **Sistema de Pagamento**
- Integração Mercado Pago (PIX)
- QR Code dinâmico
- Verificação automática de pagamento
- Desbloqueio automático após confirmação
- Histórico de transações

---

## 🛠️ Tecnologias

**Backend:**
- Node.js 18+
- Express.js
- LowDB (JSON Database)
- Multer (Upload de arquivos)
- Nodemailer (E-mail)
- Mercado Pago SDK

**Frontend:**
- HTML5 / CSS3
- JavaScript Vanilla
- Design Responsivo
- Animações CSS

**Deployment:**
- Docker / Docker Compose
- PM2 (Process Manager)
- Nginx (Reverse Proxy)
- Let's Encrypt (SSL)

---

## 📦 Instalação

### Instalação Rápida (Script Automático)

```bash
# 1. Clonar repositório
git clone https://github.com/seu-usuario/rc-systems-indicacoes.git
cd rc-systems-indicacoes

# 2. Executar instalação
chmod +x install.sh
./install.sh

# 3. Configurar .env
nano .env

# 4. Iniciar
npm start
```

### Instalação Manual

```bash
# 1. Clonar repositório
git clone https://github.com/seu-usuario/rc-systems-indicacoes.git
cd rc-systems-indicacoes

# 2. Instalar dependências
npm install

# 3. Criar diretórios
mkdir -p public/uploads data

# 4. Configurar ambiente
cp .env.example .env
nano .env

# 5. Iniciar
npm start
```

---

## ⚙️ Configuração

### Variáveis de Ambiente (.env)

```env
# Ambiente
NODE_ENV=production
PORT=5000
HOST=0.0.0.0

# Segurança
SESSION_SECRET=seu_secret_seguro_aqui

# Mercado Pago
MERCADOPAGO_ACCESS_TOKEN=seu_access_token

# E-mail
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=seu_email@gmail.com
EMAIL_PASS=sua_senha_app

# URL Base
BASE_URL=https://seudominio.com

# Credenciais Master
MASTER_USERNAME=RC-Systems
MASTER_PASSWORD=@AdmRC-Systems
```

### Obter Credenciais

**Mercado Pago:**
1. Acesse: https://www.mercadopago.com.br/developers
2. Crie uma aplicação
3. Copie o Access Token

**Gmail App Password:**
1. Acesse: https://myaccount.google.com/security
2. Ative verificação em 2 fatores
3. Gere senha de app
4. Use no `.env`

---

## 🚀 Deployment

### Opções de Deployment Disponíveis

| Ambiente | Recomendado Para | Dificuldade |
|----------|------------------|-------------|
| **☁️ Replit** | Desenvolvimento rápido, protótipos | Fácil |
| **🌐 Hostinger (cPanel)** | Produção, sites comerciais | Média |
| **🐳 Docker** | Qualquer servidor, escalável | Média |
| **🖥️ Ubuntu Server** | Servidores dedicados/VPS | Avançada |
| **💻 XAMPP/Local** | Desenvolvimento local | Fácil |

### Guia Completo de Deployment

📚 **Consulte:** [DEPLOYMENT.md](./DEPLOYMENT.md)

Documentação detalhada com instruções passo a passo para cada ambiente.

### Quick Start - Deployment com Docker

```bash
# 1. Configurar .env
cp .env.example .env
nano .env

# 2. Iniciar com Docker Compose
docker-compose up -d

# 3. Ver logs
docker-compose logs -f

# 4. Parar
docker-compose down
```

### Quick Start - Deployment Ubuntu Server

```bash
# 1. Instalar Node.js e PM2
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2

# 2. Clonar e configurar
git clone [seu-repo] /var/www/rc-systems
cd /var/www/rc-systems
npm install
cp .env.example .env
nano .env

# 3. Iniciar com PM2
pm2 start server-multi.js --name "rc-systems"
pm2 save
pm2 startup
```

---

## 💡 Uso

### Scripts NPM Disponíveis

```bash
# Desenvolvimento
npm run dev              # Inicia em modo desenvolvimento

# Produção
npm run prod            # Inicia em modo produção
npm start               # Inicia (modo padrão)

# Docker
npm run docker:build    # Constrói imagem Docker
npm run docker:compose  # Inicia com Docker Compose
npm run docker:stop     # Para containers Docker
```

### URLs de Acesso

**Ambiente Local (Desenvolvimento):**
```
Formulário:     http://localhost:5000
Admin LR:       http://localhost:5000/admlr
Painel Master:  http://localhost:5000/dev-admin
```

**Produção (com domínio configurado):**
```
Formulário:     https://seudominio.com
Admin LR:       https://seudominio.com/admlr
Painel Master:  https://seudominio.com/dev-admin
```

### Credenciais Padrão

**Painel Master (RC Systems):**
- 👤 Usuário: `RC-Systems`
- 🔒 Senha: `@AdmRC-Systems`

**Painel Admin LR (Exemplo):**
- 👤 Usuário: `equipedevendaslr`
- 🔒 Senha: `admlrrc`

⚠️ **Importante:** Altere as credenciais padrão em produção!

---

## 📊 Estrutura do Projeto

```
rc-systems-indicacoes/
├── 📁 public/                    # Arquivos públicos estáticos
│   ├── index.html               # Formulário de indicação
│   ├── admin.html               # Painel admin (tenant)
│   ├── dev-admin.html           # Painel master (RC Systems)
│   ├── login.html               # Página de login admin
│   ├── blocked.html             # Página de conta bloqueada
│   ├── pagamento.html           # Página de pagamento PIX
│   ├── style.css                # Estilos globais
│   ├── admin-script.js          # Scripts admin tenant
│   ├── dev-admin-script.js      # Scripts painel master
│   └── 📁 uploads/              # Arquivos enviados por usuários
│
├── 📁 middleware/
│   └── tenantMiddleware.js      # Middleware multi-tenant
│
├── 📁 data/                      # Banco de dados (LowDB JSON)
│   ├── tenants.json             # Dados dos tenants
│   ├── indicacoes.json          # Indicações cadastradas
│   └── logs.json                # Logs do sistema
│
├── 📄 server-multi.js            # Servidor principal Node.js
├── 📄 package.json               # Dependências npm
├── 📄 Dockerfile                 # Imagem Docker
├── 📄 docker-compose.yml         # Orquestração Docker
├── 📄 .env.example               # Exemplo de variáveis de ambiente
├── 📄 install.sh                 # Script de instalação automática
├── 📄 DEPLOYMENT.md              # Guia completo de deployment
└── 📄 README.md                  # Este arquivo
```

---

## 🔒 Segurança

- ✅ **Autenticação**: Sistema de sessões com express-session
- ✅ **Secrets**: Variáveis de ambiente para credenciais sensíveis
- ✅ **Validação**: Validação de dados no backend
- ✅ **Proteção**: Proteção contra injeção (LowDB seguro)
- ✅ **HTTPS**: SSL obrigatório em produção
- ✅ **Cookies**: HttpOnly e Secure flags ativados

### Checklist de Segurança Produção

- [ ] Alterar `SESSION_SECRET` para valor único e seguro
- [ ] Usar HTTPS (SSL) via Let's Encrypt ou similar
- [ ] Configurar `secure: true` nos cookies de sessão
- [ ] Alterar credenciais padrão de admin
- [ ] Configurar firewall (UFW, iptables)
- [ ] Implementar rate limiting (recomendado)
- [ ] Configurar backups automáticos

---

## 🐛 Troubleshooting

### Problema: Porta 5000 já está em uso

```bash
# Ver processo usando porta 5000
sudo lsof -i :5000

# Matar processo
kill -9 [PID]

# Ou mudar porta no .env
PORT=3000
```

### Problema: Uploads não funcionam

```bash
# Verificar permissões
ls -la public/uploads

# Corrigir permissões
sudo chown -R www-data:www-data public/uploads
sudo chmod -R 755 public/uploads
```

### Problema: Emails não enviam

1. ✅ Verificar credenciais no `.env`
2. ✅ Usar **App Password** (não senha normal do Gmail)
3. ✅ Verificar logs: `pm2 logs rc-systems` ou `docker-compose logs`
4. ✅ Testar com outro provedor SMTP

### Problema: Docker não inicia

```bash
# Ver logs detalhados
docker-compose logs -f

# Reconstruir imagem
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

**Mais soluções:** [DEPLOYMENT.md - Troubleshooting](./DEPLOYMENT.md#troubleshooting)

---

## 📈 Roadmap Futuro

- [ ] Migração para TypeScript
- [ ] API REST completa com documentação Swagger
- [ ] Dashboard analytics avançado (gráficos, relatórios)
- [ ] Aplicativo mobile (React Native / Flutter)
- [ ] Integração com mais gateways de pagamento
- [ ] Sistema de notificações push (PWA)
- [ ] Multi-idioma (i18n)
- [ ] Tema escuro (dark mode)
- [ ] Exportação de dados (Excel, PDF)
- [ ] Sistema de gestão de equipes (planejado)

---

## 🤝 Contribuindo

Contribuições são bem-vindas! Para contribuir:

1. **Fork** o projeto
2. **Crie** uma branch: `git checkout -b feature/nova-funcionalidade`
3. **Commit** suas mudanças: `git commit -m 'Add: nova funcionalidade X'`
4. **Push** para a branch: `git push origin feature/nova-funcionalidade`
5. **Abra** um Pull Request

### Padrão de Commits

- `Add:` Nova funcionalidade
- `Fix:` Correção de bug
- `Update:` Atualização de funcionalidade existente
- `Remove:` Remoção de código/feature
- `Docs:` Apenas documentação

---

## 📄 Licença

**ISC License** - © 2025 RC Systems

---

## 👨‍💻 Desenvolvedor

**RC Systems**  
Sistema desenvolvido para **LR Soluções Elétricas**

📧 **Email:** [seu-email@example.com]  
🌐 **Website:** [https://rcsystems.com.br]  
💼 **LinkedIn:** [linkedin.com/company/rc-systems]

---

## 🙏 Agradecimentos

- **LR Soluções Elétricas** - Cliente pioneiro do sistema
- **Comunidade Node.js** - Ferramentas e recursos incríveis
- **Mercado Pago Developers** - Documentação excelente
- **Replit** - Plataforma de desenvolvimento rápida

---

## 📚 Documentação Adicional

- 📖 [Guia Completo de Deployment](./DEPLOYMENT.md)
- 📖 [Guia de Instalação Servidor Dell](./public/guia-instalacao-servidor.html)
- 📖 [Configuração Multi-Tenant](./middleware/tenantMiddleware.js)

---

## 💬 FAQ

**P: O sistema funciona offline?**  
R: Não, requer conexão com internet para envio de e-mails e pagamentos.

**P: Posso usar outro banco de dados além do LowDB?**  
R: Sim, você pode migrar para MongoDB, PostgreSQL, etc. com algumas adaptações.

**P: Suporta quantos tenants simultâneos?**  
R: Ilimitado, depende apenas dos recursos do servidor.

**P: Preciso de conhecimento técnico para instalar?**  
R: Básico em Node.js e terminal. O guia [DEPLOYMENT.md](./DEPLOYMENT.md) tem instruções detalhadas.

---

⭐ **Se este projeto foi útil, considere dar uma estrela no GitHub!** ⭐

---

**Última atualização:** Outubro 2025  
**Versão:** 1.0.0  
**Status:** ✅ Produção
