#!/bin/bash

# ========================================
# INSTALAÇÃO AUTOMÁTICA - VPS HOSTINGER
# Sistema de Indicações RC Systems
# Ubuntu 22.04 LTS
# ========================================

echo "🚀 INSTALAÇÃO AUTOMÁTICA - SISTEMA DE INDICAÇÕES RC SYSTEMS"
echo "============================================================"
echo ""

# Verificar se é root
if [ "$EUID" -ne 0 ]; then 
    echo "❌ Este script precisa ser executado como root"
    echo "   Use: sudo bash install-vps.sh"
    echo "   Ou conecte como root: ssh root@SEU_IP_VPS"
    exit 1
fi

# Verificar se Git está instalado
if ! command -v git &> /dev/null; then
    echo "📦 Instalando Git..."
    apt install -y git
fi

# Cores para output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}📋 ETAPA 1/10: Atualizando sistema...${NC}"
apt update && apt upgrade -y

echo ""
echo -e "${BLUE}📋 ETAPA 2/10: Instalando Node.js 18...${NC}"
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt install -y nodejs
echo -e "${GREEN}✅ Node.js $(node -v) instalado${NC}"

echo ""
echo -e "${BLUE}📋 ETAPA 3/10: Instalando Nginx...${NC}"
apt install -y nginx
systemctl enable nginx
systemctl start nginx
echo -e "${GREEN}✅ Nginx instalado e iniciado${NC}"

echo ""
echo -e "${BLUE}📋 ETAPA 4/10: Instalando PM2...${NC}"
npm install -g pm2
echo -e "${GREEN}✅ PM2 instalado${NC}"

echo ""
echo -e "${BLUE}📋 ETAPA 5/10: Criando diretório do projeto...${NC}"
mkdir -p /var/www/apps
cd /var/www/apps

echo ""
echo -e "${BLUE}📋 ETAPA 6/10: Obtendo código do projeto...${NC}"
echo ""
echo "Escolha como obter o código:"
echo "1) Clonar do GitHub/repositório Git"
echo "2) Já fiz upload via FTP/SFTP"
echo ""
read -p "Digite sua escolha (1 ou 2): " ESCOLHA

if [ "$ESCOLHA" = "1" ]; then
    read -p "Digite a URL do repositório Git: " REPO_URL
    if [ -z "$REPO_URL" ]; then
        echo -e "${RED}❌ URL do repositório não pode estar vazia${NC}"
        exit 1
    fi
    
    echo -e "${BLUE}Clonando repositório...${NC}"
    git clone "$REPO_URL" indicacoes
    
    if [ ! -d "indicacoes" ]; then
        echo -e "${RED}❌ Erro ao clonar repositório${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Repositório clonado${NC}"
    
elif [ "$ESCOLHA" = "2" ]; then
    if [ ! -d "/var/www/apps/indicacoes" ]; then
        echo -e "${RED}❌ Diretório /var/www/apps/indicacoes não encontrado${NC}"
        echo "   Faça upload dos arquivos para /var/www/apps/indicacoes"
        exit 1
    fi
    echo -e "${GREEN}✅ Usando arquivos já enviados${NC}"
else
    echo -e "${RED}❌ Opção inválida${NC}"
    exit 1
fi

cd /var/www/apps/indicacoes

echo ""
echo -e "${BLUE}📋 ETAPA 7/10: Instalando dependências...${NC}"
npm install --production
echo -e "${GREEN}✅ Dependências instaladas${NC}"

echo ""
echo -e "${BLUE}📋 ETAPA 8/10: Configurando variáveis de ambiente...${NC}"
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo -e "${GREEN}✅ Arquivo .env criado${NC}"
    echo -e "${RED}⚠️  IMPORTANTE: Edite o arquivo .env com suas configurações:${NC}"
    echo "   nano /var/www/apps/indicacoes/.env"
    echo ""
    read -p "Pressione ENTER depois de configurar o .env..."
fi

echo ""
echo -e "${BLUE}📋 ETAPA 9/10: Iniciando aplicação com PM2...${NC}"
pm2 start server-multi.js --name "indicacoes-lr"
pm2 save
pm2 startup

echo ""
echo -e "${BLUE}📋 ETAPA 10/10: Configurando Nginx...${NC}"

read -p "Digite o domínio (ex: indicacoeslr.com): " DOMAIN

cat > /etc/nginx/sites-available/indicacoes << EOF
server {
    listen 80;
    server_name ${DOMAIN} www.${DOMAIN};

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        
        proxy_connect_timeout 600;
        proxy_send_timeout 600;
        proxy_read_timeout 600;
        send_timeout 600;
        
        client_max_body_size 50M;
    }
}
EOF

ln -s /etc/nginx/sites-available/indicacoes /etc/nginx/sites-enabled/
nginx -t
systemctl restart nginx
echo -e "${GREEN}✅ Nginx configurado${NC}"

echo ""
echo -e "${BLUE}📋 Configurando Firewall...${NC}"
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
echo -e "${GREEN}✅ Firewall configurado${NC}"

echo ""
echo -e "${BLUE}📋 Instalando Certbot (SSL)...${NC}"
apt install -y certbot python3-certbot-nginx

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}✅ INSTALAÇÃO CONCLUÍDA!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "📋 PRÓXIMOS PASSOS:"
echo ""
echo "1. Configure o SSL (HTTPS):"
echo -e "   ${BLUE}certbot --nginx -d ${DOMAIN} -d www.${DOMAIN}${NC}"
echo ""
echo "2. Verificar aplicação:"
echo -e "   ${BLUE}pm2 list${NC}"
echo -e "   ${BLUE}pm2 logs${NC}"
echo ""
echo "3. Acessar sistema:"
echo -e "   ${BLUE}http://${DOMAIN}${NC}"
echo ""
echo "4. Comandos úteis:"
echo -e "   ${BLUE}pm2 restart indicacoes-lr${NC}  - Reiniciar"
echo -e "   ${BLUE}pm2 logs indicacoes-lr${NC}     - Ver logs"
echo -e "   ${BLUE}pm2 monit${NC}                  - Monitor"
echo ""
echo "🎉 Sistema pronto para uso!"
echo ""
