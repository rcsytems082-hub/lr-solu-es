const express = require("express");
const multer = require("multer");
const { nanoid } = require("nanoid");
const nodemailer = require("nodemailer");
const low = require("lowdb");
const FileSync = require("lowdb/adapters/FileSync");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = 5000;

// ====== CONFIGURAÇÕES DA EMPRESA ======
// 📞 Altere aqui o número do WhatsApp (formato: 5582999193777)
const WHATSAPP_NUMBER = "5582999193777";

// 📧 Altere aqui o e-mail que receberá as indicações
const EMAIL_DESTINO = "rcsytems082@gmail.com";

// 📧 Configure aqui o e-mail que enviará as indicações (Gmail)
// IMPORTANTE: Você precisa configurar uma senha de app no Gmail
// Acesse: https://myaccount.google.com/apppasswords
const EMAIL_CONFIG = {
  service: "gmail",
  auth: {
    user: "rcsytems082@gmail.com", // Seu e-mail Gmail
    pass: process.env.EMAIL_PASSWORD || "svfryotajpjcurjc", // Senha será configurada nas variáveis de ambiente do Replit
  },
};

// 🎨 Nome da empresa (aparece nos e-mails e mensagens)
const NOME_EMPRESA = "LR Soluções Elétricas";
// ====== FIM DAS CONFIGURAÇÕES ======

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

// Criar pasta uploads se não existir
if (!fs.existsSync("public/uploads")) {
  fs.mkdirSync("public/uploads", { recursive: true });
}

// Configurar LowDB
const adapter = new FileSync("db.json");
const db = low(adapter);
db.defaults({ indicacoes: [] }).write();

