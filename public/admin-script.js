// Variáveis globais
let todasIndicacoes = [];
const urlParams = new URLSearchParams(window.location.search);
const tenant = urlParams.get('tenant') || 'lr-solucoes';

// Função de segurança para escapar HTML e prevenir XSS
function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return String(text).replace(/[&<>"']/g, m => map[m]);
}

// Carregar indicações ao iniciar
document.addEventListener('DOMContentLoaded', async () => {
    await carregarIndicacoes();
    configurarFiltros();
    configurarModalAtendimento();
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
    
    const hoje = new Date().toLocaleDateString('pt-BR');
    const indicacoesHoje = todasIndicacoes.filter(ind => {
        const dataInd = new Date(ind.timestamp).toLocaleDateString('pt-BR');
        return dataInd === hoje;
    }).length;
    
    const totalPendentes = todasIndicacoes.filter(ind => 
        !ind.atendimento || ind.atendimento.status === 'pendente'
    ).length;
    
    const totalAtendidos = todasIndicacoes.filter(ind => 
        ind.atendimento && ind.atendimento.status === 'atendido'
    ).length;
    
    document.getElementById('totalIndicacoes').textContent = total;
    document.getElementById('totalPendentes').textContent = totalPendentes;
    document.getElementById('totalAtendidos').textContent = totalAtendidos;
    document.getElementById('indicacoesHoje').textContent = indicacoesHoje;
}

// Renderizar indicações
function renderizarIndicacoes(indicacoes) {
    const lista = document.getElementById('listaIndicacoes');
    
    if (indicacoes.length === 0) {
        lista.innerHTML = '<p style="text-align: center; padding: 40px; background: white; border-radius: 15px;">Nenhuma indicação encontrada</p>';
        return;
    }
    
    lista.innerHTML = indicacoes.map(ind => {
        const status = ind.atendimento?.status || 'pendente';
        const statusLabels = {
            'pendente': '⏳ Pendente',
            'atendido': '✅ Atendido',
            'nao_atendido': '❌ Não Atendido'
        };
        
        return `
        <div class="indicacao-card">
            <div class="indicacao-header">
                <div>
                    <span class="indicacao-id">ID: ${escapeHtml(ind.id)}</span>
                    <span class="status-badge status-${status}">${statusLabels[status]}</span>
                </div>
                <span class="indicacao-data">📅 ${new Date(ind.timestamp).toLocaleString('pt-BR')}</span>
            </div>
            
            <div class="indicacao-content">
                <div class="dados-grupo">
                    <h4>👤 Indicador</h4>
                    <p><strong>Nome:</strong> ${escapeHtml(ind.indicador.nome)}</p>
                    <p><strong>Telefone:</strong> ${escapeHtml(ind.indicador.telefone)}</p>
                    <p><strong>E-mail:</strong> ${escapeHtml(ind.indicador.email)}</p>
                </div>
                
                <div class="dados-grupo">
                    <h4>🏠 Cliente</h4>
                    <p><strong>Nome:</strong> ${escapeHtml(ind.cliente.nome)}</p>
                    <p><strong>Telefone:</strong> ${escapeHtml(ind.cliente.telefone)}</p>
                    <p><strong>E-mail:</strong> ${escapeHtml(ind.cliente.email)}</p>
                    <p><strong>CPF/CNPJ:</strong> ${escapeHtml(ind.cliente.cpfCnpj)}</p>
                    <p><strong>Telhado:</strong> ${escapeHtml(ind.cliente.tipoTelhado)}</p>
                    ${ind.cliente.observacoes !== 'Sem observações' ? `<p><strong>Obs:</strong> ${escapeHtml(ind.cliente.observacoes)}</p>` : ''}
                </div>
            </div>
            
            ${ind.atendimento && ind.atendimento.status !== 'pendente' ? `
                <div class="atendimento-info">
                    <h4>📋 Informações de Atendimento</h4>
                    <p><strong>Responsável:</strong> ${escapeHtml(ind.atendimento.responsavel)}</p>
                    <p><strong>Data:</strong> ${new Date(ind.atendimento.data).toLocaleString('pt-BR')}</p>
                    <p><strong>Observações:</strong> ${escapeHtml(ind.atendimento.observacoes)}</p>
                </div>
            ` : ''}
            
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
                ${status === 'pendente' ? `
                    <button class="btn-status btn-status-atendido" onclick="abrirModalAtendimento('${ind.id}', 'atendido')">
                        ✅ Marcar como Atendido
                    </button>
                    <button class="btn-status btn-status-nao-atendido" onclick="abrirModalAtendimento('${ind.id}', 'nao_atendido')">
                        ❌ Não Atendido
                    </button>
                ` : ''}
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
    `}).join('');
}

// Configurar filtros
function configurarFiltros() {
    const filtroNome = document.getElementById('filtroNome');
    const filtroTelhado = document.getElementById('filtroTelhado');
    const filtroStatus = document.getElementById('filtroStatus');
    
    filtroNome.addEventListener('input', aplicarFiltros);
    filtroTelhado.addEventListener('change', aplicarFiltros);
    filtroStatus.addEventListener('change', aplicarFiltros);
}

// Aplicar filtros
function aplicarFiltros() {
    const filtroNome = document.getElementById('filtroNome').value.toLowerCase();
    const filtroTelhado = document.getElementById('filtroTelhado').value;
    const filtroStatus = document.getElementById('filtroStatus').value;
    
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
    
    // Filtrar por status
    if (filtroStatus) {
        indicacoesFiltradas = indicacoesFiltradas.filter(ind => {
            const status = ind.atendimento?.status || 'pendente';
            return status === filtroStatus;
        });
    }
    
    renderizarIndicacoes(indicacoesFiltradas);
}

// Configurar Modal de Atendimento
function configurarModalAtendimento() {
    const form = document.getElementById('formAtendimento');
    form.addEventListener('submit', salvarAtendimento);
}

// Abrir Modal de Atendimento
function abrirModalAtendimento(indicacaoId, status) {
    const modal = document.getElementById('modalAtendimento');
    const titulo = document.getElementById('modalTitulo');
    const grupoResponsavel = document.getElementById('grupoResponsavel');
    const grupoObservacoes = document.getElementById('grupoObservacoes');
    
    document.getElementById('atendimentoIndicacaoId').value = indicacaoId;
    document.getElementById('atendimentoStatus').value = status;
    document.getElementById('atendimentoResponsavel').value = '';
    document.getElementById('atendimentoObservacoes').value = '';
    
    if (status === 'atendido') {
        titulo.textContent = '✅ Registrar Atendimento';
        grupoResponsavel.style.display = 'block';
        grupoObservacoes.style.display = 'block';
        document.getElementById('atendimentoResponsavel').required = true;
        document.getElementById('atendimentoObservacoes').required = true;
    } else {
        titulo.textContent = '❌ Marcar como Não Atendido';
        grupoResponsavel.style.display = 'block';
        grupoObservacoes.querySelector('label').textContent = 'Motivo *';
        document.getElementById('atendimentoObservacoes').placeholder = 'Ex: Cliente não atende, número errado, desistiu...';
    }
    
    modal.classList.add('show');
}

// Fechar Modal
function fecharModalAtendimento() {
    const modal = document.getElementById('modalAtendimento');
    modal.classList.remove('show');
}

// Salvar Atendimento
async function salvarAtendimento(e) {
    e.preventDefault();
    
    const indicacaoId = document.getElementById('atendimentoIndicacaoId').value;
    const status = document.getElementById('atendimentoStatus').value;
    const responsavel = document.getElementById('atendimentoResponsavel').value;
    const observacoes = document.getElementById('atendimentoObservacoes').value;
    
    try {
        const response = await fetch('/api/atendimento', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                tenant,
                indicacaoId,
                status,
                responsavel,
                observacoes
            })
        });
        
        if (response.ok) {
            fecharModalAtendimento();
            await carregarIndicacoes();
            alert('✅ Atendimento registrado com sucesso!');
        } else {
            alert('❌ Erro ao salvar atendimento');
        }
    } catch (error) {
        console.error('Erro ao salvar atendimento:', error);
        alert('❌ Erro ao salvar atendimento');
    }
}

