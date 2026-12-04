const abrirModal = (titulo, contenidoHtml) => {
    document.getElementById('modalTitle').textContent = titulo;
    document.getElementById('modalBody').innerHTML = contenidoHtml;
    const alertBox = document.getElementById('modalAlert');
    alertBox.className = 'alert';
    alertBox.textContent = '';
    document.getElementById('appModal').classList.add('open');
};

const cerrarModal = () => {
    document.getElementById('appModal').classList.remove('open');
};

const mostrarAlertaModal = (mensaje, tipo = 'error') => {
    const box = document.getElementById('modalAlert');
    box.className = `alert ${tipo === 'error' ? 'alert-error' : 'alert-success'}`;
    box.textContent = mensaje;
};

const mostrarAlertaGlobal = (mensaje, tipo = 'success') => {
    const box = document.getElementById('globalAlert');
    box.className = `alert ${tipo === 'error' ? 'alert-error' : 'alert-success'}`;
    box.textContent = mensaje;
    setTimeout(() => { box.className = 'alert'; }, 4000);
};

const cargarKPIs = async () => {
    try {
        const [resCond, resVeh, resRut, resViaj] = await Promise.all([
            ApiClient.request(`${API_CONFIG.CONDUCTORES}/conductores?estado=activo`),
            ApiClient.request(`${API_CONFIG.VEHICULOS}/vehiculos?estado=disponible`),
            ApiClient.request(`${API_CONFIG.RUTAS}/rutas?estado=activa`),
            ApiClient.request(`${API_CONFIG.VIAJES}/viajes`)
        ]);

        document.getElementById('kpiConductores').textContent = (resCond.data || []).length;
        document.getElementById('kpiVehiculos').textContent = (resVeh.data || []).length;
        document.getElementById('kpiRutas').textContent = (resRut.data || []).length;

        const viajesActivos = (resViaj.data || []).filter(v =>
            v.estado === 'programado' || v.estado === 'en_transito' || v.estado === 'retrasado'
        );
        document.getElementById('kpiViajes').textContent = viajesActivos.length;
    } catch (e) {
        console.error('Error cargando KPIs:', e);
    }
};

document.addEventListener('DOMContentLoaded', async () => {
    const user = AuthModule.requireAuth();
    if (!user) return;

    document.getElementById('sidebarUserInfo').textContent = `${user.nombre} (${user.rol})`;
    document.getElementById('welcomeTitle').textContent = `¡Hola, ${user.nombre}!`;
    document.getElementById('badgeRol').textContent = user.rol.toUpperCase();
    AuthModule.applyRoleVisibility();

    document.getElementById('btnLogout').addEventListener('click', AuthModule.logout);
    document.getElementById('btnCloseModal').addEventListener('click', cerrarModal);

    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => {
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            document.querySelectorAll('.module-section').forEach(sec => sec.classList.add('hidden'));
            document.getElementById(item.dataset.target).classList.remove('hidden');
        });
    });

    ConductoresModule.init();
    VehiculosModule.init();
    RutasModule.init();
    ViajesModule.init();

    await Promise.all([
        ConductoresModule.cargar(),
        VehiculosModule.cargar(),
        RutasModule.cargar(),
        ViajesModule.cargar(),
        cargarKPIs()
    ]);
});