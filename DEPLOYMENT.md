# 🚀 Guia de Deployment - RC Systems
## Sistema Multi-Tenant de Indicações

Este guia explica como instalar e configurar o sistema em diferentes ambientes.

---

## 📋 Índice

1. [Requisitos](#requisitos)
2. [Variáveis de Ambiente](#variáveis-de-ambiente)
3. [Deployment Local (Desenvolvimento)](#deployment-local)
4. [Deployment Replit](#deployment-replit)
5. [Deployment Hostinger (cPanel)](#deployment-hostinger)
6. [Deployment Docker](#deployment-docker)
7. [Deployment Ubuntu Server](#deployment-ubuntu-server)
8. [SSL/HTTPS](#ssl-https)
9. [Troubleshooting](#troubleshooting)

---

## 📦 Requisitos

### Software Necessário:
- **Node.js** 18+ (recomendado)
- **npm** ou **yarn**
- **Git** (opcional, mas recomendado)

### Portas Necessárias:
- **5000** (porta padrão do sistema)
- **80** (HTTP) e **443** (HTTPS) se usar Nginx

---

## 🔐 Variáveis de Ambiente

### 1. Copiar Arquivo de Exemplo

```bash
cp .env.example .env
```

### 2. Configurar Variáveis

Edite o arquivo `.env` com suas credenciais:

```env
NODE_ENV=production
PORT=5000
HOST=0.0.0.0
SESSION_SECRET=ALTERE_ESTE_SECRET_PARA_ALGO_SEGURO

# Mercado Pago
MERCADOPAGO_ACCESS_TOKEN=seu_token_aqui

# E-mail
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=seu_email@gmail.com
EMAIL_PASS=sua_senha_app

# URL Base
BASE_URL=https://seudominio.com
```

### 3. Obter Credenciais

#### **Mercado Pago:**
1. Acesse: https://www.mercadopago.com.br/developers
2. Crie uma aplicação
3. Copie o Access Token (Produção)

#### **Gmail (App Password):**
1. Acesse: https://myaccount.google.com/security
2. Ative verificação em 2 fatores
3. Gere uma senha de app
4. Use a senha gerada no `.env`

---

## 💻 Deployment Local (Desenvolvimento)

### Instalação:

```bash
# 1. Clonar repositório
git clone https://github.com/seu-usuario/rc-systems-indicacoes.git
cd rc-systems-indicacoes

# 2. Instalar dependências
npm install

# 3. Configurar .env
cp .env.example .env
nano .env  # Editar com suas credenciais

# 4. Iniciar em modo desenvolvimento
npm run dev
```

### Acessar:
- **Formulário:** http://localhost:5000
- **Admin LR:** http://localhost:5000/admlr
- **Painel Master:** http://localhost:5000/dev-admin

---

## ☁️ Deployment Replit

### 1. Importar Projeto

1. Acesse: https://replit.com
2. Clique em **"Create Repl"**
3. Selecione **"Import from GitHub"**
4. Cole a URL do repositório
5. Clique em **"Import"**

### 2. Configurar Secrets

1. Clique no ícone **🔒 Secrets** (cadeado)
2. Adicione as variáveis:
   - `MERCADOPAGO_ACCESS_TOKEN`
   - `EMAIL_USER`
   - `EMAIL_PASS`
   - `SESSION_SECRET`

### 3. Configurar Reserved VM

1. Vá em **Deployments**
2. Selecione **Reserved VM**
3. Configure:
   - **Deployment target:** VM
   - **Run command:** `node server-multi.js`
4. Clique em **Deploy**

### 4. Configurar Domínio Personalizado

1. Em **Deployments**, clique em **Domains**
2. Clique em **"Link domain"**
3. Siga as instruções para configurar DNS

---

## 🌐 Deployment Hostinger (cPanel)

### Pré-requisitos:
- VPS ou Hospedagem com acesso SSH
- Node.js instalado

### 1. Upload de Arquivos

**Via FTP/SFTP:**
```bash
# Comprimir projeto localmente
zip -r sistema.zip . -x "node_modules/*" -x ".git/*"

# Upload via FTP para: /home/usuario/public_html/sistema/
```

**Via Git (Recomendado):**
```bash
# Conectar via SSH
ssh usuario@seudominio.com

# Clonar repositório
cd public_html
git clone https://github.com/seu-usuario/rc-systems-indicacoes.git sistema
cd sistema
```

### 2. Instalar Dependências

```bash
npm install --production
```

### 3. Configurar .env

```bash
cp .env.example .env
nano .env
# Configure as variáveis
```

### 4. Configurar PM2 (Process Manager)

```bash
# Instalar PM2 globalmente
npm install -g pm2

# Iniciar aplicação
pm2 start server-multi.js --name "rc-systems"

# Salvar configuração
pm2 save

# Auto-start no boot
pm2 startup
```

### 5. Configurar Nginx (Reverse Proxy)

Edite o arquivo Nginx:
```bash
sudo nano /etc/nginx/sites-available/seudominio
```

Cole esta configuração:
```nginx
server {
    listen 80;
    server_name seudominio.com www.seudominio.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Ativar e reiniciar:
```bash
sudo ln -s /etc/nginx/sites-available/seudominio /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## 🐳 Deployment Docker

### 1. Build da Imagem

```bash
docker build -t rc-systems-indicacoes .
```

### 2. Rodar Container

**Com .env file:**
```bash
docker run -d \
  --name rc-systems \
  -p 5000:5000 \
  --env-file .env \
  -v $(pwd)/data:/usr/src/app/data \
  -v $(pwd)/public/uploads:/usr/src/app/public/uploads \
  rc-systems-indicacoes
```

**Ou usando Docker Compose (Recomendado):**

```bash
# Iniciar
docker-compose up -d

# Ver logs
docker-compose logs -f

# Parar
docker-compose down

# Reiniciar
docker-compose restart
```

### 3. Gerenciar Container

```bash
# Ver logs
docker logs rc-systems -f

# Reiniciar
docker restart rc-systems

# Parar
docker stop rc-systems

# Remover
docker rm rc-systems
```

---

## 🖥️ Deployment Ubuntu Server

### 1. Preparar Servidor

```bash
# Atualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Instalar Nginx
sudo apt install -y nginx

# Instalar PM2
sudo npm install -g pm2
```

### 2. Clonar Projeto

```bash
# Criar diretório
sudo mkdir -p /var/www/apps
sudo chown -R $USER:$USER /var/www/apps

# Clonar
cd /var/www/apps
git clone https://github.com/seu-usuario/rc-systems-indicacoes.git
cd rc-systems-indicacoes
```

### 3. Instalar e Configurar

```bash
# Instalar dependências
npm install --production

# Configurar .env
cp .env.example .env
nano .env
```

### 4. Iniciar com PM2

```bash
# Iniciar
pm2 start server-multi.js --name "rc-systems"

# Auto-start
pm2 startup
pm2 save

# Verificar
pm2 list
pm2 logs rc-systems
```

### 5. Configurar Nginx

```bash
sudo nano /etc/nginx/sites-available/rc-systems
```

Cole a configuração (mesma do Hostinger acima).

Ativar:
```bash
sudo ln -s /etc/nginx/sites-available/rc-systems /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 6. Configurar Firewall

```bash
sudo ufw allow 22    # SSH
sudo ufw allow 80    # HTTP
sudo ufw allow 443   # HTTPS
sudo ufw enable
```

---

## 🔒 SSL/HTTPS (Certbot - Let's Encrypt)

### 1. Instalar Certbot

```bash
sudo apt install -y certbot python3-certbot-nginx
```

### 2. Obter Certificado

```bash
sudo certbot --nginx -d seudominio.com -d www.seudominio.com
```

### 3. Configurar Auto-Renovação

```bash
# Testar renovação
sudo certbot renew --dry-run

# Configurar cron (automático)
sudo systemctl enable certbot.timer
```

### 4. Verificar

Acesse: **https://seudominio.com**

Deve aparecer o cadeado 🔒

---

## 🛠️ Troubleshooting

### Problema: Porta 5000 em uso

```bash
# Ver processo usando porta 5000
sudo lsof -i :5000

# Matar processo
kill -9 [PID]
```

### Problema: PM2 não inicia

```bash
# Ver logs de erro
pm2 logs rc-systems --err --lines 50

# Reiniciar
pm2 restart rc-systems

# Deletar e recriar
pm2 delete rc-systems
pm2 start server-multi.js --name "rc-systems"
```

### Problema: Nginx erro 502 Bad Gateway

```bash
# Verificar se Node.js está rodando
pm2 list

# Ver logs do Nginx
sudo tail -f /var/log/nginx/error.log

# Reiniciar Nginx
sudo systemctl restart nginx
```

### Problema: Uploads não funcionam

```bash
# Verificar permissões
ls -la public/uploads

# Corrigir permissões
sudo chown -R www-data:www-data public/uploads
sudo chmod -R 755 public/uploads
```

### Problema: Email não envia

1. Verifique credenciais no `.env`
2. Use App Password (não senha normal)
3. Verifique logs: `pm2 logs rc-systems`

---

## 📊 Monitoramento

### PM2 Monitor

```bash
pm2 monit
```

### Logs em Tempo Real

```bash
pm2 logs rc-systems --lines 100
```

### Uso de Recursos

```bash
# CPU e RAM
pm2 list

# Disco
df -h
```

---

## 🔄 Atualização do Sistema

### Via Git

```bash
cd /var/www/apps/rc-systems-indicacoes

# Backup
tar -czf ../backup-$(date +%Y%m%d).tar.gz .

# Atualizar
git pull origin main

# Reinstalar dependências (se necessário)
npm install

# Reiniciar
pm2 restart rc-systems
```

### Manual (FTP)

1. Faça backup da pasta atual
2. Upload dos novos arquivos
3. `npm install`
4. `pm2 restart rc-systems`

---

## 📝 Checklist de Deployment

- [ ] Node.js 18+ instalado
- [ ] Arquivo `.env` configurado
- [ ] Dependências instaladas (`npm install`)
- [ ] PM2 configurado e rodando
- [ ] Nginx configurado (reverse proxy)
- [ ] SSL/HTTPS ativo (Certbot)
- [ ] Firewall configurado
- [ ] Backup automático configurado
- [ ] Domínio DNS apontando corretamente

---

## 🆘 Suporte

**Desenvolvido por:** RC Systems  
**Contato:** [seu-email@example.com]  
**Documentação:** https://github.com/seu-usuario/rc-systems-indicacoes

---

## 📄 Licença

ISC License - © 2025 RC Systems
