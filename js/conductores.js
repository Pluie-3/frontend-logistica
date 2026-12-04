const ConductoresModule = (() => {
    let listaConductores = [];

    async function cargar(filtros = {}) {
        const tbody = document.getElementById('tablaConductoresBody');
        if (!tbody) return;
        tbody.innerHTML = '<tr><td colspan="7">Cargando conductores...</td></tr>';

        try {
            const params = new URLSearchParams();
            if (filtros.estado) params.append('estado', filtros.estado);
            const queryString = params.toString() ? `?${params.toString()}` : '';

            const res = await ApiClient.request(`${API_CONFIG.CONDUCTORES}/conductores${queryString}`);
            listaConductores = res.data || [];

            let filtrados = listaConductores;
            if (filtros.busqueda) {
                const term = filtros.busqueda.toLowerCase();
                filtrados = filtrados.filter(c =>
                    `${c.nombres} ${c.apellidos}`.toLowerCase().includes(term) ||
                    String(c.documento).includes(term) ||
                    (c.numero_licencia || '').toLowerCase().includes(term)
                );
            }
            renderTabla(filtrados);
        } catch (error) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-danger">${error.message}</td></tr>`;
        }
    }

    function badgeEstado(estado) {
        if (estado === 'disponible' || estado === 'activo') return 'badge-success';
        if (estado === 'en_ruta') return 'badge-warning';
        return 'badge-danger';
    }

    function renderTabla(registros) {
        const tbody = document.getElementById('tablaConductoresBody');
        const esAdmin = ApiClient.isAdmin();

        if (!registros.length) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No se encontraron conductores.</td></tr>';
            return;
        }

        tbody.innerHTML = registros.map(c => {
            const botonesAdmin = esAdmin ? `
                <button class="btn btn-info btn-sm" onclick="ConductoresModule.abrirFormulario(${c.id})">Editar</button>
                <select class="btn btn-secondary btn-sm" onchange="ConductoresModule.cambiarEstado(${c.id}, this.value)">
                    <option value="">Estado...</option>
                    <option value="disponible">Disponible</option>
                    <option value="en_ruta">En Ruta</option>
                    <option value="inactivo">Inactivo</option>
                </select>
            ` : '<span class="text-muted">Solo lectura</span>';

            return `
                <tr>
                    <td>${c.id}</td>
                    <td><strong>${c.nombres} ${c.apellidos}</strong></td>
                    <td>${c.documento}</td>
                    <td>${c.telefono || '-'}<br><small class="text-muted">${c.correo || ''}</small></td>
                    <td>${c.numero_licencia || '-'} <small>(Cat. ${c.categoria_licencia || 'N/A'})</small><br><small class="text-muted">Vence: ${c.fecha_vencimiento_licencia || '-'}</small></td>
                    <td><span class="badge ${badgeEstado(c.estado)}">${c.estado}</span></td>
                    <td class="actions-cell">${botonesAdmin}</td>
                </tr>
            `;
        }).join('');
    }

    function abrirFormulario(id = null) {
        const c = id ? listaConductores.find(item => item.id === id) : null;
        const html = `
            <form id="formConductor">
                <div class="form-grid">
                    <div class="form-group">
                        <label>Nombres *</label>
                        <input type="text" id="condNombres" value="${c ? c.nombres : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Apellidos *</label>
                        <input type="text" id="condApellidos" value="${c ? c.apellidos : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Documento *</label>
                        <input type="text" id="condDocumento" value="${c ? c.documento : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Teléfono *</label>
                        <input type="text" id="condTelefono" value="${c ? (c.telefono || '') : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Correo *</label>
                        <input type="email" id="condCorreo" value="${c ? (c.correo || '') : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Número de Licencia *</label>
                        <input type="text" id="condLicencia" value="${c ? (c.numero_licencia || '') : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Categoría *</label>
                        <select id="condCategoria" required>
                            ${['C1', 'C2', 'C3', 'B1', 'B2'].map(cat =>
                                `<option value="${cat}" ${c && c.categoria_licencia === cat ? 'selected' : ''}>${cat}</option>`
                            ).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Vencimiento Licencia *</label>
                        <input type="date" id="condVencimiento" value="${c ? (c.fecha_vencimiento_licencia || '') : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Estado</label>
                        <select id="condEstado">
                            <option value="disponible" ${!c || c.estado === 'disponible' ? 'selected' : ''}>Disponible</option>
                            <option value="en_ruta" ${c && c.estado === 'en_ruta' ? 'selected' : ''}>En Ruta</option>
                            <option value="inactivo" ${c && c.estado === 'inactivo' ? 'selected' : ''}>Inactivo</option>
                        </select>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" onclick="cerrarModal()">Cancelar</button>
                    <button type="submit" class="btn btn-primary" id="btnGuardarConductor">${c ? 'Actualizar' : 'Guardar'}</button>
                </div>
            </form>
        `;

        abrirModal(c ? `Editar Conductor #${c.id}` : 'Nuevo Conductor', html);

        document.getElementById('formConductor').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btnGuardarConductor');
            btn.disabled = true;

            const payload = {
                nombres: document.getElementById('condNombres').value.trim(),
                apellidos: document.getElementById('condApellidos').value.trim(),
                documento: document.getElementById('condDocumento').value.trim(),
                telefono: document.getElementById('condTelefono').value.trim(),
                correo: document.getElementById('condCorreo').value.trim(),
                numero_licencia: document.getElementById('condLicencia').value.trim(),
                categoria_licencia: document.getElementById('condCategoria').value,
                fecha_vencimiento_licencia: document.getElementById('condVencimiento').value,
                estado: document.getElementById('condEstado').value
            };

            try {
                await ApiClient.request(
                    c ? `${API_CONFIG.CONDUCTORES}/conductores/${c.id}` : `${API_CONFIG.CONDUCTORES}/conductores`,
                    { method: c ? 'PUT' : 'POST', body: JSON.stringify(payload) }
                );
                cerrarModal();
                mostrarAlertaGlobal(c ? 'Conductor actualizado.' : 'Conductor registrado.');
                await aplicarFiltros();
                if (typeof cargarKPIs === 'function') await cargarKPIs();
            } catch (error) {
                mostrarAlertaModal(error.message, 'error');
            } finally {
                btn.disabled = false;
            }
        });
    }

    async function cambiarEstado(id, nuevoEstado) {
        if (!nuevoEstado) return;
        try {
            await ApiClient.request(`${API_CONFIG.CONDUCTORES}/conductores/${id}/estado`, {
                method: 'PATCH',
                body: JSON.stringify({ estado: nuevoEstado })
            });
            mostrarAlertaGlobal(`Conductor marcado como ${nuevoEstado}.`);
            await aplicarFiltros();
            if (typeof cargarKPIs === 'function') await cargarKPIs();
        } catch (error) {
            mostrarAlertaGlobal(error.message, 'error');
        }
    }

    function aplicarFiltros() {
        const busqueda = document.getElementById('filtroCondBusqueda')?.value.trim() || '';
        const estado = document.getElementById('filtroCondEstado')?.value || '';
        return cargar({ busqueda, estado });
    }

    function init() {
        document.getElementById('btnNuevoConductor')?.addEventListener('click', () => abrirFormulario());
        document.getElementById('filtroCondBusqueda')?.addEventListener('input', aplicarFiltros);
        document.getElementById('filtroCondEstado')?.addEventListener('change', aplicarFiltros);
    }

    return { init, cargar, abrirFormulario, cambiarEstado, getLista: () => listaConductores };
})();