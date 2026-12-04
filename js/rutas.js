const RutasModule = (() => {
    let listaRutas = [];

    async function cargar(filtros = {}) {
        const tbody = document.getElementById('tablaRutasBody');
        if (!tbody) return;
        tbody.innerHTML = '<tr><td colspan="7">Cargando rutas...</td></tr>';

        try {
            const res = await ApiClient.request(`${API_CONFIG.RUTAS}/rutas`);
            listaRutas = res.data || [];

            let filtradas = listaRutas;
            if (filtros.busqueda) {
                const term = filtros.busqueda.toLowerCase();
                filtradas = filtradas.filter(r =>
                    (r.ciudad_origen || '').toLowerCase().includes(term) ||
                    (r.ciudad_destino || '').toLowerCase().includes(term) ||
                    (r.observaciones || '').toLowerCase().includes(term)
                );
            }
            renderTabla(filtradas);
        } catch (error) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-danger">${error.message}</td></tr>`;
        }
    }

    function renderTabla(registros) {
        const tbody = document.getElementById('tablaRutasBody');
        const esAdmin = ApiClient.isAdmin();

        if (!registros.length) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No se encontraron rutas.</td></tr>';
            return;
        }

        tbody.innerHTML = registros.map(r => {
            const botonesAdmin = esAdmin ? `
                <button class="btn btn-info btn-sm" onclick="RutasModule.abrirFormulario(${r.id})">Editar</button>
                <button class="btn btn-danger btn-sm" onclick="RutasModule.eliminar(${r.id})">Eliminar</button>
            ` : '<span class="text-muted">Solo lectura</span>';

            return `
                <tr>
                    <td>${r.id}</td>
                    <td><strong>${r.ciudad_origen} → ${r.ciudad_destino}</strong></td>
                    <td>${r.ciudad_origen}</td>
                    <td>${r.ciudad_destino}</td>
                    <td>${r.distancia} km / ${r.tiempo_estimado || '-'}</td>
                    <td><span class="badge badge-success">activa</span></td>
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
                    <div class="form-group">
                        <label>Ciudad Origen *</label>
                        <input type="text" id="rutaOrigen" value="${r ? r.ciudad_origen : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Ciudad Destino *</label>
                        <input type="text" id="rutaDestino" value="${r ? r.ciudad_destino : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Distancia (km) *</label>
                        <input type="number" step="0.1" id="rutaDistancia" value="${r ? r.distancia : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Tiempo Estimado *</label>
                        <input type="text" id="rutaTiempo" value="${r ? (r.tiempo_estimado || '') : ''}" placeholder="Ej. 6 horas" required>
                    </div>
                    <div class="form-group span-2">
                        <label>Observaciones</label>
                        <input type="text" id="rutaObs" value="${r ? (r.observaciones || '') : ''}" placeholder="Ej. Corredor principal nacional">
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
                ciudad_origen: document.getElementById('rutaOrigen').value.trim(),
                ciudad_destino: document.getElementById('rutaDestino').value.trim(),
                distancia: parseFloat(document.getElementById('rutaDistancia').value),
                tiempo_estimado: document.getElementById('rutaTiempo').value.trim(),
                observaciones: document.getElementById('rutaObs').value.trim()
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

    async function eliminar(id) {
        if (!confirm(`¿Eliminar la ruta #${id}?`)) return;
        try {
            await ApiClient.request(`${API_CONFIG.RUTAS}/rutas/${id}`, { method: 'DELETE' });
            mostrarAlertaGlobal('Ruta eliminada.');
            await aplicarFiltros();
            if (typeof cargarKPIs === 'function') await cargarKPIs();
        } catch (error) {
            mostrarAlertaGlobal(error.message, 'error');
        }
    }

    function aplicarFiltros() {
        const busqueda = document.getElementById('filtroRutaBusqueda')?.value.trim() || '';
        return cargar({ busqueda });
    }

    function init() {
        document.getElementById('btnNuevaRuta')?.addEventListener('click', () => abrirFormulario());
        document.getElementById('filtroRutaBusqueda')?.addEventListener('input', aplicarFiltros);
    }

    return { init, cargar, abrirFormulario, eliminar, getLista: () => listaRutas };
})();