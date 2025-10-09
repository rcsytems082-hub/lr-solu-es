// Variáveis globais
const urlParams = new URLSearchParams(window.location.search);
const tenant = urlParams.get('tenant') || 'lr-solucoes';

// Capturar parâmetros UTM da URL
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('utm_source').value = urlParams.get('utm_source') || '';
    document.getElementById('utm_medium').value = urlParams.get('utm_medium') || '';
    document.getElementById('utm_campaign').value = urlParams.get('utm_campaign') || '';

    // Capturar localização geográfica
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                document.getElementById('latitude').value = position.coords.latitude;
                document.getElementById('longitude').value = position.coords.longitude;
                console.log('Localização capturada:', position.coords.latitude, position.coords.longitude);
            },
            (error) => {
                console.warn('Não foi possível capturar a localização:', error.message);
            }
        );
    }

    // Aplicar máscaras de telefone
    const telefonesInputs = document.querySelectorAll('input[type="tel"]');
    telefonesInputs.forEach(input => {
        input.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length <= 11) {
                value = value.replace(/^(\d{2})(\d)/g, '($1) $2');
                value = value.replace(/(\d)(\d{4})$/, '$1-$2');
            }
            e.target.value = value;
        });
    });

    // Máscara para CPF/CNPJ
    const cpfCnpjInput = document.getElementById('clienteCpfCnpj');
    if (cpfCnpjInput) {
        cpfCnpjInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length <= 11) {
                // CPF
                value = value.replace(/(\d{3})(\d)/, '$1.$2');
                value = value.replace(/(\d{3})(\d)/, '$1.$2');
                value = value.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
            } else {
                // CNPJ
                value = value.replace(/^(\d{2})(\d)/, '$1.$2');
                value = value.replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3');
                value = value.replace(/\.(\d{3})(\d)/, '.$1/$2');
                value = value.replace(/(\d{4})(\d)/, '$1-$2');
            }
            e.target.value = value;
        });
    }
});

// Variáveis globais para armazenar dados da indicação
let dadosIndicacao = null;

// Enviar formulário
const form = document.getElementById('formIndicacao');
const btnSubmit = document.getElementById('btnSubmit');
const btnText = document.querySelector('.btn-text');
const btnLoader = document.querySelector('.btn-loader');

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Validar campos obrigatórios
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    // Desabilitar botão e mostrar loader
    btnSubmit.disabled = true;
    btnText.style.display = 'none';
    btnLoader.style.display = 'inline';

    try {
        const formData = new FormData(form);
        formData.append('tenant', tenant);

        const response = await fetch('/api/indicacao', {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (response.status === 403 || response.status === 404) {
            if (result.redirect) {
                window.location.href = result.redirect;
            } else {
                alert('⚠️ ' + (result.error || 'Conta desativada. Entre em contato com o suporte.'));
            }
            return;
        }

        if (result.success) {
            dadosIndicacao = result;
            mostrarModalSucesso();
        } else {
            alert('Erro ao enviar indicação: ' + result.error);
        }
    } catch (error) {
        alert('Erro ao enviar indicação: ' + error.message);
    } finally {
        btnSubmit.disabled = false;
        btnText.style.display = 'inline';
        btnLoader.style.display = 'none';
    }
});

// Modal de sucesso
const modal = document.getElementById('modalSucesso');
const btnWhatsApp = document.getElementById('btnWhatsApp');
const btnEmail = document.getElementById('btnEmail');
const btnAmbos = document.getElementById('btnAmbos');
const btnFechar = document.getElementById('btnFechar');

function mostrarModalSucesso() {
    modal.classList.add('show');
}

function fecharModal() {
    modal.classList.remove('show');
    form.reset();
    dadosIndicacao = null;
}

// Enviar por WhatsApp
btnWhatsApp.addEventListener('click', () => {
    if (dadosIndicacao && dadosIndicacao.whatsappUrl) {
        window.open(dadosIndicacao.whatsappUrl, '_blank');
        fecharModal();
    }
});

// Enviar por E-mail
btnEmail.addEventListener('click', async () => {
    if (!dadosIndicacao) return;

    try {
        const response = await fetch('/api/enviar-email', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                mensagem: dadosIndicacao.mensagem,
                id: dadosIndicacao.id,
                tenant: tenant
            })
        });

        const result = await response.json();

        if (result.success) {
            alert('✅ E-mail enviado com sucesso!');
            fecharModal();
        } else {
            alert('❌ Erro ao enviar e-mail: ' + result.error);
        }
    } catch (error) {
        alert('❌ Erro ao enviar e-mail: ' + error.message);
    }
});

// Enviar por ambos
btnAmbos.addEventListener('click', async () => {
    if (!dadosIndicacao) return;

    // Abrir WhatsApp
    if (dadosIndicacao.whatsappUrl) {
        window.open(dadosIndicacao.whatsappUrl, '_blank');
    }

    // Enviar E-mail
    try {
        const response = await fetch('/api/enviar-email', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                mensagem: dadosIndicacao.mensagem,
                id: dadosIndicacao.id,
                tenant: tenant
            })
        });

        const result = await response.json();

        if (result.success) {
            alert('✅ WhatsApp aberto e E-mail enviado com sucesso!');
            fecharModal();
        } else {
            alert('⚠️ WhatsApp aberto, mas houve erro ao enviar e-mail: ' + result.error);
            fecharModal();
        }
    } catch (error) {
        alert('⚠️ WhatsApp aberto, mas houve erro ao enviar e-mail: ' + error.message);
        fecharModal();
    }
});

// Fechar modal
btnFechar.addEventListener('click', fecharModal);

// Fechar modal ao clicar fora
modal.addEventListener('click', (e) => {
    if (e.target === modal) {
        fecharModal();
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
            window.location.href = `/blocked.html?tenant=${tenant}&status=${status}&valor=${valor}&origin=index`;
        }
    } catch (error) {
        console.error('Erro ao verificar status:', error);
    }
}, 3000); // Verifica a cada 3 segundos
