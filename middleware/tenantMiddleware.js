const low = require("lowdb");
const FileSync = require("lowdb/adapters/FileSync");

const adapter = new FileSync("tenants.json");
const tenantsDb = low(adapter);
tenantsDb.defaults({ tenants: [] }).write();

function getTenantBySlug(slug) {
  tenantsDb.read(); // Force reload from file
  return tenantsDb.get("tenants").find({ slug }).value();
}

function getTenantById(id) {
  return tenantsDb.get("tenants").find({ id }).value();
}

function verificarPlano(tenantId, feature) {
  const tenant = getTenantById(tenantId);
  
  if (!tenant) {
    return { permitido: false, erro: "Empresa não encontrada" };
  }
  
  if (tenant.status !== "ativo") {
    return { permitido: false, erro: "Conta desativada. Entre em contato com o suporte." };
  }
  
  const dataExpiracao = new Date(tenant.dataExpiracao);
  if (dataExpiracao < new Date()) {
    return { permitido: false, erro: "Assinatura expirada" };
  }
  
  if (tenant.features[feature] !== true) {
    return { permitido: false, erro: `Recurso disponível apenas no plano PRO` };
  }
  
  return { permitido: true, tenant };
}

function middlewareTenant(req, res, next) {
  const tenantSlug = req.query.tenant || req.body.tenant || "lr-solucoes";
  const tenant = getTenantBySlug(tenantSlug);
  
  if (!tenant) {
    return res.status(404).json({
      success: false,
      error: "Empresa não encontrada"
    });
  }
  
  if (tenant.status !== "ativo") {
    return res.status(403).json({
      success: false,
      error: tenant.status === "bloqueado" 
        ? "Conta bloqueada. Entre em contato com o suporte." 
        : "Conta desativada. Entre em contato com o suporte.",
      status: tenant.status
    });
  }
  
  const dataExpiracao = new Date(tenant.dataExpiracao);
  if (dataExpiracao < new Date()) {
    return res.status(403).json({
      success: false,
      error: "Assinatura expirada. Renove sua assinatura para continuar.",
      status: "expirado"
    });
  }
  
  req.tenant = tenant;
  next();
}

function verificarFeature(feature) {
  return (req, res, next) => {
    const resultado = verificarPlano(req.tenant.id, feature);
    
    if (!resultado.permitido) {
      return res.status(403).json({
        success: false,
        error: resultado.erro,
        upgrade: "Entre em contato para fazer upgrade para o plano PRO"
      });
    }
    
    next();
  };
}

module.exports = {
  middlewareTenant,
  verificarFeature,
  getTenantBySlug,
  getTenantById,
  verificarPlano,
  tenantsDb
};
