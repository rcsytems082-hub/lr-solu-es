# 🔔 Sistema de Indicações - LR Soluções Elétricas

Sistema profissional e completo para gestão de indicações de clientes, com envio automático por WhatsApp e E-mail.

---

## 🚀 Como Usar no Replit

### 1️⃣ Primeira Execução

O sistema já está configurado e rodando! Basta clicar em "Run" ou acessar a URL do Replit.

### 2️⃣ Configurar Senha do E-mail (IMPORTANTE)

Para o envio de e-mails funcionar, você precisa configurar uma senha de aplicativo do Gmail:

1. Acesse: https://myaccount.google.com/apppasswords
2. Faça login com a conta: **rcsytems082@gmail.com**
3. Crie uma senha de aplicativo (escolha "Outro" e digite "Sistema Indicações")
4. Copie a senha gerada (16 caracteres)
5. No Replit, vá em **Secrets** (ícone de cadeado na barra lateral)
6. Adicione uma nova secret:
   - **Key:** `EMAIL_PASSWORD`
   - **Value:** Cole a senha gerada pelo Google
7. Reinicie o servidor (clique em "Stop" e depois "Run")

---

## ⚙️ Personalização

### 📞 Alterar Número do WhatsApp

Abra o arquivo `server.js` e localize a linha:

```javascript
const WHATSAPP_NUMBER = '5582999193777';
```

Altere o número para o WhatsApp da sua empresa (formato: 55 + DDD + número).

### 📧 Alterar E-mail de Destino

No mesmo arquivo `server.js`, localize:

```javascript
const EMAIL_DESTINO = 'rcsytems082@gmail.com';
```

Altere para o e-mail que deve receber as indicações.

### 📧 Alterar E-mail de Envio

Ainda no `server.js`, encontre:

```javascript
const EMAIL_CONFIG = {
  service: 'gmail',
  auth: {
    user: 'rcsytems082@gmail.com',
    pass: process.env.EMAIL_PASSWORD || ''
  }
};
```

Altere o e-mail `user` e configure a nova senha de aplicativo nas Secrets do Replit.

### 🎨 Alterar Logo da Empresa

1. Prepare sua logo no formato PNG ou JPG
2. Renomeie para `logo.png`
3. No Replit, vá na pasta `public`
4. Arraste e solte sua logo, substituindo a atual

### 🎨 Alterar Cores da Marca

Abra o arquivo `public/style.css` e localize:

```css
:root {
    --laranja: #F47B20;
    --preto: #000000;
    --amarelo: #FFD700;
}
```

Altere os códigos das cores conforme sua preferência.

### 🏢 Alterar Nome da Empresa

No arquivo `server.js`, procure:

```javascript
const NOME_EMPRESA = 'LR Soluções Elétricas';
```

Altere para o nome da sua empresa.

---

## 📱 Como Funciona

### Para o Indicador:

1. Acessa o link do sistema
2. Preenche seus dados (nome, telefone, e-mail)
3. Preenche os dados do cliente indicado
4. Faz upload de fotos do local (pode usar a câmera do celular)
5. Faz upload da fatura de energia
6. Clica em "Enviar Indicação"
7. Escolhe como enviar: WhatsApp, E-mail ou Ambos

### Dados Capturados Automaticamente:

- 📍 **Localização GPS** (latitude e longitude)
- 🔗 **Parâmetros UTM** da URL (origem da indicação)
- 📅 **Data e hora** do envio
- 🆔 **ID único** da indicação

### Mensagem Enviada:

A mensagem completa inclui:
- Dados do indicador
- Dados do cliente
- Tipo de telhado
- Observações
- Links das fotos enviadas
- Link da fatura de energia
- Link do Google Maps com localização
- Origem da indicação (UTM)

---

## 🧪 Como Testar

### Teste Local (Replit):

1. Clique em "Run"
2. Aguarde o servidor iniciar
3. Clique no botão "Open in new tab" ou acesse a URL do Replit
4. Preencha o formulário de teste
5. Envie e teste o WhatsApp e/ou E-mail

### Teste com UTM:

Adicione parâmetros UTM na URL para rastrear a origem:

```
https://seu-replit.com/?utm_source=instagram&utm_medium=stories&utm_campaign=verao2024
```

### Teste de Localização:

- No navegador, **permita** o acesso à localização quando solicitado
- Em dispositivos móveis, a precisão é maior

---

## 📂 Estrutura de Arquivos

