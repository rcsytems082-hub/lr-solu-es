# 🚀 Deploy Rápido - VPS Hostinger (Ubuntu 22.04)

## ✅ Sistema de Indicações - RC Systems

Este guia é específico para deploy no **VPS Hostinger Ubuntu 22.04**.

---

## 📋 **PRÉ-REQUISITOS**

- VPS Hostinger Ubuntu 22.04 contratado
- Acesso SSH root ou sudo
- Domínio configurado (DNS apontando para IP do VPS)

---

## 🚀 **INSTALAÇÃO AUTOMÁTICA (Recomendado)**

### **Opção 1: Script Automático com Git**

Conecte via SSH e execute:

```bash
ssh root@SEU_IP_VPS

# Criar diretório e baixar script
mkdir -p /var/www/apps
cd /var/www/apps
curl -fsSL https://raw.githubusercontent.com/seu-usuario/rc-systems/main/install-vps.sh -o install-vps.sh

# Executar script (escolha opção 1 para clonar do Git)
bash install-vps.sh
```

### **Opção 2: Upload Manual + Script**

Se preferir fazer upload via FTP/SFTP:

```bash
# 1. Faça upload dos arquivos para: /var/www/apps/indicacoes

# 2. Conecte via SSH e execute:
ssh root@SEU_IP_VPS
cd /var/www/apps
bash indicacoes/install-vps.sh  # Escolha opção 2
```

O script irá:
- ✅ Instalar Node.js 18
- ✅ Instalar Nginx
- ✅ Instalar PM2
- ✅ Configurar firewall
- ✅ Instalar dependências do projeto
- ✅ Configurar variáveis de ambiente

---

## 🔧 **INSTALAÇÃO MANUAL (Passo a Passo)**

### **1. Conectar ao VPS**

```bash
ssh root@SEU_IP_VPS
```

### **2. Atualizar Sistema**

```bash
apt update && apt upgrade -y
```

### **3. Instalar Node.js 18**

```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt install -y nodejs
node -v  # Verificar (deve mostrar v18.x)
```

### **4. Instalar Nginx**

```bash
apt install -y nginx
systemctl enable nginx
systemctl start nginx
```

### **5. Instalar PM2 (Process Manager)**

```bash
npm install -g pm2
```

### **6. Criar Diretório e Clonar Projeto**

```bash
mkdir -p /var/www/apps
cd /var/www/apps

# Se tiver Git configurado:
git clone https://github.com/seu-usuario/rc-systems.git indicacoes
cd indicacoes

# OU fazer upload via FTP/SFTP para /var/www/apps/indicacoes
```

### **7. Instalar Dependências**

```bash
npm install --production
```

### **8. Configurar Variáveis de Ambiente**

```bash
cp .env.example .env
nano .env
```

**Edite o arquivo .env:**

```env
NODE_ENV=production
PORT=5000
HOST=0.0.0.0
SESSION_SECRET=ALTERE_PARA_ALGO_SUPER_SEGURO_AQUI

# Mercado Pago
MERCADOPAGO_ACCESS_TOKEN=seu_token_mercadopago

# Email Hostgator
EMAIL_HOST=mail.lrsolucoeseletricas.com.br
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=karolayne.silva@lrsolucoeseletricas.com.br
EMAIL_PASS=lr12345*

# URL Base
BASE_URL=https://seudominio.com

# Master Admin
MASTER_USERNAME=RC-Systems
MASTER_PASSWORD=@AdmRC-Systems
```

Salvar: `CTRL + O` → Enter → `CTRL + X`

### **9. Iniciar Aplicação com PM2**

```bash
pm2 start server-multi.js --name "indicacoes-lr"
pm2 save
pm2 startup
```

Copie e execute o comando que aparecer.

### **10. Configurar Nginx (Reverse Proxy)**

```bash
nano /etc/nginx/sites-available/indicacoes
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
        
        # Aumentar timeout para uploads
        proxy_connect_timeout 600;
        proxy_send_timeout 600;
        proxy_read_timeout 600;
        send_timeout 600;
        
        # Tamanho máximo de upload
        client_max_body_size 50M;
    }
}
```

Ativar e testar:

```bash
ln -s /etc/nginx/sites-available/indicacoes /etc/nginx/sites-enabled/
nginx -t
systemctl restart nginx
```

### **11. Configurar Firewall**

```bash
ufw allow 22/tcp    # SSH
ufw allow 80/tcp    # HTTP
ufw allow 443/tcp   # HTTPS
ufw enable
ufw status
```

### **12. Instalar SSL (HTTPS) - Let's Encrypt**

