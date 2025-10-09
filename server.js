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
    const id = req.body.indicacaoId || nanoid(10);
    const uploadPath = path.join("public", "uploads", id);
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

// Rota para criar indicação
app.post(
  "/api/indicacao",
  upload.fields([
    { name: "fotos", maxCount: 10 },
    { name: "fatura", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const id = nanoid(10);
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

    const transporter = nodemailer.createTransport(EMAIL_CONFIG);

    const mailOptions = {
      from: `${NOME_EMPRESA} <${EMAIL_CONFIG.auth.user}>`,
      to: EMAIL_DESTINO,
      subject: `Nova Indicação - ${id}`,
      text: mensagem,
      html: mensagem.replace(/\n/g, "<br>"),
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