```
📁 Projeto
├── 📄 server.js              # Servidor Node.js (backend)
├── 📄 package.json           # Dependências do projeto
├── 📄 db.json               # Banco de dados (indicações)
├── 📄 README.md             # Este guia
├── 📁 public/               # Arquivos públicos (frontend)
│   ├── 📄 index.html        # Página principal
│   ├── 📄 style.css         # Estilos visuais
│   ├── 📄 script.js         # Lógica do frontend
│   ├── 🖼️ logo.png          # Logo da empresa
│   └── 📁 uploads/          # Fotos e faturas (criado automaticamente)
```

---

## 🔧 Comandos Úteis

### Instalar Dependências:
```bash
npm install
```

### Iniciar o Servidor:
```bash
npm start
```

ou

```bash
node server.js
```

### Ver Indicações Salvas:
Abra o arquivo `db.json` para ver todas as indicações registradas.

---

## ✅ Funcionalidades Implementadas

✅ Formulário completo com validação  
✅ Máscaras automáticas (telefone, CPF/CNPJ)  
✅ Upload múltiplo de fotos  
✅ Upload de fatura (imagem ou PDF)  
✅ Captura automática de GPS  
✅ Captura de parâmetros UTM  
✅ Envio por WhatsApp  
✅ Envio por E-mail  
✅ Design responsivo (mobile-first)  
✅ Animações suaves e modernas  
✅ Armazenamento local (LowDB)  
✅ IDs únicos para cada indicação  
✅ Mensagens formatadas com todos os dados  

---

## 🎨 Cores da Marca

- **Laranja:** #F47B20 (cor principal)
- **Preto:** #000000 (texto e contraste)
- **Amarelo:** #FFD700 (destaques e gradientes)

---

## 📞 Configuração Atual

- **WhatsApp:** 5582999193777
- **E-mail Destino:** rcsytems082@gmail.com
- **E-mail Envio:** rcsytems082@gmail.com

---

## 🆘 Solução de Problemas

### E-mail não envia:
- Verifique se configurou a senha de aplicativo no Google
- Confirme que adicionou a secret `EMAIL_PASSWORD` no Replit
- Reinicie o servidor após configurar

### Localização não captura:
- Permita o acesso à localização no navegador
- Em alguns navegadores, a localização só funciona em HTTPS

### Fotos não aparecem:
- Verifique o tamanho máximo (10MB por arquivo)
- Confirme que são arquivos de imagem válidos

### WhatsApp não abre:
- Confirme que o número está no formato correto: 5582999193777
- Teste em um dispositivo móvel com WhatsApp instalado

---

## 🚀 Próximos Passos

Após testar e validar o sistema:

1. **Compartilhe o link** com sua equipe de vendas
2. **Adicione UTM** nas suas campanhas de marketing
3. **Monitore as indicações** através do arquivo `db.json`
4. **Responda rapidamente** aos leads recebidos por WhatsApp/E-mail

---

## 📈 Dicas de Uso

### Para Marketing:
- Use UTMs diferentes para cada canal (Instagram, Facebook, Google Ads)
- Exemplos de URLs:
  - Instagram: `?utm_source=instagram&utm_medium=post&utm_campaign=solar2024`
  - Facebook: `?utm_source=facebook&utm_medium=ad&utm_campaign=solar2024`
  - Google Ads: `?utm_source=google&utm_medium=cpc&utm_campaign=solar2024`

### Para Equipe de Vendas:
- Incentive indicadores a tirar fotos do telhado completo
- Solicite sempre a fatura de energia para análise
- Responda rapidamente às indicações recebidas

### Para Indicadores:
- Quanto mais informações, melhor a análise
- Fotos de qualidade facilitam o orçamento
- Localização precisa agiliza a visita técnica

---

## 📝 Notas Importantes

- **Limite de Upload:** 10MB por arquivo
- **Formatos Aceitos:** Fotos (JPG, PNG) | Fatura (JPG, PNG, PDF)
- **Banco de Dados:** LowDB (arquivo JSON local)
- **Porta do Servidor:** 5000

---

## 🎉 Sistema 100% Funcional!

O sistema está pronto para uso. Qualquer dúvida, revise este guia ou entre em contato com o suporte técnico.

**Desenvolvido para LR Soluções Elétricas** ⚡

---

## 📞 Suporte

Para suporte técnico, entre em contato através do e-mail configurado no sistema.

**Boas vendas e muitas indicações! 🚀**
