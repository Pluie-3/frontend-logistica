class ApiClient {
    static getToken() {
        return localStorage.getItem('logitrans_token');
    }

    static getUsuario() {
        const raw = localStorage.getItem('logitrans_usuario');
        return raw ? JSON.parse(raw) : null;
    }

    static isAdmin() {
        const user = this.getUsuario();
        return user && user.rol === 'administrador';
    }

    static clearSession() {
        localStorage.removeItem('logitrans_token');
        localStorage.removeItem('logitrans_usuario');
    }

    static async request(url, options = {}) {
        const token = this.getToken();
        const headers = {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        };

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await fetch(url, { ...options, headers });
        const data = await response.json().catch(() => ({}));

        if (response.status === 401 && !url.endsWith('/login')) {
            this.clearSession();
            window.location.href = 'index.html';
            throw new Error('Sesión expirada o no autorizada');
        }

        if (!response.ok || data.success === false) {
            throw new Error(data.message || `Error HTTP ${response.status}`);
        }

        return data;
    }
}