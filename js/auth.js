document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const loginAlert = document.getElementById('loginAlert');

    if (loginForm && ApiClient.getToken()) {
        window.location.href = 'dashboard.html';
        return;
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            loginAlert.className = 'alert';
            loginAlert.textContent = '';

            const usuario = document.getElementById('usuario').value.trim();
            const contrasena = document.getElementById('contrasena').value.trim();
            const btn = document.getElementById('btnLogin');
            btn.disabled = true;
            btn.textContent = 'Validando...';

            try {
                const res = await ApiClient.request(`${API_CONFIG.AUTH}/login`, {
                    method: 'POST',
                    body: JSON.stringify({ usuario, contrasena })
                });

                localStorage.setItem('logitrans_token', res.token);
                localStorage.setItem('logitrans_usuario', JSON.stringify(res.usuario));
                window.location.href = 'dashboard.html';
            } catch (error) {
                loginAlert.className = 'alert alert-error';
                loginAlert.textContent = error.message;
            } finally {
                btn.disabled = false;
                btn.textContent = 'Ingresar al Sistema';
            }
        });
    }
});

async function validarSesion() {
    if (!ApiClient.getToken()) {
        window.location.href = 'index.html';
        return null;
    }

    try {
        const res = await ApiClient.request(`${API_CONFIG.AUTH}/validar`, { method: 'GET' });
        if (!res.valid) {
            ApiClient.clearSession();
            window.location.href = 'index.html';
            return null;
        }
        localStorage.setItem('logitrans_usuario', JSON.stringify(res.usuario));
        return res.usuario;
    } catch {
        ApiClient.clearSession();
        window.location.href = 'index.html';
        return null;
    }
}

async function cerrarSesion() {
    try {
        await ApiClient.request(`${API_CONFIG.AUTH}/logout`, { method: 'POST' });
    } catch (_) {
        // Ignorar si el servidor no responde al cerrar
    } finally {
        ApiClient.clearSession();
        window.location.href = 'index.html';
    }
}