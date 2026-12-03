const RutasModule = (() => {
    let listaRutas = [];

    async function cargar(filtros = {}) {
        const tbody = document.getElementById('tablaRutasBody');
        if (!tbody) return;
        tbody.innerHTML = '<tr><td colspan="7">Cargando rutas...</td></tr>';

        try {
            const params = new URLSearchParams();
            if (filtros.estado) params.append('estado', filtros.estado);
            const queryString = params.toString() ? `?${params.toString()}` : '';

            const res = await ApiClient.request(`${API_CONFIG.RUTAS}/rutas${queryString}`);
            listaRutas = res.data || [];

            let filtradas = listaRutas;
            if (filtros.busqueda) {
                const term = filtros.busqueda.toLowerCase();
                filtradas = filtradas.filter(r =>
                    (r.nombre || '').toLowerCase().includes(term) ||
                    (r.origen || '').toLowerCase().includes(term) ||
                    (r.destino || '').toLowerCase().includes(term)
                );
            }
            renderTabla(filtradas);
        } catch (error) {
            tbody.innerHTML = `<tr><td colspan="7" style="color:var(--danger);">${error.message}</td></tr>`;
        }
    }

    function renderTabla(registros) {
        const tbody = document.getElementById('tablaRutasBody');
        const esAdmin = ApiClient.isAdmin();

        if (!registros.length) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--muted);">No se encontraron rutas.</td></tr>';
            return;
        }

        tbody.innerHTML = registros.map(r => {
            const esActiva = r.estado === 'activa';
            const nuevoEstado = esActiva ? 'inactiva' : 'activa';
            const botonesAdmin = esAdmin ? `
                <button class="btn btn-info btn-sm" onclick="RutasModule.abrirFormulario(${r.id})">Editar</button>
                <button class="btn ${esActiva ? 'btn-warning' : 'btn-primary'} btn-sm"
                        onclick="RutasModule.cambiarEstado(${r.id}, '${nuevoEstado}')">
                    ${esActiva ? 'Inactivar' : 'Activar'}
                </button>
            ` : '<span style="color:var(--muted);font-size:0.82rem;">Solo lectura</span>';

            return `
                <tr>
                    <td>${r.id}</td>
                    <td><strong>${r.nombre}</strong></td>
                    <td>${r.origen}</td>
                    <td>${r.destino}</td>
                    <td>${r.distancia_km} km / ${r.tiempo_estimado_horas || r.duracion_estimada_horas || '-'} h</td>
                    <td><span class="badge ${esActiva ? 'badge-success' : 'badge-danger'}">${r.estado}</span></td>
                    <td class="actions-cell">${botonesAdmin}</td>
                </tr>
            `;
        }).join('');
    }

    function abrirFormulario(id = null) {
        const r = id ? listaRutas.find(item => item.id === id) : null;
        const html = `
            <form id="formRuta">
                <div class="form-grid">
                    <div class="form-group" style="grid-column: span 2;">
                        <label>Nombre de la Ruta *</label>
                        <input type="text" id="rutaNombre" value="${r ? r.nombre : ''}" placeholder="Ej. Corredor Central Bogotá - Medellín" required>
                    </div>
                    <div class="form-group">
                        <label>Ciudad Origen *</label>
                        <input type="text" id="rutaOrigen" value="${r ? r.origen : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Ciudad Destino *</label>
                        <input type="text" id="rutaDestino" value="${r ? r.destino : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Distancia (km) *</label>
                        <input type="number" step="0.1" id="rutaDistancia" value="${r ? r.distancia_km : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Tiempo Estimado (horas) *</label>
                        <input type="number" step="0.5" id="rutaTiempo" value="${r ? (r.tiempo_estimado_horas || r.duracion_estimada_horas || '') : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Estado</label>
                        <select id="rutaEstado">
                            <option value="activa" ${!r || r.estado === 'activa' ? 'selected' : ''}>Activa</option>
                            <option value="inactiva" ${r && r.estado === 'inactiva' ? 'selected' : ''}>Inactiva</option>
                        </select>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" onclick="cerrarModal()">Cancelar</button>
                    <button type="submit" class="btn btn-primary" id="btnGuardarRuta">${r ? 'Actualizar' : 'Guardar'}</button>
                </div>
            </form>
        `;

        abrirModal(r ? `Editar Ruta #${r.id}` : 'Registrar Nueva Ruta', html);

        document.getElementById('formRuta').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btnGuardarRuta');
            btn.disabled = true;

            const payload = {
                nombre: document.getElementById('rutaNombre').value.trim(),
                origen: document.getElementById('rutaOrigen').value.trim(),
                destino: document.getElementById('rutaDestino').value.trim(),
                distancia_km: parseFloat(document.getElementById('rutaDistancia').value),
                tiempo_estimado_horas: parseFloat(document.getElementById('rutaTiempo').value),
                estado: document.getElementById('rutaEstado').value
            };

            try {
                await ApiClient.request(
                    r ? `${API_CONFIG.RUTAS}/rutas/${r.id}` : `${API_CONFIG.RUTAS}/rutas`,
                    { method: r ? 'PUT' : 'POST', body: JSON.stringify(payload) }
                );
                cerrarModal();
                mostrarAlertaGlobal(r ? 'Ruta actualizada.' : 'Ruta registrada.');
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
        if (!confirm(`¿Cambiar estado de la ruta #${id} a "${nuevoEstado}"?`)) return;
        try {
            await ApiClient.request(`${API_CONFIG.RUTAS}/rutas/${id}/estado`, {
                method: 'PATCH',
                body: JSON.stringify({ estado: nuevoEstado })
            });
            mostrarAlertaGlobal(`Ruta actualizada a ${nuevoEstado}.`);
            await aplicarFiltros();
            if (typeof cargarKPIs === 'function') await cargarKPIs();
        } catch (error) {
            mostrarAlertaGlobal(error.message, 'error');
        }
    }

    function aplicarFiltros() {
        const busqueda = document.getElementById('filtroRutaBusqueda')?.value.trim() || '';
        const estado = document.getElementById('filtroRutaEstado')?.value || '';
        return cargar({ busqueda, estado });
    }

    function init() {
        document.getElementById('btnNuevaRuta')?.addEventListener('click', () => abrirFormulario());
        document.getElementById('filtroRutaBusqueda')?.addEventListener('input', aplicarFiltros);
        document.getElementById('filtroRutaEstado')?.addEventListener('change', aplicarFiltros);
    }

    return { init, cargar, abrirFormulario, cambiarEstado, getLista: () => listaRutas };
})();