// Exportar CSV
document.getElementById('btnExportar').addEventListener('click', () => {
    window.location.href = `/api/exportar-csv?tenant=${tenant}`;
});

// Logout
document.getElementById('btnLogout').addEventListener('click', () => {
    if (confirm('Deseja realmente sair do painel administrativo?')) {
        window.location.href = `/api/admin-logout?tenant=${tenant}`;
    }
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

// ========== ATUALIZAÇÃO AUTOMÁTICA DE INDICAÇÕES ==========
// Verifica novas indicações a cada 5 segundos
let totalIndicacoesAnterior = todasIndicacoes.length;

setInterval(async () => {
    try {
        const response = await fetch(`/api/indicacoes?tenant=${tenant}`);
        
        if (response.ok) {
            const indicacoesAtualizadas = await response.json();
            
            // Verifica se há novas indicações
            if (indicacoesAtualizadas.length > totalIndicacoesAnterior) {
                const novasIndicacoes = indicacoesAtualizadas.length - totalIndicacoesAnterior;
                
                // Atualizar dados
                todasIndicacoes = indicacoesAtualizadas;
                todasIndicacoes.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
                
                // Atualizar interface
                atualizarEstatisticas();
                renderizarIndicacoes(todasIndicacoes);
                
                // Notificação visual
                mostrarNotificacaoNovaIndicacao(novasIndicacoes);
                
                // Atualizar total anterior
                totalIndicacoesAnterior = indicacoesAtualizadas.length;
            } else if (indicacoesAtualizadas.length !== todasIndicacoes.length || JSON.stringify(indicacoesAtualizadas) !== JSON.stringify(todasIndicacoes)) {
                // Atualização de status ou dados existentes
                todasIndicacoes = indicacoesAtualizadas;
                todasIndicacoes.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
                atualizarEstatisticas();
                renderizarIndicacoes(todasIndicacoes);
                totalIndicacoesAnterior = indicacoesAtualizadas.length;
            }
        }
    } catch (error) {
        console.error('Erro ao verificar novas indicações:', error);
    }
}, 5000); // Verifica a cada 5 segundos

// Mostrar notificação de nova indicação
function mostrarNotificacaoNovaIndicacao(quantidade) {
    const notificacao = document.createElement('div');
    notificacao.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #10b981, #059669);
        color: white;
        padding: 20px 30px;
        border-radius: 12px;
        box-shadow: 0 10px 30px rgba(16, 185, 129, 0.4);
        z-index: 10000;
        font-weight: 600;
        font-size: 16px;
        animation: slideIn 0.5s ease;
        display: flex;
        align-items: center;
        gap: 12px;
    `;
    
    const mensagem = quantidade === 1 ? '🎉 Nova indicação recebida!' : `🎉 ${quantidade} novas indicações recebidas!`;
    notificacao.innerHTML = `
        <span style="font-size: 24px;">📋</span>
        <span>${mensagem}</span>
    `;
    
    document.body.appendChild(notificacao);
    
    // Tocar som (se o navegador permitir)
    try {
        const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQlBmuDyvGwhBTWH0fPTgjMGHm7A7+OZSA0PVKvi7KtZGQ==');
        audio.volume = 0.3;
        audio.play().catch(() => {}); // Ignora erro se o navegador bloquear
    } catch (e) {}
    
    // Remover após 4 segundos
    setTimeout(() => {
        notificacao.style.animation = 'slideOut 0.5s ease';
        setTimeout(() => {
            notificacao.remove();
        }, 500);
    }, 4000);
}

// Adicionar animações CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);
