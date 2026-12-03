const AuthModule = (() => {
    function getSessionUser() {
        const raw = localStorage.getItem('logitrans_usuario');
        return raw ? JSON.parse(raw) : null;
    }

    function requireAuth() {
        const user = getSessionUser();
        if (!user) {
            window.location.href = 'index.html';
            return null;
        }
        return user;
    }

    function applyRoleVisibility() {
        const user = getSessionUser();
        const esAdmin = user && (user.rol === 'administrador' || user.rol === 'admin');
        document.querySelectorAll('.admin-only').forEach(el => {
            el.style.display = esAdmin ? '' : 'none';
        });
    }

    async function logout() {
        try {
            await ApiClient.request(`${API_CONFIG.AUTH}/logout`, { method: 'POST' });
        } catch (e) {
            // Limpieza local aunque falle la petición
        } finally {
            ApiClient.clearSession();
            window.location.href = 'index.html';
        }
    }

    function initLogin() {
        const form = document.getElementById('loginForm');
        if (!form) return;

        // Si ya tiene sesión activa, redirige directo al panel
        if (getSessionUser()) {
            window.location.href = 'dashboard.html';
            return;
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const alertBox = document.getElementById('loginAlert');
            const btn = document.getElementById('btnLogin');
            const usuario = document.getElementById('usuario').value.trim();
            const contrasena = document.getElementById('contrasena').value.trim();

            if (btn) btn.disabled = true;

            try {
                const res = await ApiClient.request(`${API_CONFIG.AUTH}/login`, {
                    method: 'POST',
                    body: JSON.stringify({ usuario, contrasena })
                });

                localStorage.setItem('logitrans_usuario', JSON.stringify(res.usuario));
                localStorage.setItem('logitrans_token', res.token);
                window.location.href = 'dashboard.html';
            } catch (error) {
                if (alertBox) {
                    alertBox.className = 'alert alert-error';
                    alertBox.textContent = error.message;
                }
            } finally {
                if (btn) btn.disabled = false;
            }
        });
    }

    document.addEventListener('DOMContentLoaded', initLogin);

    return { getSessionUser, requireAuth, applyRoleVisibility, logout, initLogin };
})();