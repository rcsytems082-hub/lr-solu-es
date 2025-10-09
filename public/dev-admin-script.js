let tenants = [];
let todasIndicacoes = [];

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

// Função de Logout
function fazerLogout() {
    if (confirm('Tem certeza que deseja sair do Painel Master?')) {
        window.location.href = '/api/logout';
    }
}

// Função para copiar texto
function copiarTexto(elementId, mensagem) {
    const elemento = document.getElementById(elementId);
    const texto = elemento.textContent;
    
    navigator.clipboard.writeText(texto).then(() => {
        alert(mensagem || 'Texto copiado!');
    }).catch(err => {
        console.error('Erro ao copiar:', err);
        alert('Erro ao copiar texto');
    });
}

// Função para mostrar/ocultar credenciais
function toggleCredenciais(elementId) {
    const elemento = document.getElementById(elementId);
    if (elemento.style.display === 'none' || elemento.style.display === '') {
        elemento.style.display = 'block';
    } else {
        elemento.style.display = 'none';
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    await carregarDados();
    
    // Auto-atualizar a cada 5 segundos
    setInterval(async () => {
        await carregarDados();
    }, 5000);
});

async function carregarDados() {
    try {
        const [tenantsRes, indicacoesRes] = await Promise.all([
            fetch('/api/dev/tenants'),
            fetch('/api/dev/all-indicacoes')
        ]);
        
        tenants = await tenantsRes.json();
        todasIndicacoes = await indicacoesRes.json();
        
        atualizarEstatisticas();
        renderizarTenants();
        popularFiltroLogs();
    } catch (error) {
        console.error('Erro ao carregar dados:', error);
    }
}

function atualizarEstatisticas() {
    const totalClientes = tenants.length;
    const clientesAtivos = tenants.filter(t => t.status === 'ativo').length;
    const clientesPro = tenants.filter(t => t.plano === 'PRO').length;
    const totalIndicacoes = todasIndicacoes.length;
    
    document.getElementById('totalClientes').textContent = totalClientes;
    document.getElementById('clientesAtivos').textContent = clientesAtivos;
    document.getElementById('clientesPro').textContent = clientesPro;
    document.getElementById('totalIndicacoes').textContent = totalIndicacoes;
}

