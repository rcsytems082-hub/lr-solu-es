const express = require("express");
const session = require("express-session");
const multer = require("multer");
const { nanoid } = require("nanoid");
const nodemailer = require("nodemailer");
const { MercadoPagoConfig, Payment } = require("mercadopago");
const low = require("lowdb");
const FileSync = require("lowdb/adapters/FileSync");
const path = require("path");
const fs = require("fs");
const ExcelJS = require('exceljs');
const { middlewareTenant, verificarFeature, getTenantBySlug, tenantsDb } = require("./middleware/tenantMiddleware");

const client = new MercadoPagoConfig({ 
  accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN 
});
const payment = new Payment(client);

const app = express();
const PORT = 5000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ========== ROTAS PERSONALIZADAS DOMÍNIO (ANTES DO STATIC) ==========

// Rota raiz - redireciona para formulário LR Soluções
app.get('/', (req, res) => {
  // Se já tem tenant na query, deixa passar normal
  if (req.query.tenant) {
    return res.sendFile(path.join(__dirname, "public", "index.html"));
  }
  // Se não tem tenant, redireciona para LR Soluções
  res.redirect('/?tenant=lr-solucoes');
});

// Rota personalizada para admin LR Soluções
app.get('/admlr', (req, res) => {
  res.redirect('/admin?tenant=lr-solucoes');
});

app.use(express.static("public"));

// Configurar sessões
app.use(session({
  secret: process.env.SESSION_SECRET || 'rc-systems-master-secret-2025',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // true em produção com HTTPS
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 horas
  }
}));

// Criar pastas necessárias
if (!fs.existsSync("public/uploads")) {
  fs.mkdirSync("public/uploads", { recursive: true });
}
if (!fs.existsSync("data")) {
  fs.mkdirSync("data", { recursive: true });
}

// Configurar LowDB para indicações (agora com tenant)
const indicacoesAdapter = new FileSync("data/indicacoes.json");
const indicacoesDb = low(indicacoesAdapter);
indicacoesDb.defaults({ indicacoes: [] }).write();

// Configurar LowDB para logs do sistema
const logsAdapter = new FileSync("data/logs.json");
const logsDb = low(logsAdapter);
logsDb.defaults({ logs: [] }).write();

// Função para registrar logs
function registrarLog(tenantId, tenantSlug, acao, detalhes = {}) {
  const log = {
    id: nanoid(10),
    tenantId,
    tenantSlug,
    acao,
    detalhes,
    timestamp: new Date().toISOString()
  };
  
  logsDb.get("logs").push(log).write();
  console.log(`📋 [LOG] ${tenantSlug} - ${acao}:`, detalhes);
  
  return log;
}