```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d seudominio.com -d www.seudominio.com
```

Siga as instruções e escolha opção para redirecionar HTTP → HTTPS.

**Auto-renovação:**
```bash
certbot renew --dry-run
systemctl enable certbot.timer
```

---

## ✅ **VERIFICAÇÃO**

### **1. Testar Aplicação**

```bash
pm2 list           # Deve mostrar "indicacoes-lr" online
pm2 logs           # Ver logs em tempo real
curl http://localhost:5000  # Testar localmente
```

### **2. Acessar no Navegador**

- **Formulário:** https://seudominio.com
- **Admin LR:** https://seudominio.com/admlr
- **Master Panel:** https://seudominio.com/dev-admin

---

## 🔄 **COMANDOS ÚTEIS**

### **Gerenciar Aplicação**

```bash
pm2 restart indicacoes-lr   # Reiniciar
pm2 stop indicacoes-lr      # Parar
pm2 logs indicacoes-lr      # Ver logs
pm2 monit                   # Monitor em tempo real
```

### **Atualizar Sistema**

```bash
cd /var/www/apps/indicacoes
git pull origin main        # Baixar atualizações
npm install                 # Reinstalar dependências
pm2 restart indicacoes-lr   # Reiniciar app
```

### **Backup Manual**

```bash
cd /var/www/apps
tar -czf backup-indicacoes-$(date +%Y%m%d).tar.gz indicacoes/
```

### **Ver Uso de Recursos**

```bash
pm2 list                    # CPU e RAM
df -h                       # Espaço em disco
free -h                     # Memória
htop                        # Monitor completo
```

---

## 🛠️ **TROUBLESHOOTING**

### **Problema: Porta 5000 em uso**

```bash
lsof -i :5000
kill -9 [PID]
pm2 restart indicacoes-lr
```

### **Problema: Nginx 502 Bad Gateway**

```bash
pm2 list                           # Ver se app está rodando
pm2 logs indicacoes-lr --err       # Ver erros
systemctl status nginx             # Status do Nginx
tail -f /var/log/nginx/error.log   # Logs do Nginx
```

### **Problema: Upload de fotos não funciona**

```bash
ls -la /var/www/apps/indicacoes/public/uploads
chown -R www-data:www-data /var/www/apps/indicacoes/public/uploads
chmod -R 755 /var/www/apps/indicacoes/public/uploads
```

### **Problema: Email não envia**

1. Verifique credenciais no `.env`
2. Teste SMTP:
```bash
pm2 logs indicacoes-lr | grep -i email
```

---

## 📊 **CONFIGURAÇÃO DNS (Hostinger)**

No painel da Hostinger:

1. Acesse **Domínios** → Seu domínio → **DNS/Nameservers**
2. Adicione registro A:
   - **Tipo:** A
   - **Nome:** @ (ou deixe vazio)
   - **Aponta para:** IP_DO_SEU_VPS
   - **TTL:** 14400
3. Adicione registro A para www:
   - **Tipo:** A
   - **Nome:** www
   - **Aponta para:** IP_DO_SEU_VPS
   - **TTL:** 14400

**Aguarde 1-24h para propagação DNS.**

---

## 🔐 **SEGURANÇA**

### **Alterar Senhas Padrão**

```bash
nano .env
```

Altere:
- `SESSION_SECRET`
- `MASTER_PASSWORD`
- Senhas dos tenants em `tenants.json`

### **Configurar Fail2Ban (Opcional)**

```bash
apt install -y fail2ban
systemctl enable fail2ban
systemctl start fail2ban
```

---

## 📝 **CHECKLIST FINAL**

- [ ] Node.js 18 instalado
- [ ] PM2 rodando aplicação
- [ ] Nginx configurado (reverse proxy)
- [ ] SSL/HTTPS ativo
- [ ] Firewall configurado
- [ ] DNS apontando para VPS
- [ ] Arquivo .env configurado
- [ ] Senhas alteradas
- [ ] Backup configurado
- [ ] Sistema testado e funcionando

---

## 🆘 **SUPORTE**

**Desenvolvido por:** RC Systems  
**Cliente:** LR Soluções Elétricas  

Para suporte técnico, consulte a documentação completa em `DEPLOYMENT.md`.

---

## 💡 **DICAS**

- Use `pm2 monit` para monitorar recursos em tempo real
- Configure backup automático com cron
- Monitore logs regularmente: `pm2 logs`
- Mantenha o sistema atualizado: `apt update && apt upgrade`

---

**🎉 Sistema pronto para produção no VPS Hostinger!**
