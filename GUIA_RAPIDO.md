# 📋 Guia Rápido - Sistema de Indicações

## 🚀 Início Rápido

### 1. Configure a Senha do E-mail (Obrigatório)

Para enviar e-mails automaticamente:

1. **Acesse:** https://myaccount.google.com/apppasswords
2. **Faça login** com: rcsytems082@gmail.com
3. **Crie uma senha de app:** Escolha "Outro" → Digite "Sistema Indicações"
4. **Copie a senha** gerada (16 caracteres)
5. **No Replit:** 
   - Clique no ícone de **cadeado** 🔒 (Secrets)
   - Adicione: `EMAIL_PASSWORD` = [cole a senha]
6. **Reinicie** o servidor (Stop → Run)

✅ Pronto! O sistema já pode enviar e-mails.

---

## ⚙️ Personalizações Rápidas

### 📱 Mudar WhatsApp

Abra `server.js`, linha 15:
```javascript
const WHATSAPP_NUMBER = '5582999193777'; // ← Altere aqui
```

### 📧 Mudar E-mail

Abra `server.js`, linha 18:
```javascript
const EMAIL_DESTINO = 'rcsytems082@gmail.com'; // ← Altere aqui
```

### 🖼️ Trocar Logo

1. Renomeie sua logo para `logo.png`
2. Arraste para a pasta `public/`
3. Substitua a atual

### 🎨 Mudar Cores

Abra `public/style.css`, linhas 10-14:
```css
--laranja: #F47B20;  /* ← Cor principal */
--preto: #000000;    /* ← Texto */
--amarelo: #FFD700;  /* ← Destaques */
```

---

## 📱 Como Usar

1. **Acesse** a URL do Replit
2. **Preencha** o formulário com os dados
3. **Tire fotos** com a câmera (ou faça upload)
4. **Anexe** a fatura de energia
5. **Clique** em "Enviar Indicação"
6. **Escolha:** WhatsApp, E-mail ou Ambos

---

## 🔗 Rastreamento (UTM)

Para saber de onde vêm as indicações, adicione UTM na URL:

**Instagram:**
```
https://seu-replit.com/?utm_source=instagram&utm_medium=stories&utm_campaign=solar2024
```

**Facebook:**
```
https://seu-replit.com/?utm_source=facebook&utm_medium=post&utm_campaign=solar2024
```

**Google Ads:**
```
https://seu-replit.com/?utm_source=google&utm_medium=cpc&utm_campaign=solar2024
```

---

## 📊 Ver Indicações Recebidas

Abra o arquivo `db.json` para ver todas as indicações:

```json
{
  "indicacoes": [
    {
      "id": "abc123",
      "indicador": { "nome": "João", ... },
      "cliente": { "nome": "Maria", ... },
      ...
    }
  ]
}
```

---

## ❓ Problemas Comuns

### ❌ E-mail não envia
- Configure `EMAIL_PASSWORD` nas Secrets
- Reinicie o servidor

### ❌ Localização não captura
- Permita acesso à localização no navegador
- Use HTTPS (Replit já usa)

### ❌ WhatsApp não abre
- Verifique o formato: 5582999193777
- Teste em celular com WhatsApp

---

## 📞 Configuração Atual

✅ **WhatsApp:** 5582999193777  
✅ **E-mail:** rcsytems082@gmail.com  
✅ **Porta:** 5000  
✅ **Banco:** db.json (LowDB)

---

## 🎯 Pronto para Usar!

O sistema está 100% funcional. Basta configurar a senha do e-mail e começar a receber indicações!

**Boas vendas! ⚡**
