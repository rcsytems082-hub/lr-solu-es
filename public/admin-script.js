// Variáveis globais
let todasIndicacoes = [];
const urlParams = new URLSearchParams(window.location.search);
const tenant = urlParams.get('tenant') || 'lr-solucoes';

// Carregar indicações ao iniciar
document.addEventListener('DOMContentLoaded', async () => {
    await carregarIndicacoes();
    configurarFiltros();
});

// Carregar indicações da API
async function carregarIndicacoes() {
    const loading = document.getElementById('loading');
    const lista = document.getElementById('listaIndicacoes');
    
    try {
        loading.classList.remove('hidden');
        
        const response = await fetch(`/api/indicacoes?tenant=${tenant}`);
        
        if (!response.ok) {
            const errorData = await response.json();
            loading.classList.add('hidden');
            
            if (response.status === 403 || response.status === 404) {
                lista.innerHTML = `
                    <div style="text-align: center; padding: 40px; background: white; border-radius: 15px; margin: 20px;">
                        <h2 style="color: #F47B20; margin-bottom: 20px;">🔒 Acesso Restrito</h2>
                        <p style="font-size: 18px; margin-bottom: 10px;">${errorData.error || 'Acesso negado'}</p>
                        <p style="color: #666; margin-top: 20px;">${errorData.upgrade || 'Entre em contato com o suporte'}</p>
                        <button onclick="window.location.href='/?tenant=${tenant}'" style="margin-top: 30px; padding: 15px 30px; background: #F47B20; color: white; border: none; border-radius: 10px; font-size: 16px; cursor: pointer;">
                            ← Voltar ao Formulário
                        </button>
                    </div>
                `;
                return;
            }
        }
        
        todasIndicacoes = await response.json();
        
        // Ordenar por data (mais recentes primeiro)
        todasIndicacoes.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        
        atualizarEstatisticas();
        renderizarIndicacoes(todasIndicacoes);
        
        loading.classList.add('hidden');
    } catch (error) {
        console.error('Erro ao carregar indicações:', error);
        lista.innerHTML = '<p style="text-align: center; color: red;">Erro ao carregar indicações</p>';
        loading.classList.add('hidden');
    }
}

// Atualizar estatísticas
function atualizarEstatisticas() {
    const total = todasIndicacoes.length;
    const totalFotos = todasIndicacoes.reduce((acc, ind) => {
        let count = 0;
        if (ind.arquivos.fotoTelhado) count++;
        if (ind.arquivos.fotoPadrao) count++;
        if (ind.arquivos.fotoCasa) count++;
        if (ind.arquivos.fotoQuadro) count++;
        if (ind.arquivos.fotoMedidor) count++;
        if (ind.arquivos.fotoArea) count++;
        if (ind.arquivos.fotos) count += ind.arquivos.fotos.length;
        return acc + count;
    }, 0);
    
    const hoje = new Date().toLocaleDateString('pt-BR');
    const indicacoesHoje = todasIndicacoes.filter(ind => {
        const dataInd = new Date(ind.timestamp).toLocaleDateString('pt-BR');
        return dataInd === hoje;
    }).length;
    
    const comLocalizacao = todasIndicacoes.filter(ind => 
        ind.localizacao.latitude !== 'Não capturada'
    ).length;
    
    document.getElementById('totalIndicacoes').textContent = total;
    document.getElementById('totalFotos').textContent = totalFotos;
    document.getElementById('indicacoesHoje').textContent = indicacoesHoje;
    document.getElementById('comLocalizacao').textContent = comLocalizacao;
}