function renderizarTenants() {
    const grid = document.getElementById('tenantsGrid');
    
    if (tenants.length === 0) {
        grid.innerHTML = '<p style="text-align: center; color: white;">Nenhum cliente cadastrado</p>';
        return;
    }
    
    grid.innerHTML = tenants.map(tenant => {
        const indicacoesTenant = todasIndicacoes.filter(i => i.tenantId === tenant.id).length;
        const statusBadge = tenant.status === 'ativo' ? 'badge-ativo' : 
                           tenant.status === 'bloqueado' ? 'badge-bloqueado' : 'badge-inativo';
        const planoBadge = tenant.plano === 'PRO' ? 'badge-pro' : 'badge-basic';
        
        return `
            <div class="tenant-card">
                <div class="tenant-header">
                    <div class="tenant-info">
                        <h3>${escapeHtml(tenant.nome)}</h3>
                        <p style="color: #64748b; font-size: 0.9rem;">${escapeHtml(tenant.slug)}</p>
                    </div>
                    <div class="tenant-badges">
                        <span class="badge ${planoBadge}">${escapeHtml(tenant.plano)}</span>
                        <span class="badge ${statusBadge}">${escapeHtml(tenant.status.toUpperCase())}</span>
                    </div>
                </div>
                
                <div class="tenant-details">
                    <div class="detail-item">
                        <label>WhatsApp</label>
                        <strong>${escapeHtml(tenant.whatsapp)}</strong>
                    </div>
                    <div class="detail-item">
                        <label>E-mail</label>
                        <strong>${escapeHtml(tenant.email)}</strong>
                    </div>
                    <div class="detail-item">
                        <label>Indicações</label>
                        <strong>${indicacoesTenant}</strong>
                    </div>
                    <div class="detail-item">
                        <label>Vencimento</label>
                        <strong>${new Date(tenant.dataVencimento || tenant.dataExpiracao).toLocaleDateString('pt-BR')}</strong>
                    </div>
                    <div class="detail-item">
                        <label>Valor Mensal</label>
                        <strong>R$ ${(tenant.valorMensal || 0).toFixed(2)}</strong>
                    </div>
                    ${tenant.ultimoPagamento ? `
                        <div class="detail-item" style="grid-column: span 2; background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 15px; border-radius: 10px; margin-top: 10px;">
                            <label style="color: rgba(255,255,255,0.9); font-size: 0.85rem;">✅ Último Pagamento</label>
                            <strong style="font-size: 1.1rem;">${new Date(tenant.ultimoPagamento).toLocaleDateString('pt-BR')} - R$ ${(tenant.valorMensal || 0).toFixed(2)}</strong>
                        </div>
                    ` : ''}
                </div>
                
                ${tenant.adminCredentials ? `
                    <div style="position: relative;">
                        <button onclick="toggleCredenciais('cred-${escapeHtml(tenant.id)}')" style="position: absolute; top: -45px; right: 0; background: rgba(249, 115, 22, 0.2); border: 1px solid rgba(249, 115, 22, 0.4); padding: 6px 12px; border-radius: 6px; cursor: pointer; color: #f97316; font-size: 0.75rem; font-weight: 600; display: flex; align-items: center; gap: 5px; transition: all 0.2s;">
                            🔐 Login
                        </button>
                        <div id="cred-${escapeHtml(tenant.id)}" style="display: none; position: absolute; top: -45px; right: 80px; background: white; border: 2px solid #f97316; padding: 12px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); z-index: 100; min-width: 280px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                                <span style="font-size: 0.8rem; font-weight: 600; color: #f97316;">🔐 Credenciais Admin</span>
                                <button onclick="toggleCredenciais('cred-${escapeHtml(tenant.id)}')" style="background: none; border: none; cursor: pointer; font-size: 1.2rem; color: #999;">×</button>
                            </div>
                            <div style="background: #f9fafb; padding: 8px; border-radius: 4px; margin-bottom: 8px;">
                                <label style="font-size: 0.7rem; color: #666; display: block; margin-bottom: 3px;">Usuário</label>
                                <div style="display: flex; justify-content: space-between; align-items: center;">
                                    <span id="user-${escapeHtml(tenant.id)}" style="font-family: 'Courier New', monospace; font-size: 0.85rem; font-weight: 600;">${escapeHtml(tenant.adminCredentials.username)}</span>
                                    <button onclick="copiarTexto('user-${escapeHtml(tenant.id)}', 'Copiado!')" style="background: #f97316; border: none; padding: 3px 8px; border-radius: 3px; cursor: pointer; color: white; font-size: 0.7rem;">📋</button>
                                </div>
                            </div>
                            <div style="background: #f9fafb; padding: 8px; border-radius: 4px; margin-bottom: 8px;">
                                <label style="font-size: 0.7rem; color: #666; display: block; margin-bottom: 3px;">Senha</label>
                                <div style="display: flex; justify-content: space-between; align-items: center;">
                                    <span id="pass-${escapeHtml(tenant.id)}" style="font-family: 'Courier New', monospace; font-size: 0.85rem; font-weight: 600;">${escapeHtml(tenant.adminCredentials.password)}</span>
                                    <button onclick="copiarTexto('pass-${escapeHtml(tenant.id)}', 'Copiado!')" style="background: #f97316; border: none; padding: 3px 8px; border-radius: 3px; cursor: pointer; color: white; font-size: 0.7rem;">📋</button>
                                </div>
                            </div>
                            <a href="${tenant.adminCredentials.loginUrl}" target="_blank" style="display: block; text-align: center; background: #f97316; color: white; padding: 6px; border-radius: 4px; text-decoration: none; font-weight: 600; font-size: 0.75rem;">Abrir Login</a>
                        </div>
                    </div>
                ` : ''}
                
                <div class="tenant-actions">
                    <a href="/admin?tenant=${tenant.slug}" target="_blank" class="btn btn-sm btn-primary">
                        📊 Ver Admin
                    </a>
                    <a href="/?tenant=${tenant.slug}" target="_blank" class="btn btn-sm btn-secondary">
                        📝 Ver Formulário
                    </a>
                    <button onclick="editarCobranca('${escapeHtml(tenant.id)}', '${escapeHtml(tenant.dataVencimento || tenant.dataExpiracao)}', ${tenant.valorMensal || 0})" class="btn btn-sm" style="background: linear-gradient(135deg, var(--dourado-rc), #f4d03f); color: white;">
                        💰 Editar Cobrança
                    </button>
                    ${tenant.status === 'ativo' ? `
                        <button onclick="cobrarAgora('${escapeHtml(tenant.id)}', '${escapeHtml(tenant.slug)}', '${escapeHtml(tenant.nome)}')" class="btn btn-sm" style="background: linear-gradient(135deg, #dc2626, #ef4444); color: white; font-weight: 600;">
                            💳 Cobrar Agora
                        </button>
                        <button onclick="alterarStatus('${escapeHtml(tenant.id)}', 'bloqueado')" class="btn btn-sm btn-warning">
                            🔒 Bloquear
                        </button>
                        <button onclick="alterarStatus('${escapeHtml(tenant.id)}', 'inativo')" class="btn btn-sm btn-danger">
                            ⏸️ Desativar
                        </button>
                    ` : `
                        <button onclick="alterarStatus('${escapeHtml(tenant.id)}', 'ativo')" class="btn btn-sm btn-success">
                            ✅ Ativar
                        </button>
                    `}
                </div>
            </div>
        `;
    }).join('');
}

