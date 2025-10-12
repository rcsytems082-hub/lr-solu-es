# ⚡ Quick Start - RC Systems Multi-Tenant

Guia rápido para começar em **5 minutos**!

---

## 🚀 Opção 1: Replit (Mais Rápido)

### Passo 1: Fork/Import
1. Acesse: https://replit.com
2. Clique em **"Create Repl"** → **"Import from GitHub"**
3. Cole a URL do repositório

### Passo 2: Configurar Secrets
Clique no ícone 🔒 **Secrets** e adicione:

```
MERCADOPAGO_ACCESS_TOKEN = seu_token_aqui
EMAIL_USER = seu_email@gmail.com
EMAIL_PASS = sua_senha_app
SESSION_SECRET = qualquer_texto_seguro_aqui
```

### Passo 3: Deploy
1. Vá em **"Deployments"**
2. Selecione **"Reserved VM"**
3. Clique em **"Deploy"**

✅ **Pronto!** Sistema online em 5 minutos!

---

## 🐳 Opção 2: Docker (Recomendado para Produção)

### Passo 1: Clonar
```bash
git clone [seu-repo]
cd rc-systems-indicacoes
```

### Passo 2: Configurar
```bash
cp .env.example .env
nano .env  # Configure suas credenciais
```

### Passo 3: Iniciar
```bash
docker-compose up -d
```

✅ **Pronto!** Acesse: http://localhost:5000

---

## 💻 Opção 3: Instalação Local

### Passo 1: Executar Script
```bash
chmod +x install.sh
./install.sh
```

### Passo 2: Configurar
```bash
nano .env  # Configure suas credenciais
```

### Passo 3: Iniciar
```bash
npm start
```

✅ **Pronto!** Acesse: http://localhost:5000

---

## 🖥️ Opção 4: Ubuntu Server (VPS/Dedicado)

### Passo 1: Instalar Node.js
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

### Passo 2: Clonar e Configurar
```bash
git clone [seu-repo] /var/www/rc-systems
cd /var/www/rc-systems
npm install
cp .env.example .env
nano .env
```

### Passo 3: Iniciar com PM2
```bash
pm2 start server-multi.js --name rc-systems
pm2 save
pm2 startup
```

✅ **Pronto!** Configure Nginx para proxy reverso (veja DEPLOYMENT.md)

---

## 🔑 Credenciais Necessárias

### Mercado Pago (PIX)
1. Acesse: https://www.mercadopago.com.br/developers
2. Crie aplicação
3. Copie **Access Token**

### Gmail (Email)
1. Acesse: https://myaccount.google.com/security
2. Ative verificação em 2 fatores
3. Gere **senha de app**
4. Use a senha gerada

---

## 📋 Checklist Rápido

- [ ] Node.js 18+ instalado
- [ ] Arquivo `.env` configurado
- [ ] Credenciais Mercado Pago obtidas
- [ ] Senha de app Gmail gerada
- [ ] Servidor iniciado
- [ ] Sistema acessível em http://localhost:5000

---

## 🔗 URLs Importantes

**Formulário:**
```
http://localhost:5000
```

**Admin LR:**
```
http://localhost:5000/admlr
```

**Painel Master:**
```
http://localhost:5000/dev-admin
Usuário: RC-Systems
Senha: @AdmRC-Systems
```

---

## 📚 Documentação Completa

- 📖 [DEPLOYMENT.md](./DEPLOYMENT.md) - Guia completo
- 📖 [README.md](./README.md) - Visão geral
- 📖 [Guia Servidor Dell](./public/guia-instalacao-servidor.html)

---

## 🆘 Problemas Comuns

### Porta 5000 em uso?
```bash
sudo lsof -i :5000
kill -9 [PID]
```

### Email não envia?
- Use **senha de app**, não senha normal
- Verifique `.env`

### Docker não inicia?
```bash
docker-compose logs -f
```

---

## 💡 Dica Final

**Primeiro deployment?** Use **Replit** (mais fácil)  
**Para produção?** Use **Docker** ou **Ubuntu Server**

🎉 **Boa sorte!**