// Renderizar indicações
function renderizarIndicacoes(indicacoes) {
    const lista = document.getElementById('listaIndicacoes');
    
    if (indicacoes.length === 0) {
        lista.innerHTML = '<p style="text-align: center; padding: 40px; background: white; border-radius: 15px;">Nenhuma indicação encontrada</p>';
        return;
    }
    
    lista.innerHTML = indicacoes.map(ind => `
        <div class="indicacao-card">
            <div class="indicacao-header">
                <span class="indicacao-id">ID: ${ind.id}</span>
                <span class="indicacao-data">📅 ${new Date(ind.timestamp).toLocaleString('pt-BR')}</span>
            </div>
            
            <div class="indicacao-content">
                <div class="dados-grupo">
                    <h4>👤 Indicador</h4>
                    <p><strong>Nome:</strong> ${ind.indicador.nome}</p>
                    <p><strong>Telefone:</strong> ${ind.indicador.telefone}</p>
                    <p><strong>E-mail:</strong> ${ind.indicador.email}</p>
                </div>
                
                <div class="dados-grupo">
                    <h4>🏠 Cliente</h4>
                    <p><strong>Nome:</strong> ${ind.cliente.nome}</p>
                    <p><strong>Telefone:</strong> ${ind.cliente.telefone}</p>
                    <p><strong>E-mail:</strong> ${ind.cliente.email}</p>
                    <p><strong>CPF/CNPJ:</strong> ${ind.cliente.cpfCnpj}</p>
                    <p><strong>Telhado:</strong> ${ind.cliente.tipoTelhado}</p>
                    ${ind.cliente.observacoes !== 'Sem observações' ? `<p><strong>Obs:</strong> ${ind.cliente.observacoes}</p>` : ''}
                </div>
            </div>
            
            ${(ind.arquivos.fotoTelhado || ind.arquivos.fotoPadrao || ind.arquivos.fotoCasa || ind.arquivos.fotoQuadro || ind.arquivos.fotoMedidor || ind.arquivos.fotoArea || (ind.arquivos.fotos && ind.arquivos.fotos.length > 0)) ? `
                <div class="indicacao-fotos">
                    <h4>📸 Fotos do Local</h4>
                    <div class="fotos-grid">
                        ${ind.arquivos.fotoTelhado ? `
                            <div class="foto-item">
                                <img src="${ind.arquivos.fotoTelhado}" class="foto-thumbnail" alt="Telhado" onclick="window.open('${ind.arquivos.fotoTelhado}', '_blank')">
                                <span class="foto-label">🏠 Telhado</span>
                            </div>
                        ` : ''}
                        ${ind.arquivos.fotoPadrao ? `
                            <div class="foto-item">
                                <img src="${ind.arquivos.fotoPadrao}" class="foto-thumbnail" alt="Padrão" onclick="window.open('${ind.arquivos.fotoPadrao}', '_blank')">
                                <span class="foto-label">🔌 Padrão</span>
                            </div>
                        ` : ''}
                        ${ind.arquivos.fotoCasa ? `
                            <div class="foto-item">
                                <img src="${ind.arquivos.fotoCasa}" class="foto-thumbnail" alt="Casa" onclick="window.open('${ind.arquivos.fotoCasa}', '_blank')">
                                <span class="foto-label">🏡 Casa</span>
                            </div>
                        ` : ''}
                        ${ind.arquivos.fotoQuadro ? `
                            <div class="foto-item">
                                <img src="${ind.arquivos.fotoQuadro}" class="foto-thumbnail" alt="Quadro" onclick="window.open('${ind.arquivos.fotoQuadro}', '_blank')">
                                <span class="foto-label">⚡ Quadro</span>
                            </div>
                        ` : ''}
                        ${ind.arquivos.fotoMedidor ? `
                            <div class="foto-item">
                                <img src="${ind.arquivos.fotoMedidor}" class="foto-thumbnail" alt="Medidor" onclick="window.open('${ind.arquivos.fotoMedidor}', '_blank')">
                                <span class="foto-label">📊 Medidor</span>
                            </div>
                        ` : ''}
                        ${ind.arquivos.fotoArea ? `
                            <div class="foto-item">
                                <img src="${ind.arquivos.fotoArea}" class="foto-thumbnail" alt="Área" onclick="window.open('${ind.arquivos.fotoArea}', '_blank')">
                                <span class="foto-label">📐 Área</span>
                            </div>
                        ` : ''}
                        ${ind.arquivos.fotos && ind.arquivos.fotos.length > 0 ? ind.arquivos.fotos.map(foto => `
                            <div class="foto-item">
                                <img src="${foto}" class="foto-thumbnail" alt="Foto" onclick="window.open('${foto}', '_blank')">
                                <span class="foto-label">📸 Foto</span>
                            </div>
                        `).join('') : ''}
                    </div>
                </div>
            ` : ''}
            
            ${ind.arquivos.fatura ? `
                <div class="indicacao-fotos" style="margin-top: 15px;">
                    <h4>📄 Fatura de Energia</h4>
                    <a href="${ind.arquivos.fatura}" target="_blank" class="btn-action" style="background: var(--laranja); color: white;">Ver Fatura</a>
                </div>
            ` : ''}
            
            <div class="indicacao-actions">
                <a href="https://wa.me/55${ind.cliente.telefone.replace(/\D/g, '')}" target="_blank" class="btn-action btn-whatsapp">
                    📱 WhatsApp Cliente
                </a>
                ${ind.localizacao.latitude !== 'Não capturada' ? `
                    <a href="https://www.google.com/maps?q=${ind.localizacao.latitude},${ind.localizacao.longitude}" target="_blank" class="btn-action btn-maps">
                        📍 Ver Localização
                    </a>
                ` : ''}
                ${ind.utm.source !== 'Não informado' ? `
                    <span class="btn-action" style="background: var(--amarelo); color: var(--preto); cursor: default;">
                        📊 ${ind.utm.source} / ${ind.utm.medium}
                    </span>
                ` : ''}
            </div>
        </div>
    `).join('');
}

