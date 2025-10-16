# 🚀 Sistema de Indicações - Deploy VPS

## Instalação Rápida (Ubuntu 22.04)

### **Método 1: Script Automático** (Recomendado)

```bash
# 1. Conectar ao VPS
ssh root@SEU_IP_VPS

# 2. Baixar e executar script
mkdir -p /var/www/apps && cd /var/www/apps
curl -fsSL https://raw.githubusercontent.com/seu-usuario/rc-systems/main/install-vps.sh -o install-vps.sh
bash install-vps.sh

# O script perguntará se quer clonar do Git ou usar upload manual
```

### **Método 2: Manual**

Siga o guia completo: **[DEPLOY-VPS-HOSTINGER.md](DEPLOY-VPS-HOSTINGER.md)**

---

## 📋 **Checklist Rápido**

- [ ] Node.js 18+ instalado
- [ ] Arquivo `.env` configurado
- [ ] PM2 rodando (`pm2 list`)
- [ ] Nginx configurado
- [ ] SSL/HTTPS ativo
- [ ] DNS apontando para VPS

---

## 🔧 **Comandos Essenciais**

```bash
# Ver status
pm2 list

# Ver logs
pm2 logs indicacoes-lr

# Reiniciar
pm2 restart indicacoes-lr

# Monitor
pm2 monit
```

---

## 📚 **Documentação Completa**

- **Deploy VPS:** [DEPLOY-VPS-HOSTINGER.md](DEPLOY-VPS-HOSTINGER.md)
- **Deploy Geral:** [DEPLOYMENT.md](DEPLOYMENT.md)
- **Configurações:** [.env.example](.env.example)

---

## 🆘 **Suporte**

Desenvolvido por **RC Systems** para **LR Soluções Elétricas**
