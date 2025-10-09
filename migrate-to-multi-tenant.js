const low = require("lowdb");
const FileSync = require("lowdb/adapters/FileSync");
const fs = require("fs");
const path = require("path");

console.log("🚀 Iniciando migração para sistema multi-tenant...\n");

// Carregar dados antigos
const dbAntigo = low(new FileSync("db.json"));
const indicacoesAntigas = dbAntigo.get("indicacoes").value();

console.log(`📊 Encontradas ${indicacoesAntigas.length} indicações para migrar\n`);

// Criar pasta data se não existir
if (!fs.existsSync("data")) {
  fs.mkdirSync("data", { recursive: true });
}

// Carregar ou criar banco novo
const dbNovo = low(new FileSync("data/indicacoes.json"));
dbNovo.defaults({ indicacoes: [] }).write();

// Migrar indicações adicionando tenantId
let migradas = 0;
let erros = 0;

indicacoesAntigas.forEach((indicacao, index) => {
  try {
    // Adicionar tenantId e tenantSlug
    const indicacaoMigrada = {
      ...indicacao,
      tenantId: "lr-solucoes",
      tenantSlug: "lr-solucoes"
    };
    
    // Mover arquivos para nova estrutura de pastas
    if (indicacao.arquivos && indicacao.arquivos.fotos) {
      indicacaoMigrada.arquivos.fotos = indicacao.arquivos.fotos.map(foto => {
        const oldPath = path.join(__dirname, 'public', foto);
        const newPath = foto.replace('/uploads/', '/uploads/lr-solucoes/');
        const newFullPath = path.join(__dirname, 'public', newPath);
        
        // Criar diretório se não existir
        const dir = path.dirname(newFullPath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        
        // Copiar arquivo
        if (fs.existsSync(oldPath)) {
          fs.copyFileSync(oldPath, newFullPath);
        }
        
        return newPath;
      });
    }
    
    if (indicacao.arquivos && indicacao.arquivos.fatura) {
      const oldPath = path.join(__dirname, 'public', indicacao.arquivos.fatura);
      const newPath = indicacao.arquivos.fatura.replace('/uploads/', '/uploads/lr-solucoes/');
      const newFullPath = path.join(__dirname, 'public', newPath);
      
      const dir = path.dirname(newFullPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      if (fs.existsSync(oldPath)) {
        fs.copyFileSync(oldPath, newFullPath);
      }
      
      indicacaoMigrada.arquivos.fatura = newPath;
    }
    
    // Adicionar ao banco novo
    dbNovo.get("indicacoes").push(indicacaoMigrada).write();
    migradas++;
    
    console.log(`✅ [${index + 1}/${indicacoesAntigas.length}] Migrada: ${indicacao.id}`);
  } catch (error) {
    console.error(`❌ Erro ao migrar ${indicacao.id}:`, error.message);
    erros++;
  }
});

console.log(`\n✨ Migração concluída!`);
console.log(`📊 Total: ${indicacoesAntigas.length}`);
console.log(`✅ Migradas: ${migradas}`);
console.log(`❌ Erros: ${erros}`);

// Criar backup do db antigo
const backupPath = `db.backup.${Date.now()}.json`;
fs.copyFileSync("db.json", backupPath);
console.log(`\n💾 Backup criado: ${backupPath}`);

console.log(`\n🎉 Pronto! Agora você pode usar o server-multi.js`);
console.log(`\n📝 Para ativar, atualize o workflow para usar: node server-multi.js`);
