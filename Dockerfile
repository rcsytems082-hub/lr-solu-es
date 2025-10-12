# ========================================
# Dockerfile - RC Systems
# Sistema Multi-Tenant de Indicações
# ========================================

FROM node:18-alpine

# Criar diretório da aplicação
WORKDIR /usr/src/app

# Copiar package.json e package-lock.json
COPY package*.json ./

# Instalar dependências
RUN npm install --production

# Copiar código da aplicação
COPY . .

# Criar diretórios necessários
RUN mkdir -p public/uploads data

# Expor porta
EXPOSE 5000

# Variável de ambiente padrão
ENV NODE_ENV=production

# Iniciar aplicação
CMD ["node", "server-multi.js"]