async function alterarStatus(tenantId, novoStatus) {
    const confirmacao = confirm(`Tem certeza que deseja alterar o status para ${novoStatus.toUpperCase()}?`);
    if (!confirmacao) return;
    
    try {
        const response = await fetch('/api/dev/tenant/status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tenantId, status: novoStatus })
        });
        
        const result = await response.json();
        if (result.success) {
            alert('Status alterado com sucesso!');
            await carregarDados();
        } else {
            alert('Erro: ' + result.error);
        }
    } catch (error) {
        alert('Erro ao alterar status');
    }
}

async function alterarPlano(tenantId) {
    const tenant = tenants.find(t => t.id === tenantId);
    const novoPlano = tenant.plano === 'PRO' ? 'BASICO' : 'PRO';
    
    const confirmacao = confirm(`Alterar plano de ${tenant.plano} para ${novoPlano}?`);
    if (!confirmacao) return;
    
    try {
        const response = await fetch('/api/dev/tenant/plano', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tenantId, plano: novoPlano })
        });
        
        const result = await response.json();
        if (result.success) {
            alert('Plano alterado com sucesso!');
            await carregarDados();
        } else {
            alert('Erro: ' + result.error);
        }
    } catch (error) {
        alert('Erro ao alterar plano');
    }
}

function abrirModalNovo() {
    document.getElementById('modalNovo').classList.add('active');
}

function fecharModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

async function criarCliente(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const dados = {
        nome: formData.get('nome'),
        whatsapp: formData.get('whatsapp'),
        email: formData.get('email'),
        plano: formData.get('plano')
    };
    
    try {
        const response = await fetch('/api/dev/tenant/criar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dados)
        });
        
        const result = await response.json();
        if (result.success) {
            alert('Cliente criado com sucesso!');
            fecharModal('modalNovo');
            event.target.reset();
            await carregarDados();
        } else {
            alert('Erro: ' + result.error);
        }
    } catch (error) {
        alert('Erro ao criar cliente');
    }
}

async function cobrarAgora(tenantId, tenantSlug, tenantNome) {
    const confirmacao = confirm(`⚠️ COBRAR AGORA - ${tenantNome}\n\nIsso irá:\n✅ Bloquear IMEDIATAMENTE o sistema de indicações\n✅ Bloquear o painel administrativo\n✅ Redirecionar para página de pagamento\n\nConfirma a cobrança?`);
    
    if (!confirmacao) return;
    
    try {
        const response = await fetch('/api/dev/tenant/cobrar-agora', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tenantId })
        });
        
        const result = await response.json();
        if (result.success) {
            alert(`✅ Cliente bloqueado com sucesso!\n\n🔒 Sistema bloqueado\n💳 Redirecionado para pagamento\n\nURL de pagamento: ${window.location.origin}/blocked.html?tenant=${tenantSlug}&status=cobranca&valor=${result.valorMensal || 0}`);
            await carregarDados();
        } else {
            alert('Erro: ' + result.error);
        }
    } catch (error) {
        alert('Erro ao iniciar cobrança');
    }
}