// Configurar Multer para upload de arquivos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!req.indicacaoId) {
      req.indicacaoId = nanoid(10);
    }
    const tenantSlug = req.body.tenant || "lr-solucoes";
    const uploadPath = path.join("public", "uploads", tenantSlug, req.indicacaoId);
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const nameWithoutExt = path.basename(file.originalname, ext);
    const safeName = nameWithoutExt.replace(/[^a-zA-Z0-9]/g, '_');
    const uniqueName = `${Date.now()}-${safeName}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const photoFields = ["fotoTelhado", "fotoPadrao", "fotoCasa", "fotoQuadro", "fotoMedidor", "fotoArea"];
    
    if (photoFields.includes(file.fieldname)) {
      if (file.mimetype.startsWith("image/")) {
        cb(null, true);
      } else {
        cb(new Error("Apenas imagens são permitidas para fotos"));
      }
    } else if (file.fieldname === "fatura") {
      if (
        file.mimetype.startsWith("image/") ||
        file.mimetype === "application/pdf"
      ) {
        cb(null, true);
      } else {
        cb(new Error("Apenas imagens ou PDF são permitidos para fatura"));
      }
    } else {
      cb(null, true);
    }
  },
});

// ========== MIDDLEWARE DE VERIFICAÇÃO DE STATUS ==========

function verificarStatusTenant(req, res, next) {
  const tenantSlug = req.query.tenant || "lr-solucoes";
  const tenant = getTenantBySlug(tenantSlug);
  const origin = req.path === '/admin' ? 'admin' : 'index';
  
  console.log(`[VERIFICAÇÃO] Tenant: ${tenantSlug}, Status: ${tenant ? tenant.status : 'NOT_FOUND'}, Origin: ${origin}`);
  
  if (!tenant) {
    console.log(`[REDIRECT] Tenant não encontrado, redirecionando...`);
    return res.redirect(`/blocked.html?tenant=${tenantSlug}&error=notfound&origin=${origin}`);
  }
  
  if (tenant.status !== "ativo") {
    console.log(`[REDIRECT] Status não ativo (${tenant.status}), redirecionando para blocked.html...`);
    return res.redirect(`/blocked.html?tenant=${tenantSlug}&status=${tenant.status}&valor=${tenant.valorMensal || 0}&origin=${origin}`);
  }
  
  const dataVencimento = new Date(tenant.dataVencimento || tenant.dataExpiracao);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  dataVencimento.setHours(0, 0, 0, 0);
  
  if (dataVencimento < hoje) {
    console.log(`[REDIRECT] Data vencida, redirecionando...`);
    tenantsDb.get("tenants")
      .find({ id: tenant.id })
      .assign({ status: "inativo" })
      .write();
    
    return res.redirect(`/blocked.html?tenant=${tenantSlug}&status=vencido&valor=${tenant.valorMensal || 0}&origin=${origin}`);
  }
  
  console.log(`[OK] Status ativo, continuando...`);
  next();
}

// ========== AUTENTICAÇÃO - PAINEL MASTER ==========

// Credenciais do Painel Master
const MASTER_CREDENTIALS = {
  username: 'RC-Systems',
  password: '@AdmRC-Systems'
};

// Credenciais do Painel Admin - LR Soluções
const ADMIN_CREDENTIALS = {
  username: 'equipedevendaslr',
  password: 'admlrrc'
};

// Mapeamento de credenciais de admin por tenant
const TENANT_ADMIN_CREDENTIALS = {
  'lr-solucoes': {
    username: 'equipedevendaslr',
    password: 'admlrrc',
    loginUrl: '/admin-login.html?tenant=lr-solucoes'
  }
  // Adicione mais clientes aqui conforme necessário
};

// Middleware de autenticação Master
function requireAuth(req, res, next) {
  if (req.session && req.session.isAuthenticated) {
    return next();
  }
  res.redirect('/login.html');
}

// Middleware de autenticação Admin
function requireAdminAuth(req, res, next) {
  if (req.session && req.session.isAdminAuthenticated) {
    return next();
  }
  const tenantSlug = req.query.tenant || 'lr-solucoes';
  res.redirect(`/admin-login.html?tenant=${tenantSlug}`);
}

// API: Login Master
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  
  if (username === MASTER_CREDENTIALS.username && password === MASTER_CREDENTIALS.password) {
    req.session.isAuthenticated = true;
    req.session.username = username;
    console.log('✅ Login Master realizado com sucesso:', username);
    return res.json({ success: true });
  }
  
  console.log('❌ Tentativa de login Master falhou:', username);
  return res.json({ success: false, message: 'Credenciais inválidas' });
});

// API: Login Admin
app.post('/api/admin-login', (req, res) => {
  const { username, password } = req.body;
  
  if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
    req.session.isAdminAuthenticated = true;
    req.session.adminUsername = username;
    console.log('✅ Login Admin realizado com sucesso:', username);
    return res.json({ success: true });
  }
  
  console.log('❌ Tentativa de login Admin falhou:', username);
  return res.json({ success: false, message: 'Credenciais inválidas' });
});

// API: Logout Master
app.get('/api/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('❌ Erro ao fazer logout:', err);
    }
    res.redirect('/login.html');
  });
});

// API: Logout Admin
app.get('/api/admin-logout', (req, res) => {
  const tenantSlug = req.query.tenant || 'lr-solucoes';
  req.session.destroy((err) => {
    if (err) {
      console.error('❌ Erro ao fazer logout admin:', err);
    }
    res.redirect(`/admin-login.html?tenant=${tenantSlug}`);
  });
});

// API: Verificar autenticação
app.get('/api/check-auth', (req, res) => {
  if (req.session && req.session.isAuthenticated) {
    return res.json({ authenticated: true, username: req.session.username });
  }
  res.json({ authenticated: false });
});

// ========== ROTAS PÚBLICAS ==========

// Rota principal - Formulário (com verificação de status)
app.get("/", verificarStatusTenant, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Rota do painel administrativo (PROTEGIDA - requer login)
app.get("/admin", requireAdminAuth, verificarStatusTenant, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

// Rota do painel desenvolvedor (PROTEGIDA - requer login)
app.get("/dev-admin", requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "dev-admin.html"));
});

// ========== API - INDICAÇÕES COM MULTI-TENANT ==========

// API: Verificar status do tenant (para bloqueio em tempo real)
app.get("/api/tenant/status", (req, res) => {
  const tenantSlug = req.query.tenant || "lr-solucoes";
  const tenant = getTenantBySlug(tenantSlug);
  
  if (!tenant) {
    return res.json({ 
      found: false,
      status: "notfound"
    });
  }
  
  return res.json({
    found: true,
    status: tenant.status,
    valorMensal: tenant.valorMensal || 0
  });
});

// API: Listar indicações (filtradas por tenant) - APENAS PLANO PRO
app.get("/api/indicacoes", middlewareTenant, verificarFeature('painelAdmin'), (req, res) => {
  const indicacoes = indicacoesDb
    .get("indicacoes")
    .filter({ tenantId: req.tenant.id })
    .value();
  res.json(indicacoes);
});

// API: Exportar Excel Profissional (apenas plano PRO)
app.get("/api/exportar-csv", middlewareTenant, verificarFeature('exportacaoExcel'), async (req, res) => {
  try {
    const indicacoes = indicacoesDb
      .get("indicacoes")
      .filter({ tenantId: req.tenant.id })
      .value();
    
    // Criar workbook e worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Indicações', {
      pageSetup: { paperSize: 9, orientation: 'landscape' }
    });
    
    // Configurar propriedades do documento
    workbook.creator = req.tenant.nome;
    workbook.created = new Date();
    workbook.modified = new Date();
    
    // ========== ADICIONAR LOGO DA EMPRESA ==========
    // Verificar se o logo existe
    const logoPath = path.join(__dirname, 'public', 'logo.png');
    let logoAdded = false;
    
    if (fs.existsSync(logoPath)) {
      try {
        const imageId = workbook.addImage({
          filename: logoPath,
          extension: 'png',
        });
        
        // Adicionar logo centralizada (linhas 1-5, colunas H-M centralizadas)
        worksheet.addImage(imageId, {
          tl: { col: 8, row: 0.5 },
          ext: { width: 200, height: 80 }
        });
        logoAdded = true;
      } catch (err) {
        console.log('Erro ao adicionar logo:', err);
      }
    }
    
    // ========== CABEÇALHO COM TÍTULO ==========
    // Espaço para o logo
    worksheet.getRow(1).height = 25;
    worksheet.getRow(2).height = 25;
    worksheet.getRow(3).height = 25;
    worksheet.getRow(4).height = 15;
    
    // Título da empresa (lado esquerdo)
    worksheet.mergeCells('A1:G3');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = req.tenant.nome.toUpperCase();
    titleCell.font = { 
      name: 'Calibri', 
      size: 28, 
      bold: true, 
      color: { argb: 'FFF47B20' } // Laranja da LR
    };
    titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
    titleCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFFFFFF' }
    };
    
    // Linha decorativa laranja
    worksheet.mergeCells('A4:U4');
    const lineCell = worksheet.getCell('A4');
    lineCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF47B20' }
    };
    
    // Subtítulo - Relatório
    worksheet.mergeCells('A5:U5');
    const subtitleCell = worksheet.getCell('A5');
    subtitleCell.value = 'RELATÓRIO DE INDICAÇÕES';
    subtitleCell.font = { 
      name: 'Calibri', 
      size: 16, 
      bold: true, 
      color: { argb: 'FF1f2937' }
    };
    subtitleCell.alignment = { vertical: 'middle', horizontal: 'center' };
    subtitleCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFf3f4f6' }
    };
    worksheet.getRow(5).height = 30;
    
    // Data de geração
    worksheet.mergeCells('A6:U6');
    const dateCell = worksheet.getCell('A6');
    dateCell.value = `Gerado em: ${new Date().toLocaleString('pt-BR')}`;
    dateCell.font = { 
      name: 'Calibri', 
      size: 11, 
      color: { argb: 'FF6b7280' }
    };
    dateCell.alignment = { vertical: 'middle', horizontal: 'center' };
    worksheet.getRow(6).height = 20;
    
    // Linha em branco
    worksheet.getRow(7).height = 15;
    
    // ========== CABEÇALHOS DAS COLUNAS ==========
    const headerRow = worksheet.getRow(8);
    
    // Definir cabeçalhos com design profissional
    const headers = [
      { text: 'ID', color: 'FFF47B20', width: 12 },
      { text: 'Data', color: 'FFF47B20', width: 13 },
      { text: 'Hora', color: 'FFF47B20', width: 11 },
      { text: 'Indicador - Nome', color: 'FF10b981', width: 25 },
      { text: 'Indicador - Telefone', color: 'FF10b981', width: 18 },
      { text: 'Indicador - Email', color: 'FF10b981', width: 30 },
      { text: 'Cliente - Nome', color: 'FF3b82f6', width: 25 },
      { text: 'Cliente - Telefone', color: 'FF3b82f6', width: 18 },
      { text: 'Cliente - Email', color: 'FF3b82f6', width: 30 },
      { text: 'Cliente - CPF/CNPJ', color: 'FF3b82f6', width: 18 },
      { text: 'Tipo de Telhado', color: 'FF8b5cf6', width: 18 },
      { text: 'Observações', color: 'FF8b5cf6', width: 40 },
      { text: 'Latitude', color: 'FF06b6d4', width: 13 },
      { text: 'Longitude', color: 'FF06b6d4', width: 13 },
      { text: 'UTM Source', color: 'FF64748b', width: 16 },
      { text: 'UTM Medium', color: 'FF64748b', width: 16 },
      { text: 'UTM Campaign', color: 'FF64748b', width: 20 },
      { text: 'Status', color: 'FFef4444', width: 18 },
      { text: 'Responsável', color: 'FFef4444', width: 22 },
      { text: 'Data Atendimento', color: 'FFef4444', width: 18 },
      { text: 'Observações', color: 'FFef4444', width: 35 }
    ];
    
    headers.forEach((header, index) => {
      const cell = headerRow.getCell(index + 1);
      cell.value = header.text;
      cell.font = { 
        name: 'Calibri', 
        size: 12, 
        bold: true, 
        color: { argb: 'FFFFFFFF' }
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: header.color }
      };
      cell.alignment = { 
        vertical: 'middle', 
        horizontal: 'center',
        wrapText: true
      };
      cell.border = {
        top: { style: 'medium', color: { argb: 'FF374151' } },
        left: { style: 'thin', color: { argb: 'FF9ca3af' } },
        bottom: { style: 'medium', color: { argb: 'FF374151' } },
        right: { style: 'thin', color: { argb: 'FF9ca3af' } }
      };
      
      // Definir largura da coluna
      worksheet.getColumn(index + 1).width = header.width;
    });
    
    headerRow.height = 35;
    
    // ========== DADOS DAS INDICAÇÕES ==========
    const statusMap = {
      'agendado': 'Agendado',
      'realizado': 'Realizado',
      'nao_atendido': 'Não Atendido'
    };
    
    // Ordenar por data (mais recente primeiro)
    const indicacoesOrdenadas = indicacoes.sort((a, b) => 
      new Date(b.timestamp) - new Date(a.timestamp)
    );
    
    indicacoesOrdenadas.forEach((ind, index) => {
      const dataObj = new Date(ind.timestamp);
      const data = dataObj.toLocaleDateString('pt-BR');
      const hora = dataObj.toLocaleTimeString('pt-BR');
      
      const statusAtendimento = ind.atendimento?.status 
        ? statusMap[ind.atendimento.status] || ind.atendimento.status 
        : 'Pendente';
      
      const responsavel = ind.atendimento?.responsavel || '-';
      
      const dataAtendimento = ind.atendimento?.dataAtendimento 
        ? new Date(ind.atendimento.dataAtendimento).toLocaleString('pt-BR')
        : '-';
      
      const obsAtendimento = ind.atendimento?.observacoes || '-';
      
      const row = worksheet.addRow([
        ind.id,
        data,
        hora,
        ind.indicador.nome,
        ind.indicador.telefone,
        ind.indicador.email,
        ind.cliente.nome,
        ind.cliente.telefone,
        ind.cliente.email,
        ind.cliente.cpfCnpj,
        ind.cliente.tipoTelhado,
        ind.cliente.observacoes,
        ind.localizacao.latitude || '-',
        ind.localizacao.longitude || '-',
        ind.utm.source || '-',
        ind.utm.medium || '-',
        ind.utm.campaign || '-',
        statusAtendimento,
        responsavel,
        dataAtendimento,
        obsAtendimento
      ]);
      
      // Formatação da linha
      row.height = 28;
      row.eachCell((cell, colNumber) => {
        cell.font = { name: 'Calibri', size: 11 };
        cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFd1d5db' } },
          left: { style: 'thin', color: { argb: 'FFe5e7eb' } },
          bottom: { style: 'thin', color: { argb: 'FFd1d5db' } },
          right: { style: 'thin', color: { argb: 'FFe5e7eb' } }
        };
        
        // Cores alternadas nas linhas
        if (index % 2 === 0) {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFfafafa' }
          };
        } else {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFFFFFF' }
          };
        }
      });
    });
    
    // ========== RODAPÉ PROFISSIONAL ==========
    const footerRow = worksheet.addRow([]);
    footerRow.height = 15;
    
    // Linha decorativa laranja
    const decorRow = worksheet.addRow([]);
    worksheet.mergeCells(decorRow.number, 1, decorRow.number, 21);
    decorRow.getCell(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF47B20' }
    };
    decorRow.height = 8;
    
    // Total de indicações
    const totalRow = worksheet.addRow([]);
    worksheet.mergeCells(totalRow.number, 1, totalRow.number, 21);
    const totalCell = totalRow.getCell(1);
    totalCell.value = `TOTAL DE INDICAÇÕES: ${indicacoes.length}`;
    totalCell.font = { 
      name: 'Calibri',
      bold: true, 
      size: 14,
      color: { argb: 'FF1f2937' }
    };
    totalCell.alignment = { vertical: 'middle', horizontal: 'center' };
    totalCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFf3f4f6' }
    };
    totalRow.height = 35;
    
    // Gerar buffer do arquivo
    const buffer = await workbook.xlsx.writeBuffer();
    
    // Enviar arquivo
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=${req.tenant.slug}-indicacoes.xlsx`);
    res.send(buffer);
    
  } catch (error) {
    console.error('Erro ao gerar Excel:', error);
    res.status(500).json({ error: 'Erro ao gerar arquivo Excel' });
  }
});