// Configurar Multer para upload de arquivos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Gerar ID uma única vez e salvar no req para usar depois
    if (!req.indicacaoId) {
      req.indicacaoId = nanoid(10);
    }
    const uploadPath = path.join("public", "uploads", req.indicacaoId);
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
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB por arquivo
  fileFilter: (req, file, cb) => {
    if (file.fieldname === "fotos") {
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

// Rota principal
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Rota do painel administrativo
app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

// API: Listar todas as indicações
app.get("/api/indicacoes", (req, res) => {
  const indicacoes = db.get("indicacoes").value();
  res.json(indicacoes);
});

// API: Exportar relatório CSV
app.get("/api/exportar-csv", (req, res) => {
  const indicacoes = db.get("indicacoes").value();
  
  // Cabeçalhos CSV
  let csv = "ID,Data,Indicador Nome,Indicador Telefone,Indicador Email,Cliente Nome,Cliente Telefone,Cliente Email,CPF/CNPJ,Tipo Telhado,Observações,Latitude,Longitude,UTM Source,UTM Medium,UTM Campaign\n";
  
  // Dados
  indicacoes.forEach(ind => {
    const linha = [
      ind.id,
      new Date(ind.timestamp).toLocaleString('pt-BR'),
      ind.indicador.nome,
      ind.indicador.telefone,
      ind.indicador.email,
      ind.cliente.nome,
      ind.cliente.telefone,
      ind.cliente.email,
      ind.cliente.cpfCnpj,
      ind.cliente.tipoTelhado,
      `"${ind.cliente.observacoes.replace(/"/g, '""')}"`, // Escape aspas
      ind.localizacao.latitude,
      ind.localizacao.longitude,
      ind.utm.source,
      ind.utm.medium,
      ind.utm.campaign
    ].join(',');
    csv += linha + '\n';
  });
  
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename=indicacoes.csv');
  res.send('\ufeff' + csv); // BOM para Excel reconhecer UTF-8
});

// Rota para criar indicação
app.post(
  "/api/indicacao",
  upload.fields([
    { name: "fotos", maxCount: 10 },
    { name: "fatura", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      // Usar o ID gerado pelo Multer
      const id = req.indicacaoId;
      const timestamp = new Date().toISOString();

      // Coletar dados do formulário
      const indicacao = {
        id,
        timestamp,
        indicador: {
          nome: req.body.indicadorNome,
          telefone: req.body.indicadorTelefone,
          email: req.body.indicadorEmail || "Não informado",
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
          fotos: req.files.fotos
            ? req.files.fotos.map((f) => `/uploads/${id}/${f.filename}`)
            : [],
          fatura: req.files.fatura
            ? `/uploads/${id}/${req.files.fatura[0].filename}`
            : null,
        },
      };

      // Salvar no banco
      db.get("indicacoes").push(indicacao).write();

      // Preparar mensagem para WhatsApp e E-mail
      const mensagem = formatarMensagem(indicacao, req.get("host"));

      res.json({
        success: true,
        id,
        mensagem,
        whatsappUrl: `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensagem)}`,
      });
    } catch (error) {
      console.error("Erro ao criar indicação:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  },
);

// Rota para enviar e-mail
app.post("/api/enviar-email", async (req, res) => {
  try {
    const { mensagem, id } = req.body;

    if (!EMAIL_CONFIG.auth.pass) {
      return res.status(400).json({
        success: false,
        error:
          "Configuração de e-mail incompleta. Configure a variável EMAIL_PASSWORD no Replit.",
      });
    }

    // Buscar indicação do banco de dados
    const indicacao = db.get("indicacoes").find({ id }).value();
    
    if (!indicacao) {
      return res.status(404).json({
        success: false,
        error: "Indicação não encontrada",
      });
    }

    const transporter = nodemailer.createTransport(EMAIL_CONFIG);

    // Criar HTML bonito com imagens embutidas
    let htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 700px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #F47B20, #FFD700); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="color: white; margin: 0;">🔔 NOVA INDICAÇÃO</h1>
          <h2 style="color: white; margin: 10px 0 0 0;">${NOME_EMPRESA}</h2>
        </div>
        
        <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
          <p><strong>📋 ID da Indicação:</strong> ${indicacao.id}</p>
          <p><strong>📅 Data:</strong> ${new Date(indicacao.timestamp).toLocaleString("pt-BR")}</p>
          
          <hr style="border: 1px solid #ddd; margin: 20px 0;">
          
          <h3 style="color: #F47B20;">👤 DADOS DO INDICADOR</h3>
          <p><strong>Nome:</strong> ${indicacao.indicador.nome}</p>
          <p><strong>Telefone:</strong> ${indicacao.indicador.telefone}</p>
          <p><strong>E-mail:</strong> ${indicacao.indicador.email}</p>
          
          <hr style="border: 1px solid #ddd; margin: 20px 0;">
          
          <h3 style="color: #F47B20;">🏠 DADOS DO CLIENTE</h3>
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
          <h3 style="color: #F47B20;">📍 LOCALIZAÇÃO</h3>
          <p><strong>Coordenadas:</strong> ${indicacao.localizacao.latitude}, ${indicacao.localizacao.longitude}</p>
          <p><a href="https://www.google.com/maps?q=${indicacao.localizacao.latitude},${indicacao.localizacao.longitude}" style="color: #F47B20;">📍 Ver no Google Maps</a></p>
      `;
    }

    if (indicacao.utm.source !== "Não informado") {
      htmlContent += `
          <hr style="border: 1px solid #ddd; margin: 20px 0;">
          <h3 style="color: #F47B20;">📊 ORIGEM (UTM)</h3>
          <p><strong>Source:</strong> ${indicacao.utm.source}</p>
          <p><strong>Medium:</strong> ${indicacao.utm.medium}</p>
          <p><strong>Campaign:</strong> ${indicacao.utm.campaign}</p>
      `;
    }

    // Preparar anexos e adicionar imagens ao HTML
    const attachments = [];
    
    if (indicacao.arquivos.fotos && indicacao.arquivos.fotos.length > 0) {
      htmlContent += `
          <hr style="border: 1px solid #ddd; margin: 20px 0;">
          <h3 style="color: #F47B20;">📸 FOTOS DO LOCAL</h3>
      `;
      
      indicacao.arquivos.fotos.forEach((foto, index) => {
        const fotoPath = path.join(__dirname, 'public', foto);
        const cid = `foto${index}@lr`;
        
        attachments.push({
          filename: path.basename(foto),
          path: fotoPath,
          cid: cid
        });
        
        htmlContent += `
          <div style="margin: 15px 0;">
            <p><strong>Foto ${index + 1}:</strong></p>
            <img src="cid:${cid}" style="max-width: 100%; height: auto; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
          </div>
        `;
      });
    }

    if (indicacao.arquivos.fatura) {
      const faturaPath = path.join(__dirname, 'public', indicacao.arquivos.fatura);
      const faturaExt = path.extname(indicacao.arquivos.fatura).toLowerCase();
      
      htmlContent += `
          <hr style="border: 1px solid #ddd; margin: 20px 0;">
          <h3 style="color: #F47B20;">📄 FATURA DE ENERGIA</h3>
      `;
      
      if (faturaExt === '.pdf') {
        // Se for PDF, anexar mas não embutir
        attachments.push({
          filename: path.basename(indicacao.arquivos.fatura),
          path: faturaPath
        });
        htmlContent += `<p>📎 Fatura em anexo (PDF)</p>`;
      } else {
        // Se for imagem, embutir no e-mail
        const cidFatura = 'fatura@lr';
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
      from: `${NOME_EMPRESA} <${EMAIL_CONFIG.auth.user}>`,
      to: EMAIL_DESTINO,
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

// Função para formatar mensagem
function formatarMensagem(indicacao, host) {
  const { indicador, cliente, localizacao, utm, arquivos } = indicacao;
  
  // Usar domínio do Replit ou host fornecido
  const replitDomain = process.env.REPLIT_DEV_DOMAIN || process.env.REPLIT_DOMAINS;
  const baseUrl = replitDomain ? `https://${replitDomain}` : `https://${host}`;

  let mensagem = `🔔 *NOVA INDICAÇÃO - ${NOME_EMPRESA}*\n\n`;

  mensagem += `📋 *ID da Indicação:* ${indicacao.id}\n`;
  mensagem += `📅 *Data:* ${new Date(indicacao.timestamp).toLocaleString("pt-BR")}\n\n`;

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

  if (arquivos.fotos.length > 0 || arquivos.fatura) {
    mensagem += `📎 *ARQUIVOS:*\n`;
    if (arquivos.fotos.length > 0) {
      arquivos.fotos.forEach((foto, index) => {
        mensagem += `Foto ${index + 1}: ${baseUrl}${foto}\n`;
      });
    }
    if (arquivos.fatura) {
      mensagem += `Fatura de Energia: ${baseUrl}${arquivos.fatura}\n`;
    }
  }

  return mensagem;
}

// Iniciar servidor
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Sistema de Indicações rodando em http://0.0.0.0:${PORT}`);
  console.log(`📱 WhatsApp configurado: ${WHATSAPP_NUMBER}`);
  console.log(`📧 E-mail configurado: ${EMAIL_DESTINO}`);
});
