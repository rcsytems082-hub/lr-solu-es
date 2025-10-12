#!/bin/bash

# ========================================
# Script de Instalação Automática
# RC Systems - Sistema Multi-Tenant
# ========================================

echo "🚀 Instalando Sistema RC Systems..."
echo ""

# Verificar Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js não encontrado!"
    echo "📥 Instale Node.js 18+ e execute novamente."
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "⚠️  Node.js $NODE_VERSION detectado. Recomendado: 18+"
fi

echo "✅ Node.js $(node -v) detectado"
echo ""

# Instalar dependências
echo "📦 Instalando dependências..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Erro ao instalar dependências!"
    exit 1
fi

echo "✅ Dependências instaladas"
echo ""

# Criar diretórios necessários
echo "📁 Criando diretórios..."
mkdir -p public/uploads
mkdir -p data

echo "✅ Diretórios criados"
echo ""

# Configurar .env
if [ ! -f .env ]; then
    echo "⚙️  Configurando arquivo .env..."
    cp .env.example .env
    echo "✅ Arquivo .env criado"
    echo ""
    echo "⚠️  IMPORTANTE: Edite o arquivo .env com suas credenciais!"
    echo "   nano .env"
    echo ""
else
    echo "ℹ️  Arquivo .env já existe (mantendo configuração)"
    echo ""
fi

# Verificar PM2 (opcional)
if command -v pm2 &> /dev/null; then
    echo "✅ PM2 detectado: $(pm2 -v)"
    echo ""
    echo "Para iniciar com PM2:"
    echo "  pm2 start server-multi.js --name rc-systems"
    echo "  pm2 save"
else
    echo "ℹ️  PM2 não detectado (opcional)"
    echo "   Para instalar: npm install -g pm2"
fi

echo ""
echo "=========================================="
echo "✅ INSTALAÇÃO CONCLUÍDA!"
echo "=========================================="
echo ""
echo "Próximos passos:"
echo ""
echo "1. Configurar variáveis de ambiente:"
echo "   nano .env"
echo ""
echo "2. Iniciar o sistema:"
echo "   npm start              # Modo normal"
echo "   npm run dev            # Modo desenvolvimento"
echo "   npm run prod           # Modo produção"
echo ""
echo "3. Acessar o sistema:"
echo "   http://localhost:5000"
echo ""
echo "4. Painéis administrativos:"
echo "   Admin LR:     http://localhost:5000/admlr"
echo "   Painel Master: http://localhost:5000/dev-admin"
echo ""
echo "📚 Documentação completa: DEPLOYMENT.md"
echo "=========================================="