// Configurar filtros
function configurarFiltros() {
    const filtroNome = document.getElementById('filtroNome');
    const filtroTelhado = document.getElementById('filtroTelhado');
    
    filtroNome.addEventListener('input', aplicarFiltros);
    filtroTelhado.addEventListener('change', aplicarFiltros);
}

// Aplicar filtros
function aplicarFiltros() {
    const filtroNome = document.getElementById('filtroNome').value.toLowerCase();
    const filtroTelhado = document.getElementById('filtroTelhado').value;
    
    let indicacoesFiltradas = todasIndicacoes;
    
    // Filtrar por nome
    if (filtroNome) {
        indicacoesFiltradas = indicacoesFiltradas.filter(ind => 
            ind.indicador.nome.toLowerCase().includes(filtroNome) ||
            ind.cliente.nome.toLowerCase().includes(filtroNome)
        );
    }
    
    // Filtrar por tipo de telhado
    if (filtroTelhado) {
        indicacoesFiltradas = indicacoesFiltradas.filter(ind => 
            ind.cliente.tipoTelhado === filtroTelhado
        );
    }
    
    renderizarIndicacoes(indicacoesFiltradas);
}

// Exportar CSV
document.getElementById('btnExportar').addEventListener('click', () => {
    window.location.href = `/api/exportar-csv?tenant=${tenant}`;
});

// ========== VERIFICAÇÃO DE STATUS EM TEMPO REAL ==========
// Verifica o status da conta a cada 3 segundos
// Se a conta for bloqueada, redireciona automaticamente
let verificadorStatus = setInterval(async () => {
    try {
        const response = await fetch(`/api/tenant/status?tenant=${tenant}`);
        const result = await response.json();
        
        if (!result.found || result.status !== 'ativo') {
            clearInterval(verificadorStatus);
            const status = result.status || 'notfound';
            const valor = result.valorMensal || 0;
            window.location.href = `/blocked.html?tenant=${tenant}&status=${status}&valor=${valor}&origin=admin`;
        }
    } catch (error) {
        console.error('Erro ao verificar status:', error);
    }
}, 3000); // Verifica a cada 3 segundos