// Middleware para verificar status antes de aceitar indicações
function verificarStatusParaAPI(req, res, next) {
  const tenantSlug = req.query.tenant || req.body.tenant || "lr-solucoes";
  const tenant = getTenantBySlug(tenantSlug);
  
  if (!tenant) {
    return res.status(404).json({
      success: false,
      error: "Empresa não encontrada",
      redirect: `/blocked.html?tenant=${tenantSlug}&error=notfound`
    });
  }
  
  if (tenant.status !== "ativo") {
    return res.status(403).json({
      success: false,
      error: tenant.status === "bloqueado" 
        ? "Conta bloqueada. Realize o pagamento para continuar." 
        : "Conta desativada. Entre em contato com o suporte.",
      status: tenant.status,
      redirect: `/blocked.html?tenant=${tenantSlug}&status=${tenant.status}&valor=${tenant.valorMensal || 0}`
    });
  }
  
  next();
}

// API: Criar indicação
app.post(
  "/api/indicacao",
  verificarStatusParaAPI,
  upload.fields([
    { name: "fotoTelhado", maxCount: 1 },
    { name: "fotoPadrao", maxCount: 1 },
    { name: "fotoCasa", maxCount: 1 },
    { name: "fotoQuadro", maxCount: 1 },
    { name: "fotoMedidor", maxCount: 1 },
    { name: "fotoArea", maxCount: 1 },
    { name: "fatura", maxCount: 1 },
  ]),
  middlewareTenant,
  async (req, res) => {
    try {
      // Validar email obrigatório do indicador
      if (!req.body.indicadorEmail || req.body.indicadorEmail.trim() === "") {
        return res.status(400).json({
          success: false,
          error: "O e-mail do indicador é obrigatório"
        });
      }

      const id = req.indicacaoId;
      const timestamp = new Date().toISOString();

      const indicacao = {
        id,
        tenantId: req.tenant.id,
        tenantSlug: req.tenant.slug,
        timestamp,
        indicador: {
          nome: req.body.indicadorNome,
          telefone: req.body.indicadorTelefone,
          email: req.body.indicadorEmail,
        },
        cliente: {
          nome: req.body.clienteNome,
          telefone: req.body.clienteTelefone,
          email: req.body.clienteEmail || "Não informado",
          cpfCnpj: req.body.clienteCpfCnpj || "Não informado",
          tipoTelhado: req.body.tipoTelhado,
          observacoes: req.body.observacoes || "Sem observações",
        },
        localizacao: {
          latitude: req.body.latitude || "Não capturada",
          longitude: req.body.longitude || "Não capturada",
        },
        utm: {
          source: req.body.utm_source || "Não informado",
          medium: req.body.utm_medium || "Não informado",
          campaign: req.body.utm_campaign || "Não informado",
        },
        arquivos: {
          fotoTelhado: req.files.fotoTelhado
            ? `/uploads/${req.tenant.slug}/${id}/${req.files.fotoTelhado[0].filename}`
            : null,
          fotoPadrao: req.files.fotoPadrao
            ? `/uploads/${req.tenant.slug}/${id}/${req.files.fotoPadrao[0].filename}`
            : null,
          fotoCasa: req.files.fotoCasa
            ? `/uploads/${req.tenant.slug}/${id}/${req.files.fotoCasa[0].filename}`
            : null,
          fotoQuadro: req.files.fotoQuadro
            ? `/uploads/${req.tenant.slug}/${id}/${req.files.fotoQuadro[0].filename}`
            : null,
          fotoMedidor: req.files.fotoMedidor
            ? `/uploads/${req.tenant.slug}/${id}/${req.files.fotoMedidor[0].filename}`
            : null,
          fotoArea: req.files.fotoArea
            ? `/uploads/${req.tenant.slug}/${id}/${req.files.fotoArea[0].filename}`
            : null,
          fatura: req.files.fatura
            ? `/uploads/${req.tenant.slug}/${id}/${req.files.fatura[0].filename}`
            : null,
        },
      };

      indicacoesDb.get("indicacoes").push(indicacao).write();

      const mensagem = formatarMensagem(indicacao, req.tenant, req.get("host"));

      // ========== ENVIAR EMAIL DE CONFIRMAÇÃO PARA O INDICADOR ==========
      if (indicacao.indicador.email !== "Não informado") {
        try {
          const emailPassword = process.env[req.tenant.emailPassword] || process.env.EMAIL_PASSWORD;
          
          if (emailPassword) {
            // Configurar SMTP baseado no provedor
            let smtpConfig;
            if (req.tenant.emailProvider === "hostgator") {
              const domain = req.tenant.email.split('@')[1];
              smtpConfig = {
                host: `mail.${domain}`,
                port: 587,
                secure: false,
                auth: {
                  user: req.tenant.email,
                  pass: emailPassword,
                },
              };
            } else {
              // Gmail (padrão)
              smtpConfig = {
                service: "gmail",
                auth: {
                  user: req.tenant.email,
                  pass: emailPassword,
                },
              };
            }
            
            const transporter = nodemailer.createTransport(smtpConfig);

            const emailConfirmacao = {
              from: `"${req.tenant.nome}" <${req.tenant.email}>`,
              to: indicacao.indicador.email,
              subject: `✅ Indicação Enviada com Sucesso - ${req.tenant.nome}`,
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                  <div style="background: linear-gradient(135deg, ${req.tenant.customizacao.corPrimaria}, ${req.tenant.customizacao.corSecundaria}); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                    <h1 style="color: white; margin: 0;">✅ Indicação Enviada!</h1>
                  </div>
                  
                  <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
                    <p style="font-size: 16px;">Olá, <strong>${indicacao.indicador.nome}</strong>!</p>
                    
                    <p style="font-size: 16px;">Sua indicação foi <strong>enviada com sucesso</strong> para nossa equipe! 🎉</p>
                    
                    <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0; border-left: 4px solid ${req.tenant.customizacao.corPrimaria};">
                      <h3 style="color: ${req.tenant.customizacao.corPrimaria}; margin-top: 0;">📋 Dados da Indicação</h3>
                      <p><strong>ID:</strong> ${indicacao.id}</p>
                      <p><strong>Cliente Indicado:</strong> ${indicacao.cliente.nome}</p>
                      <p><strong>Telefone:</strong> ${indicacao.cliente.telefone}</p>
                      <p><strong>Data:</strong> ${new Date(indicacao.timestamp).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>
                    </div>
                    
                    <div style="background: #FEF3C7; padding: 15px; border-radius: 10px; margin: 20px 0;">
                      <p style="margin: 0; color: #92400E;">
                        <strong>⏳ Status:</strong> Aguardando análise da equipe administrativa
                      </p>
                    </div>
                    
                    <p style="font-size: 14px; color: #666;">
                      Em breve nossa equipe entrará em contato com o cliente indicado. Você receberá um novo e-mail assim que houver atualização sobre esta indicação.
                    </p>
                    
                    <p style="font-size: 14px; color: #666; margin-top: 30px;">
                      Obrigado por indicar nossos serviços! 💚
                    </p>
                    
                    <hr style="border: 1px solid #ddd; margin: 20px 0;">
                    
                    <p style="font-size: 12px; color: #999; text-align: center;">
                      ${req.tenant.nome}<br>
                      Este é um e-mail automático, não responda.
                    </p>
                  </div>
                </div>
              `
            };

            await transporter.sendMail(emailConfirmacao);
            console.log(`📧 Email de confirmação enviado para indicador: ${indicacao.indicador.email}`);
          }
        } catch (emailError) {
          console.error("⚠️ Erro ao enviar email de confirmação:", emailError);
        }
      }
      // ========== FIM DO EMAIL DE CONFIRMAÇÃO ==========

      res.json({
        success: true,
        id,
        mensagem,
        whatsappUrl: `https://wa.me/${req.tenant.whatsapp}?text=${encodeURIComponent(mensagem)}`,
      });
    } catch (error) {
      console.error("Erro ao criar indicação:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  },
);

// API: Enviar e-mail
app.post("/api/enviar-email", middlewareTenant, async (req, res) => {
  try {
    const { mensagem, id } = req.body;

    const indicacao = indicacoesDb
      .get("indicacoes")
      .find({ id, tenantId: req.tenant.id })
      .value();
    
    if (!indicacao) {
      return res.status(404).json({
        success: false,
        error: "Indicação não encontrada",
      });
    }

    const emailPassword = process.env[req.tenant.emailPassword] || process.env.EMAIL_PASSWORD;
    
    if (!emailPassword) {
      return res.status(400).json({
        success: false,
        error: "Configuração de e-mail incompleta",
      });
    }

    // Configurar SMTP baseado no provedor
    let smtpConfig;
    if (req.tenant.emailProvider === "hostgator") {
      const domain = req.tenant.email.split('@')[1];
      smtpConfig = {
        host: `mail.${domain}`,
        port: 587,
        secure: false,
        auth: {
          user: req.tenant.email,
          pass: emailPassword,
        },
      };
    } else {
      // Gmail (padrão)
      smtpConfig = {
        service: "gmail",
        auth: {
          user: req.tenant.email,
          pass: emailPassword,
        },
      };
    }

    const transporter = nodemailer.createTransport(smtpConfig);

    let htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 700px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, ${req.tenant.customizacao.corPrimaria}, ${req.tenant.customizacao.corSecundaria}); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="color: white; margin: 0;">🔔 NOVA INDICAÇÃO</h1>
          <h2 style="color: white; margin: 10px 0 0 0;">${req.tenant.nome}</h2>
        </div>
        
        <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
          <p><strong>📋 ID da Indicação:</strong> ${indicacao.id}</p>
          <p><strong>📅 Data:</strong> ${new Date(indicacao.timestamp).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>
          
          <hr style="border: 1px solid #ddd; margin: 20px 0;">
          
          <h3 style="color: ${req.tenant.customizacao.corPrimaria};">👤 DADOS DO INDICADOR</h3>
          <p><strong>Nome:</strong> ${indicacao.indicador.nome}</p>
          <p><strong>Telefone:</strong> ${indicacao.indicador.telefone}</p>
          <p><strong>E-mail:</strong> ${indicacao.indicador.email}</p>
          
          <hr style="border: 1px solid #ddd; margin: 20px 0;">
          
          <h3 style="color: ${req.tenant.customizacao.corPrimaria};">🏠 DADOS DO CLIENTE</h3>
          <p><strong>Nome:</strong> ${indicacao.cliente.nome}</p>
          <p><strong>Telefone:</strong> ${indicacao.cliente.telefone}</p>
          <p><strong>E-mail:</strong> ${indicacao.cliente.email}</p>
          <p><strong>CPF/CNPJ:</strong> ${indicacao.cliente.cpfCnpj}</p>
          <p><strong>Tipo de Telhado:</strong> ${indicacao.cliente.tipoTelhado}</p>
          <p><strong>Observações:</strong> ${indicacao.cliente.observacoes}</p>
    `;

    if (indicacao.localizacao.latitude !== "Não capturada") {
      htmlContent += `
          <hr style="border: 1px solid #ddd; margin: 20px 0;">
          <h3 style="color: ${req.tenant.customizacao.corPrimaria};">📍 LOCALIZAÇÃO</h3>
          <p><strong>Coordenadas:</strong> ${indicacao.localizacao.latitude}, ${indicacao.localizacao.longitude}</p>
          <p><a href="https://www.google.com/maps?q=${indicacao.localizacao.latitude},${indicacao.localizacao.longitude}" style="color: ${req.tenant.customizacao.corPrimaria};">📍 Ver no Google Maps</a></p>
      `;
    }

    if (indicacao.utm.source !== "Não informado") {
      htmlContent += `
          <hr style="border: 1px solid #ddd; margin: 20px 0;">
          <h3 style="color: ${req.tenant.customizacao.corPrimaria};">📊 ORIGEM (UTM)</h3>
          <p><strong>Source:</strong> ${indicacao.utm.source}</p>
          <p><strong>Medium:</strong> ${indicacao.utm.medium}</p>
          <p><strong>Campaign:</strong> ${indicacao.utm.campaign}</p>
      `;
    }

    const attachments = [];
    
    const hasFotos = indicacao.arquivos.fotoTelhado || indicacao.arquivos.fotoPadrao || 
                    indicacao.arquivos.fotoCasa || indicacao.arquivos.fotoQuadro || 
                    indicacao.arquivos.fotoMedidor || indicacao.arquivos.fotoArea ||
                    (indicacao.arquivos.fotos && indicacao.arquivos.fotos.length > 0);
    
    if (hasFotos) {
      htmlContent += `
          <hr style="border: 1px solid #ddd; margin: 20px 0;">
          <h3 style="color: ${req.tenant.customizacao.corPrimaria};">📸 FOTOS DO LOCAL</h3>
      `;
      
      if (indicacao.arquivos.fotoTelhado) {
        const fotoPath = path.join(__dirname, 'public', indicacao.arquivos.fotoTelhado);
        const cid = `fotoTelhado@${req.tenant.slug}`;
        attachments.push({ filename: path.basename(indicacao.arquivos.fotoTelhado), path: fotoPath, cid: cid });
        htmlContent += `
          <div style="margin: 15px 0;">
            <p><strong>🏠 Telhado:</strong></p>
            <img src="cid:${cid}" style="max-width: 100%; height: auto; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
          </div>
        `;
      }
      
      if (indicacao.arquivos.fotoPadrao) {
        const fotoPath = path.join(__dirname, 'public', indicacao.arquivos.fotoPadrao);
        const cid = `fotoPadrao@${req.tenant.slug}`;
        attachments.push({ filename: path.basename(indicacao.arquivos.fotoPadrao), path: fotoPath, cid: cid });
        htmlContent += `
          <div style="margin: 15px 0;">
            <p><strong>🔌 Padrão:</strong></p>
            <img src="cid:${cid}" style="max-width: 100%; height: auto; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
          </div>
        `;
      }
      
      if (indicacao.arquivos.fotoCasa) {
        const fotoPath = path.join(__dirname, 'public', indicacao.arquivos.fotoCasa);
        const cid = `fotoCasa@${req.tenant.slug}`;
        attachments.push({ filename: path.basename(indicacao.arquivos.fotoCasa), path: fotoPath, cid: cid });
        htmlContent += `
          <div style="margin: 15px 0;">
            <p><strong>🏡 Fachada da Casa:</strong></p>
            <img src="cid:${cid}" style="max-width: 100%; height: auto; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
          </div>
        `;
      }
      
      if (indicacao.arquivos.fotoQuadro) {
        const fotoPath = path.join(__dirname, 'public', indicacao.arquivos.fotoQuadro);
        const cid = `fotoQuadro@${req.tenant.slug}`;
        attachments.push({ filename: path.basename(indicacao.arquivos.fotoQuadro), path: fotoPath, cid: cid });
        htmlContent += `
          <div style="margin: 15px 0;">
            <p><strong>⚡ Quadro Elétrico:</strong></p>
            <img src="cid:${cid}" style="max-width: 100%; height: auto; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
          </div>
        `;
      }
      
      if (indicacao.arquivos.fotoMedidor) {
        const fotoPath = path.join(__dirname, 'public', indicacao.arquivos.fotoMedidor);
        const cid = `fotoMedidor@${req.tenant.slug}`;
        attachments.push({ filename: path.basename(indicacao.arquivos.fotoMedidor), path: fotoPath, cid: cid });
        htmlContent += `
          <div style="margin: 15px 0;">
            <p><strong>📊 Medidor de Energia:</strong></p>
            <img src="cid:${cid}" style="max-width: 100%; height: auto; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
          </div>
        `;
      }
      
      if (indicacao.arquivos.fotoArea) {
        const fotoPath = path.join(__dirname, 'public', indicacao.arquivos.fotoArea);
        const cid = `fotoArea@${req.tenant.slug}`;
        attachments.push({ filename: path.basename(indicacao.arquivos.fotoArea), path: fotoPath, cid: cid });
        htmlContent += `
          <div style="margin: 15px 0;">
            <p><strong>📐 Área de Instalação:</strong></p>
            <img src="cid:${cid}" style="max-width: 100%; height: auto; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
          </div>
        `;
      }
      
      if (indicacao.arquivos.fotos && indicacao.arquivos.fotos.length > 0) {
        indicacao.arquivos.fotos.forEach((foto, index) => {
          const fotoPath = path.join(__dirname, 'public', foto);
          const cid = `foto${index}@${req.tenant.slug}`;
          attachments.push({ filename: path.basename(foto), path: fotoPath, cid: cid });
          htmlContent += `
            <div style="margin: 15px 0;">
              <p><strong>📸 Foto ${index + 1}:</strong></p>
              <img src="cid:${cid}" style="max-width: 100%; height: auto; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
            </div>
          `;
        });
      }
    }

    if (indicacao.arquivos.fatura) {
      const faturaPath = path.join(__dirname, 'public', indicacao.arquivos.fatura);
      const faturaExt = path.extname(indicacao.arquivos.fatura).toLowerCase();
      
      htmlContent += `
          <hr style="border: 1px solid #ddd; margin: 20px 0;">
          <h3 style="color: ${req.tenant.customizacao.corPrimaria};">📄 FATURA DE ENERGIA</h3>
      `;
      
      if (faturaExt === '.pdf') {
        attachments.push({
          filename: path.basename(indicacao.arquivos.fatura),
          path: faturaPath
        });
        htmlContent += `<p>📎 Fatura em anexo (PDF)</p>`;
      } else {
        const cidFatura = `fatura@${req.tenant.slug}`;
        attachments.push({
          filename: path.basename(indicacao.arquivos.fatura),
          path: faturaPath,
          cid: cidFatura
        });
        htmlContent += `
          <div style="margin: 15px 0;">
            <img src="cid:${cidFatura}" style="max-width: 100%; height: auto; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
          </div>
        `;
      }
    }

    htmlContent += `
        </div>
      </div>
    `;

    const mailOptions = {
      from: `${req.tenant.nome} <${req.tenant.email}>`,
      to: req.tenant.email,
      subject: `🔔 Nova Indicação - ${id}`,
      text: mensagem,
      html: htmlContent,
      attachments: attachments
    };

    await transporter.sendMail(mailOptions);

    res.json({ success: true, message: "E-mail enviado com sucesso!" });
  } catch (error) {
    console.error("Erro ao enviar e-mail:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ========== API - PAINEL DESENVOLVEDOR ==========

// API: Listar todos os tenants
app.get("/api/dev/tenants", (req, res) => {
  const tenants = tenantsDb.get("tenants").value();
  
  // Adicionar credenciais de admin para cada tenant
  const tenantsComCredenciais = tenants.map(tenant => {
    const adminCreds = TENANT_ADMIN_CREDENTIALS[tenant.slug];
    return {
      ...tenant,
      adminCredentials: adminCreds || null
    };
  });
  
  res.json(tenantsComCredenciais);
});

// API: Listar TODAS as indicações (de todos os clientes)
app.get("/api/dev/all-indicacoes", (req, res) => {
  const indicacoes = indicacoesDb.get("indicacoes").value();
  res.json(indicacoes);
});

// API: Listar logs do sistema
app.get("/api/dev/logs", (req, res) => {
  const { tenantSlug } = req.query;
  
  let logs = logsDb.get("logs").value();
  
  // Filtrar por tenant se especificado
  if (tenantSlug) {
    logs = logs.filter(log => log.tenantSlug === tenantSlug);
  }
  
  // Ordenar por data (mais recentes primeiro)
  logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  
  res.json(logs);
});

// API: Criar novo tenant
app.post("/api/dev/tenant/criar", (req, res) => {
  try {
    const { nome, whatsapp, email, plano } = req.body;
    
    const slug = nome.toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    
    const existente = tenantsDb.get("tenants").find({ slug }).value();
    if (existente) {
      return res.status(400).json({ success: false, error: "Slug já existe" });
    }
    
    const features = plano === "PRO" ? {
      formularioBasico: true,
      whatsappEmail: true,
      uploadFotos: true,
      painelAdmin: true,
      exportacaoExcel: true,
      estatisticas: true,
      api: true,
      dominioPersonalizado: false
    } : {
      formularioBasico: true,
      whatsappEmail: true,
      uploadFotos: true,
      painelAdmin: true,
      exportacaoExcel: false,
      estatisticas: false,
      api: false,
      dominioPersonalizado: false
    };
    
    const dataVencimento30Dias = new Date();
    dataVencimento30Dias.setDate(dataVencimento30Dias.getDate() + 30);
    
    const novoTenant = {
      id: nanoid(12),
      nome,
      slug,
      plano,
      status: "ativo",
      whatsapp,
      email,
      emailPassword: "EMAIL_PASSWORD",
      dataCriacao: new Date().toISOString(),
      dataExpiracao: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      dataVencimento: dataVencimento30Dias.toISOString(),
      limiteIndicacoes: plano === "PRO" ? -1 : 100,
      valorMensal: 0,
      features,
      customizacao: {
        corPrimaria: "#F47B20",
        corSecundaria: "#FFD700",
        logoUrl: "/logo.png"
      }
    };
    
    tenantsDb.get("tenants").push(novoTenant).write();
    
    res.json({ success: true, tenant: novoTenant });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// API: Alterar status do tenant
app.post("/api/dev/tenant/status", (req, res) => {
  try {
    const { tenantId, status } = req.body;
    
    tenantsDb.get("tenants")
      .find({ id: tenantId })
      .assign({ status })
      .write();
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// API: Alterar plano do tenant
app.post("/api/dev/tenant/plano", (req, res) => {
  try {
    const { tenantId, plano } = req.body;
    
    const features = plano === "PRO" ? {
      formularioBasico: true,
      whatsappEmail: true,
      uploadFotos: true,
      painelAdmin: true,
      exportacaoExcel: true,
      estatisticas: true,
      api: true,
      dominioPersonalizado: false
    } : {
      formularioBasico: true,
      whatsappEmail: true,
      uploadFotos: true,
      painelAdmin: true,
      exportacaoExcel: false,
      estatisticas: false,
      api: false,
      dominioPersonalizado: false
    };
    
    tenantsDb.get("tenants")
      .find({ id: tenantId })
      .assign({ plano, features, limiteIndicacoes: plano === "PRO" ? -1 : 100 })
      .write();
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// API: Atualizar cobrança do tenant
app.post("/api/dev/tenant/cobranca", (req, res) => {
  try {
    const { tenantId, dataVencimento, valorMensal } = req.body;
    
    tenantsDb.get("tenants")
      .find({ id: tenantId })
      .assign({ dataVencimento, valorMensal })
      .write();
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// API: Cobrar Agora - Bloqueia imediatamente o cliente
app.post("/api/dev/tenant/cobrar-agora", (req, res) => {
  try {
    const { tenantId } = req.body;
    
    const tenant = tenantsDb.get("tenants").find({ id: tenantId }).value();
    
    if (!tenant) {
      return res.status(404).json({ success: false, error: "Cliente não encontrado" });
    }
    
    tenantsDb.get("tenants")
      .find({ id: tenantId })
      .assign({ status: "bloqueado" })
      .write();
    
    // Registrar log de cobrança iniciada
    registrarLog(tenant.id, tenant.slug, "COBRANCA_INICIADA", {
      valorMensal: tenant.valorMensal || 0,
      dataVencimento: tenant.dataVencimento
    });
    
    res.json({ 
      success: true, 
      valorMensal: tenant.valorMensal || 0,
      tenantSlug: tenant.slug 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ========== API - PAGAMENTOS E WEBHOOKS ==========

// Função para liberar cliente após pagamento confirmado
function liberarCliente(tenantId) {
  try {
    tenantsDb.read(); // Force reload
    const tenant = tenantsDb.get("tenants").find({ id: tenantId }).value();
    
    if (!tenant) {
      return { success: false, error: "Cliente não encontrado" };
    }
    
    // Calcular nova data de vencimento (30 dias a partir de hoje)
    const novaDataVencimento = new Date();
    novaDataVencimento.setDate(novaDataVencimento.getDate() + 30);
    
    // Atualizar status e data de vencimento
    tenantsDb.get("tenants")
      .find({ id: tenantId })
      .assign({ 
        status: "ativo",
        dataVencimento: novaDataVencimento.toISOString(),
        ultimoPagamento: new Date().toISOString()
      })
      .write();
    
    console.log(`✅ [PAGAMENTO] Cliente ${tenant.nome} liberado automaticamente!`);
    console.log(`📅 [PAGAMENTO] Nova data de vencimento: ${novaDataVencimento.toLocaleDateString('pt-BR')}`);
    
    // Registrar log de pagamento confirmado
    registrarLog(tenant.id, tenant.slug, "PAGAMENTO_CONFIRMADO", {
      novaDataVencimento: novaDataVencimento.toISOString(),
      valorPago: tenant.valorMensal
    });
    
    return { 
      success: true, 
      tenant: tenant.nome,
      novaDataVencimento: novaDataVencimento.toISOString()
    };
  } catch (error) {
    console.error(`❌ [PAGAMENTO] Erro ao liberar cliente:`, error);
    return { success: false, error: error.message };
  }
}

// API: Webhook para receber notificação de pagamento (Mercado Pago, PIX, etc.)
app.post("/api/webhook/pagamento", (req, res) => {
  try {
    console.log("🔔 [WEBHOOK] Notificação de pagamento recebida:", JSON.stringify(req.body, null, 2));
    
    const { tenantId, status, paymentId, valor } = req.body;
    
    // Verificar se o pagamento foi aprovado
    if (status === "approved" || status === "paid" || status === "confirmed") {
      const resultado = liberarCliente(tenantId);
      
      if (resultado.success) {
        return res.json({ 
          success: true, 
          message: "Cliente liberado com sucesso",
          tenant: resultado.tenant,
          novaDataVencimento: resultado.novaDataVencimento
        });
      } else {
        return res.status(404).json(resultado);
      }
    } else {
      console.log(`⚠️ [WEBHOOK] Pagamento com status ${status} - não liberado`);
      return res.json({ 
        success: false, 
        message: `Pagamento com status ${status}`,
        action: "waiting"
      });
    }
  } catch (error) {
    console.error("❌ [WEBHOOK] Erro ao processar webhook:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// API: Confirmar pagamento manualmente (para testes ou pagamentos manuais)
app.post("/api/pagamento/confirmar", (req, res) => {
  try {
    const { tenantId, tenantSlug } = req.body;
    
    let tenant;
    if (tenantId) {
      tenantsDb.read();
      tenant = tenantsDb.get("tenants").find({ id: tenantId }).value();
    } else if (tenantSlug) {
      tenantsDb.read();
      tenant = tenantsDb.get("tenants").find({ slug: tenantSlug }).value();
    }
    
    if (!tenant) {
      return res.status(404).json({ success: false, error: "Cliente não encontrado" });
    }
    
    const resultado = liberarCliente(tenant.id);
    
    if (resultado.success) {
      res.json({ 
        success: true, 
        message: "✅ Pagamento confirmado! Cliente liberado com sucesso.",
        tenant: resultado.tenant,
        novaDataVencimento: resultado.novaDataVencimento
      });
    } else {
      res.status(500).json(resultado);
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// API: Registrar atendimento de indicação
app.post("/api/atendimento", async (req, res) => {
  try {
    const { tenant, indicacaoId, status, responsavel, observacoes } = req.body;
    
    if (!tenant || !indicacaoId || !status) {
      return res.status(400).json({ success: false, error: "Dados incompletos" });
    }
    
    indicacoesDb.read();
    const indicacao = indicacoesDb.get("indicacoes")
      .find({ id: indicacaoId, tenantSlug: tenant })
      .value();
    
    if (!indicacao) {
      return res.status(404).json({ success: false, error: "Indicação não encontrada" });
    }
    
    // Buscar dados do tenant
    tenantsDb.read();
    const tenantData = tenantsDb.get("tenants").find({ slug: tenant }).value();
    
    if (!tenantData) {
      return res.status(404).json({ success: false, error: "Empresa não encontrada" });
    }
    
    // Atualizar indicação com informações de atendimento
    indicacoesDb.get("indicacoes")
      .find({ id: indicacaoId })
      .assign({
        atendimento: {
          status: status,
          responsavel: responsavel || 'Não informado',
          observacoes: observacoes || 'Sem observações',
          data: new Date().toISOString()
        }
      })
      .write();
    
    console.log(`✅ Atendimento registrado: ${indicacaoId} - Status: ${status}`);
    
    // ========== ENVIAR EMAIL PARA O INDICADOR ==========
    if (indicacao.indicador.email !== "Não informado") {
      try {
        const emailPassword = process.env[tenantData.emailPassword] || process.env.EMAIL_PASSWORD;
        
        if (emailPassword) {
          // Configurar SMTP baseado no provedor
          let smtpConfig;
          if (tenantData.emailProvider === "hostgator") {
            const domain = tenantData.email.split('@')[1];
            smtpConfig = {
              host: `mail.${domain}`,
              port: 587,
              secure: false,
              auth: {
                user: tenantData.email,
                pass: emailPassword,
              },
            };
          } else {
            // Gmail (padrão)
            smtpConfig = {
              service: "gmail",
              auth: {
                user: tenantData.email,
                pass: emailPassword,
              },
            };
          }
          
          const transporter = nodemailer.createTransport(smtpConfig);

          const statusLabels = {
            'atendido': '✅ Atendido',
            'nao_atendido': '❌ Não Atendido'
          };

          const statusColors = {
            'atendido': '#10B981',
            'nao_atendido': '#EF4444'
          };

          const statusBg = {
            'atendido': '#D1FAE5',
            'nao_atendido': '#FEE2E2'
          };

          const emailAtendimento = {
            from: `"${tenantData.nome}" <${tenantData.email}>`,
            to: indicacao.indicador.email,
            subject: `${statusLabels[status]} - Atualização da sua Indicação - ${tenantData.nome}`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, ${tenantData.customizacao.corPrimaria}, ${tenantData.customizacao.corSecundaria}); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                  <h1 style="color: white; margin: 0;">📬 Atualização da Indicação</h1>
                </div>
                
                <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
                  <p style="font-size: 16px;">Olá, <strong>${indicacao.indicador.nome}</strong>!</p>
                  
                  <p style="font-size: 16px;">Temos uma atualização sobre a indicação que você enviou! 🎉</p>
                  
                  <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0; border-left: 4px solid ${tenantData.customizacao.corPrimaria};">
                    <h3 style="color: ${tenantData.customizacao.corPrimaria}; margin-top: 0;">📋 Dados da Indicação</h3>
                    <p><strong>ID:</strong> ${indicacao.id}</p>
                    <p><strong>Cliente Indicado:</strong> ${indicacao.cliente.nome}</p>
                    <p><strong>Telefone:</strong> ${indicacao.cliente.telefone}</p>
                    <p><strong>Data da Indicação:</strong> ${new Date(indicacao.timestamp).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>
                  </div>
                  
                  <div style="background: ${statusBg[status]}; padding: 20px; border-radius: 10px; margin: 20px 0; border-left: 4px solid ${statusColors[status]};">
                    <h3 style="color: ${statusColors[status]}; margin-top: 0;">${statusLabels[status]}</h3>
                    <p style="margin: 0;"><strong>Responsável:</strong> ${responsavel}</p>
                    <p style="margin: 10px 0 0 0;"><strong>Data do Atendimento:</strong> ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>
                  </div>
                  
                  ${observacoes ? `
                    <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0; border-left: 4px solid ${tenantData.customizacao.corSecundaria};">
                      <h3 style="color: ${tenantData.customizacao.corPrimaria}; margin-top: 0;">💬 Observações</h3>
                      <p style="margin: 0; font-size: 15px;">${observacoes}</p>
                    </div>
                  ` : ''}
                  
                  <p style="font-size: 14px; color: #666; margin-top: 30px;">
                    ${status === 'atendido' 
                      ? 'Obrigado por indicar nossos serviços! Continue nos indicando e ajude mais pessoas! 💚' 
                      : 'Agradecemos pela indicação. Continue nos indicando! 💚'}
                  </p>
                  
                  <hr style="border: 1px solid #ddd; margin: 20px 0;">
                  
                  <p style="font-size: 12px; color: #999; text-align: center;">
                    ${tenantData.nome}<br>
                    Este é um e-mail automático, não responda.
                  </p>
                </div>
              </div>
            `
          };

          await transporter.sendMail(emailAtendimento);
          console.log(`📧 Email de atendimento enviado para indicador: ${indicacao.indicador.email}`);
        }
      } catch (emailError) {
        console.error("⚠️ Erro ao enviar email de atendimento:", emailError);
      }
    }
    // ========== FIM DO EMAIL DE ATENDIMENTO ==========
    
    res.json({ 
      success: true, 
      message: "Atendimento registrado com sucesso",
      indicacaoId,
      status
    });
    
  } catch (error) {
    console.error("❌ Erro ao registrar atendimento:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// API: Criar pagamento PIX via Mercado Pago
app.post("/api/pagamento/pix/criar", async (req, res) => {
  try {
    const { tenantSlug } = req.body;
    
    tenantsDb.read();
    const tenant = tenantsDb.get("tenants").find({ slug: tenantSlug }).value();
    
    if (!tenant) {
      return res.status(404).json({ success: false, error: "Cliente não encontrado" });
    }
    
    const valor = tenant.valorMensal || 100;
    
    const body = {
      transaction_amount: valor,
      description: `Mensalidade ${tenant.nome}`,
      payment_method_id: 'pix',
      payer: {
        email: tenant.email || 'cliente@email.com',
        first_name: tenant.nome.split(' ')[0],
        last_name: tenant.nome.split(' ').slice(1).join(' ') || 'Sistema'
      },
      metadata: {
        tenant_id: tenant.id,
        tenant_slug: tenant.slug
      }
    };
    
    console.log("💳 [PIX] Criando pagamento:", JSON.stringify(body, null, 2));
    
    const pixPayment = await payment.create({ body });
    
    console.log("✅ [PIX] Pagamento criado:", pixPayment.id);
    
    // Registrar log de pagamento criado
    registrarLog(tenant.id, tenantSlug, "PAGAMENTO_CRIADO", {
      paymentId: pixPayment.id,
      valor: valor,
      status: "pending"
    });
    
    res.json({
      success: true,
      paymentId: pixPayment.id,
      qrCode: pixPayment.point_of_interaction?.transaction_data?.qr_code,
      qrCodeBase64: pixPayment.point_of_interaction?.transaction_data?.qr_code_base64,
      ticketUrl: pixPayment.point_of_interaction?.transaction_data?.ticket_url,
      status: pixPayment.status,
      valor: valor
    });
    
  } catch (error) {
    console.error("❌ [PIX] Erro ao criar pagamento:", error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      details: error.cause || error.response?.data
    });
  }
});

// API: Verificar status do pagamento PIX
app.get("/api/pagamento/verificar/:paymentId", async (req, res) => {
  try {
    const { paymentId } = req.params;
    
    const paymentInfo = await payment.get({ id: paymentId });
    
    console.log("🔍 [VERIFICAÇÃO] Pagamento:", paymentId, "Status:", paymentInfo.status);
    
    if (paymentInfo.status === "approved") {
      const tenantId = paymentInfo.metadata?.tenant_id;
      const tenantSlug = paymentInfo.metadata?.tenant_slug;
      
      if (tenantId) {
        const resultado = liberarCliente(tenantId);
        console.log("✅ [VERIFICAÇÃO] Cliente liberado:", resultado);
      } else if (tenantSlug) {
        tenantsDb.read();
        const tenant = tenantsDb.get("tenants").find({ slug: tenantSlug }).value();
        if (tenant) {
          const resultado = liberarCliente(tenant.id);
          console.log("✅ [VERIFICAÇÃO] Cliente liberado:", resultado);
        }
      }
    }
    
    res.json({
      success: true,
      paymentId: paymentInfo.id,
      status: paymentInfo.status,
      statusDetail: paymentInfo.status_detail
    });
    
  } catch (error) {
    console.error("❌ [VERIFICAÇÃO] Erro:", error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// API: Webhook do Mercado Pago (notificação de pagamento)
app.post("/api/webhook/mercadopago", async (req, res) => {
  try {
    console.log("🔔 [MP WEBHOOK] Notificação recebida:", JSON.stringify(req.body, null, 2));
    
    const { action, data, type } = req.body;
    
    if (type === "payment" || action === "payment.created" || action === "payment.updated") {
      const paymentId = data?.id;
      
      if (!paymentId) {
        return res.status(200).json({ received: true });
      }
      
      const paymentInfo = await payment.get({ id: paymentId });
      
      console.log("💳 [MP WEBHOOK] Pagamento consultado:", {
        id: paymentInfo.id,
        status: paymentInfo.status,
        metadata: paymentInfo.metadata
      });
      
      if (paymentInfo.status === "approved") {
        const tenantId = paymentInfo.metadata?.tenant_id;
        const tenantSlug = paymentInfo.metadata?.tenant_slug;
        
        if (tenantId) {
          const resultado = liberarCliente(tenantId);
          console.log("✅ [MP WEBHOOK] Cliente liberado:", resultado);
        } else if (tenantSlug) {
          tenantsDb.read();
          const tenant = tenantsDb.get("tenants").find({ slug: tenantSlug }).value();
          if (tenant) {
            const resultado = liberarCliente(tenant.id);
            console.log("✅ [MP WEBHOOK] Cliente liberado:", resultado);
          }
        }
      }
    }
    
    res.status(200).json({ received: true });
    
  } catch (error) {
    console.error("❌ [MP WEBHOOK] Erro:", error);
    res.status(200).json({ received: true, error: error.message });
  }
});

// Função para formatar mensagem
function formatarMensagem(indicacao, tenant, host) {
  const { indicador, cliente, localizacao, utm, arquivos } = indicacao;
  
  const replitDomain = process.env.REPLIT_DEV_DOMAIN || process.env.REPLIT_DOMAINS;
  const baseUrl = replitDomain ? `https://${replitDomain}` : `https://${host}`;

  let mensagem = `🔔 *NOVA INDICAÇÃO - ${tenant.nome}*\n\n`;

  mensagem += `📋 *ID da Indicação:* ${indicacao.id}\n`;
  mensagem += `📅 *Data:* ${new Date(indicacao.timestamp).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}\n\n`;

  mensagem += `👤 *DADOS DO INDICADOR:*\n`;
  mensagem += `Nome: ${indicador.nome}\n`;
  mensagem += `Telefone: ${indicador.telefone}\n`;
  mensagem += `E-mail: ${indicador.email}\n\n`;

  mensagem += `🏠 *DADOS DO CLIENTE:*\n`;
  mensagem += `Nome: ${cliente.nome}\n`;
  mensagem += `Telefone: ${cliente.telefone}\n`;
  mensagem += `E-mail: ${cliente.email}\n`;
  mensagem += `CPF/CNPJ: ${cliente.cpfCnpj}\n`;
  mensagem += `Tipo de Telhado: ${cliente.tipoTelhado}\n`;
  mensagem += `Observações: ${cliente.observacoes}\n\n`;

  if (localizacao.latitude !== "Não capturada") {
    mensagem += `📍 *LOCALIZAÇÃO:*\n`;
    mensagem += `Coordenadas: ${localizacao.latitude}, ${localizacao.longitude}\n`;
    mensagem += `Mapa: https://www.google.com/maps?q=${localizacao.latitude},${localizacao.longitude}\n\n`;
  }

  if (utm.source !== "Não informado") {
    mensagem += `📊 *ORIGEM (UTM):*\n`;
    mensagem += `Source: ${utm.source}\n`;
    mensagem += `Medium: ${utm.medium}\n`;
    mensagem += `Campaign: ${utm.campaign}\n\n`;
  }

  if (arquivos.fotoTelhado || arquivos.fotoPadrao || arquivos.fotoCasa || arquivos.fotoQuadro || arquivos.fotoMedidor || arquivos.fotoArea || (arquivos.fotos && arquivos.fotos.length > 0) || arquivos.fatura) {
    mensagem += `📎 *ARQUIVOS:*\n`;
    if (arquivos.fotoTelhado) {
      mensagem += `🏠 Telhado: ${baseUrl}${arquivos.fotoTelhado}\n`;
    }
    if (arquivos.fotoPadrao) {
      mensagem += `🔌 Padrão: ${baseUrl}${arquivos.fotoPadrao}\n`;
    }
    if (arquivos.fotoCasa) {
      mensagem += `🏡 Casa: ${baseUrl}${arquivos.fotoCasa}\n`;
    }
    if (arquivos.fotoQuadro) {
      mensagem += `⚡ Quadro: ${baseUrl}${arquivos.fotoQuadro}\n`;
    }
    if (arquivos.fotoMedidor) {
      mensagem += `📊 Medidor: ${baseUrl}${arquivos.fotoMedidor}\n`;
    }
    if (arquivos.fotoArea) {
      mensagem += `📐 Área: ${baseUrl}${arquivos.fotoArea}\n`;
    }
    if (arquivos.fotos && arquivos.fotos.length > 0) {
      arquivos.fotos.forEach((foto, index) => {
        mensagem += `📸 Foto ${index + 1}: ${baseUrl}${foto}\n`;
      });
    }
    if (arquivos.fatura) {
      mensagem += `📄 Fatura de Energia: ${baseUrl}${arquivos.fatura}\n`;
    }
  }

  return mensagem;
}

// Iniciar servidor
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Sistema Multi-Tenant rodando em http://0.0.0.0:${PORT}`);
  console.log(`👥 Tenants cadastrados: ${tenantsDb.get("tenants").value().length}`);
  console.log(`📊 Painel Desenvolvedor: /dev-admin`);
  console.log(`🔗 Rotas personalizadas domínio:`);
  console.log(`   / → /?tenant=lr-solucoes (Formulário LR)`);
  console.log(`   /admlr → /admin?tenant=lr-solucoes (Admin LR)`);
});
