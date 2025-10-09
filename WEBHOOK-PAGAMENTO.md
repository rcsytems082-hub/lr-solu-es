# 💳 Sistema de Liberação Automática Após Pagamento

## 📋 Visão Geral

O sistema agora possui **liberação automática de clientes** após confirmação de pagamento. Quando um pagamento é confirmado (via webhook de gateway de pagamento), o cliente é automaticamente desbloqueado e sua assinatura renovada por **30 dias**.

---

## 🔄 Fluxo Completo

### 1️⃣ **Bloqueio do Cliente (Cobrança)**

No **Painel Master** (`/dev-admin`):
- Clique no botão **"💳 Cobrar Agora"** do cliente
- Confirme a ação no alerta de segurança
- ✅ Cliente é **bloqueado imediatamente**
- 🚫 Sistema e painel administrativo ficam inacessíveis

### 2️⃣ **Cliente Vê Página de Pagamento**

Quando o cliente bloqueado tenta acessar:
- Sistema de Indicações → Redireciona para `/blocked.html`
- Painel Admin → Redireciona para `/blocked.html`
- Página mostra:
  - 💰 Valor da mensalidade
  - 📱 Contatos do suporte RC System
  - 💳 Botão "EFETUAR PAGAMENTO"

### 3️⃣ **Confirmação de Pagamento**

Duas formas de confirmar:

#### 🤖 **Automático (Webhook)** - RECOMENDADO
```bash
POST /api/webhook/pagamento
Content-Type: application/json

{
  "tenantId": "lr-solucoes",
  "status": "approved",  // ou "paid" ou "confirmed"
  "paymentId": "MP-123456",
  "valor": 380.00
}
```

#### 🧪 **Manual (Teste/Desenvolvimento)**
```bash
POST /api/pagamento/confirmar
Content-Type: application/json

{
  "tenantSlug": "lr-solucoes"
}
```

### 4️⃣ **Liberação Automática**

Ao confirmar pagamento:
- ✅ Status alterado para **"ativo"**
- 📅 Data de vencimento renovada por **+30 dias**
- 🕐 Último pagamento registrado com timestamp
- 🔓 Cliente **imediatamente desbloqueado**
- ♻️ Acesso total ao sistema restaurado

---

## 📡 Integração com Gateways de Pagamento

### **Mercado Pago**

1. Configure a URL do webhook no painel do Mercado Pago:
   ```
   https://seu-dominio.replit.app/api/webhook/pagamento
   ```

2. Mapeie os dados do webhook para o formato esperado:
   ```javascript
   // Exemplo de adaptação do webhook do Mercado Pago
   app.post("/api/webhook/mercadopago", async (req, res) => {
     const { action, data } = req.body;
     
     if (action === "payment.updated" || action === "payment.created") {
       const payment = await mercadopago.payment.get(data.id);
       
       // Extrair tenant_id dos metadados
       const tenantId = payment.metadata.tenant_id;
       
       // Chamar API de confirmação
       await fetch('/api/webhook/pagamento', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({
           tenantId: tenantId,
           status: payment.status, // approved, paid, etc.
           paymentId: payment.id,
           valor: payment.transaction_amount
         })
       });
     }
     
     res.status(200).send('OK');
   });
   ```

### **PIX / Outros Gateways**

Siga o mesmo padrão, adaptando os dados recebidos para:
```json
{
  "tenantId": "id-do-cliente",
  "status": "approved" // ou "paid", "confirmed"
}
```

---

## 🧪 Testando o Fluxo Completo

### **Teste 1: Bloqueio e Liberação Automática**

```bash
# 1. Bloquear cliente
curl -X POST http://localhost:5000/api/dev/tenant/cobrar-agora \
  -H "Content-Type: application/json" \
  -d '{"tenantId":"lr-solucoes"}'

# Resposta:
# {
#   "success": true,
#   "valorMensal": 380,
#   "tenantSlug": "lr-solucoes"
# }

# 2. Confirmar pagamento (liberar automaticamente)
curl -X POST http://localhost:5000/api/pagamento/confirmar \
  -H "Content-Type: application/json" \
  -d '{"tenantSlug":"lr-solucoes"}'

# Resposta:
# {
#   "success": true,
#   "message": "✅ Pagamento confirmado! Cliente liberado com sucesso.",
#   "tenant": "LR Soluções Elétricas",
#   "novaDataVencimento": "2025-11-08T15:36:43.457Z"
# }
```

### **Teste 2: Via Interface (Botão de Teste)**

1. Acesse `/dev-admin`
2. Clique em **"💳 Cobrar Agora"** em qualquer cliente
3. Acesse `/?tenant=SLUG_CLIENTE` (será bloqueado)
4. Clique em **"💰 EFETUAR PAGAMENTO"**
5. Confirme na simulação de pagamento
6. ✅ Cliente liberado automaticamente!

---

## 📊 Logs do Sistema

O sistema registra todas as operações de pagamento:

```log
✅ [PAGAMENTO] Cliente LR Soluções Elétricas liberado automaticamente!
📅 [PAGAMENTO] Nova data de vencimento: 08/11/2025
```

---

## 💾 Estrutura no Banco de Dados

Após pagamento confirmado, o registro do tenant é atualizado:

```json
{
  "id": "lr-solucoes",
  "nome": "LR Soluções Elétricas",
  "status": "ativo",
  "dataVencimento": "2025-11-08T15:36:43.457Z",
  "ultimoPagamento": "2025-10-09T15:36:43.457Z",
  "valorMensal": 380
}
```

---

## 🔐 Segurança

- ✅ Webhook valida `tenantId` antes de liberar
- ✅ Apenas status `approved`, `paid` ou `confirmed` liberam acesso
- ✅ Data de vencimento sempre calculada a partir da data atual
- ✅ Logs completos de todas as operações de pagamento
- ✅ Histórico de pagamentos registrado no banco

---

## 📞 Próximos Passos

1. ✅ Sistema de bloqueio/cobrança - **IMPLEMENTADO**
2. ✅ Webhook de pagamento - **IMPLEMENTADO**
3. ✅ Liberação automática - **IMPLEMENTADO**
4. 🔄 Integrar com Mercado Pago (PIX + Boleto)
5. 🔄 Adicionar histórico de pagamentos no painel admin
6. 🔄 Notificação por email de pagamento confirmado

---

## 🆘 Suporte

**RC System**
- 📱 WhatsApp: (82) 99919-3777
- 📸 Instagram: @rc_system082
- 🌐 Sistema: `/dev-admin`