async function editarCobranca(tenantId, dataAtual, valorAtual) {
    const dataVencimento = prompt('Data de Vencimento (DD/MM/AAAA):', 
        new Date(dataAtual).toLocaleDateString('pt-BR'));
    
    if (!dataVencimento) return;
    
    const valorMensal = prompt('Valor Mensal (R$):', valorAtual);
    
    if (valorMensal === null) return;
    
    const [dia, mes, ano] = dataVencimento.split('/');
    const dataISO = new Date(`${ano}-${mes}-${dia}T00:00:00.000Z`).toISOString();
    
    try {
        const response = await fetch('/api/dev/tenant/cobranca', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                tenantId, 
                dataVencimento: dataISO,
                valorMensal: parseFloat(valorMensal)
            })
        });
        
        const result = await response.json();
        if (result.success) {
            alert('Cobrança atualizada com sucesso!');
            await carregarDados();
        } else {
            alert('Erro: ' + result.error);
        }
    } catch (error) {
        alert('Erro ao atualizar cobrança');
    }
}

function trocarAba(aba) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    event.target.classList.add('active');
    
    if (aba === 'clientes') {
        document.getElementById('tabClientes').classList.add('active');
    } else if (aba === 'logs') {
        document.getElementById('tabLogs').classList.add('active');
        carregarLogs();
    }
}

function popularFiltroLogs() {
    const select = document.getElementById('filtroLogs');
    const opcoesTenants = tenants.map(t => 
        `<option value="${escapeHtml(t.slug)}">${escapeHtml(t.nome)}</option>`
    ).join('');
    
    select.innerHTML = `
        <option value="">🔍 Todos os Clientes</option>
        ${opcoesTenants}
    `;
}

async function carregarLogs() {
    const filtro = document.getElementById('filtroLogs').value;
    const container = document.getElementById('logsContainer');
    
    try {
        const url = filtro ? `/api/dev/logs?tenantSlug=${filtro}` : '/api/dev/logs';
        const response = await fetch(url);
        const logs = await response.json();
        
        if (logs.length === 0) {
            container.innerHTML = '<div class="log-empty">📋 Nenhum log encontrado</div>';
            return;
        }
        
        container.innerHTML = logs.map(log => {
            const data = new Date(log.timestamp);
            const dataFormatada = data.toLocaleString('pt-BR');
            
            let acaoTexto = '';
            let detalhesHTML = '';
            
            if (log.acao === 'COBRANCA_INICIADA') {
                acaoTexto = '⚠️ Cobrança Iniciada';
                detalhesHTML = `
                    Valor: R$ ${log.detalhes.valorMensal?.toFixed(2) || '0.00'}<br>
                    Vencimento: ${new Date(log.detalhes.dataVencimento).toLocaleDateString('pt-BR')}
                `;
            } else if (log.acao === 'PAGAMENTO_CRIADO') {
                acaoTexto = '💳 Pagamento PIX Criado';
                detalhesHTML = `
                    ID: ${escapeHtml(log.detalhes.paymentId)}<br>
                    Valor: R$ ${log.detalhes.valor?.toFixed(2) || '0.00'}<br>
                    Status: ${escapeHtml(log.detalhes.status)}
                `;
            } else if (log.acao === 'PAGAMENTO_CONFIRMADO') {
                acaoTexto = '✅ Pagamento Confirmado';
                detalhesHTML = `
                    Valor Pago: R$ ${log.detalhes.valorPago?.toFixed(2) || '0.00'}<br>
                    Nova Validade: ${new Date(log.detalhes.novaDataVencimento).toLocaleDateString('pt-BR')}
                `;
            } else {
                acaoTexto = escapeHtml(log.acao);
                detalhesHTML = escapeHtml(JSON.stringify(log.detalhes));
            }
            
            const tenant = tenants.find(t => t.slug === log.tenantSlug);
            const nomeCliente = tenant ? tenant.nome : log.tenantSlug;
            
            return `
                <div class="log-item ${escapeHtml(log.acao)}">
                    <div class="log-header">
                        <div class="log-acao">${acaoTexto}</div>
                        <div class="log-timestamp">${dataFormatada}</div>
                    </div>
                    <div class="log-cliente">${escapeHtml(nomeCliente)}</div>
                    <div class="log-detalhes">${detalhesHTML}</div>
                </div>
            `;
        }).join('');
        
    } catch (error) {
        console.error('Erro ao carregar logs:', error);
        container.innerHTML = '<div class="log-empty">❌ Erro ao carregar logs</div>';
    }
}
