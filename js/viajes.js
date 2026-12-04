const ViajesModule = (() => {
    let listaViajes = [];

    async function cargar(filtros = {}) {
        const tbody = document.getElementById('tablaViajesBody');
        if (!tbody) return;
        tbody.innerHTML = '<tr><td colspan="7">Cargando viajes...</td></tr>';

        try {
            const params = new URLSearchParams();
            if (filtros.estado) params.append('estado', filtros.estado);
            const queryString = params.toString() ? `?${params.toString()}` : '';

            const res = await ApiClient.request(`${API_CONFIG.VIAJES}/viajes${queryString}`);
            listaViajes = res.data || [];

            let filtrados = listaViajes;
            if (filtros.busqueda) {
                const term = filtros.busqueda.toLowerCase();
                filtrados = filtrados.filter(v =>
                    String(v.id).includes(term) ||
                    (v.codigo || '').toLowerCase().includes(term) ||
                    (v.carga_descripcion || '').toLowerCase().includes(term)
                );
            }
            renderTabla(filtrados);
        } catch (error) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-danger">${error.message}</td></tr>`;
        }
    }

    function badgeEstado(estado) {
        if (estado === 'finalizado') return 'badge-success';
        if (estado === 'en_transito' || estado === 'programado' || estado === 'retrasado') return 'badge-warning';
        return 'badge-danger';
    }

    function resolverNombres(v) {
        const conductores = typeof ConductoresModule !== 'undefined' ? ConductoresModule.getLista() : [];
        const vehiculos = typeof VehiculosModule !== 'undefined' ? VehiculosModule.getLista() : [];
        const rutas = typeof RutasModule !== 'undefined' ? RutasModule.getLista() : [];

        const cond = conductores.find(c => c.id == v.conductor_id);
        const veh = vehiculos.find(item => item.id == v.vehiculo_id);
        const rut = rutas.find(r => r.id == v.ruta_id);

        return {
            conductor: cond ? `${cond.nombres} ${cond.apellidos}` : `Conductor #${v.conductor_id}`,
            vehiculo: veh ? `${veh.placa} (${veh.marca})` : `Vehículo #${v.vehiculo_id}`,
            ruta: rut ? `${rut.ciudad_origen} → ${rut.ciudad_destino}` : `Ruta #${v.ruta_id}`
        };
    }

    function renderTabla(registros) {
        const tbody = document.getElementById('tablaViajesBody');

        if (!registros.length) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No hay viajes registrados.</td></tr>';
            return;
        }

        tbody.innerHTML = registros.map(v => {
            const info = resolverNombres(v);
            return `
                <tr>
                    <td><strong>${v.codigo || '#' + v.id}</strong></td>
                    <td><strong>${info.ruta}</strong><br><small class="text-muted">${v.carga_descripcion || ''} (${v.peso_carga_kg || 0} kg)</small></td>
                    <td>${info.conductor}</td>
                    <td>${info.vehiculo}</td>
                    <td>${v.fecha_salida || '-'}</td>
                    <td><span class="badge ${badgeEstado(v.estado)}">${v.estado}</span></td>
                    <td class="actions-cell">
                        <button class="btn btn-info btn-sm" onclick="ViajesModule.abrirSeguimiento(${v.id})">Seguimiento</button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    async function abrirFormularioNuevo() {
        try {
            const [resCond, resVeh, resRut] = await Promise.all([
                ApiClient.request(`${API_CONFIG.CONDUCTORES}/conductores?estado=disponible`),
                ApiClient.request(`${API_CONFIG.VEHICULOS}/vehiculos?estado=disponible`),
                ApiClient.request(`${API_CONFIG.RUTAS}/rutas`)
            ]);

            const conductores = resCond.data || [];
            const vehiculos = resVeh.data || [];
            const rutas = resRut.data || [];
            const codigoSugerido = `VJ-${Date.now().toString().slice(-5)}`;

            const html = `
                <form id="formViaje">
                    <div class="form-grid">
                        <div class="form-group">
                            <label>Código del Viaje *</label>
                            <input type="text" id="viajeCodigo" value="${codigoSugerido}" required>
                        </div>
                        <div class="form-group">
                            <label>Peso de la Carga (kg) *</label>
                            <input type="number" step="0.1" min="1" id="viajePeso" placeholder="Ej. 2500" required>
                        </div>
                        <div class="form-group">
                            <label>Conductor Disponible *</label>
                            <select id="viajeConductor" required>
                                <option value="">Seleccione conductor...</option>
                                ${conductores.map(c => `<option value="${c.id}">${c.nombres} ${c.apellidos} (${c.documento})</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Vehículo Disponible *</label>
                            <select id="viajeVehiculo" required>
                                <option value="">Seleccione vehículo...</option>
                                ${vehiculos.map(v => `<option value="${v.id}">${v.placa} - ${v.marca} (Cap: ${v.capacidad_carga || v.capacidad_kg || 0} kg)</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group span-2">
                            <label>Ruta *</label>
                            <select id="viajeRuta" required>
                                <option value="">Seleccione ruta...</option>
                                ${rutas.map(r => `<option value="${r.id}">${r.ciudad_origen} → ${r.ciudad_destino} (${r.distancia} km)</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Fecha y Hora de Salida *</label>
                            <input type="datetime-local" id="viajeSalida" required>
                        </div>
                        <div class="form-group">
                            <label>Fecha Estimada Llegada *</label>
                            <input type="datetime-local" id="viajeLlegada" required>
                        </div>
                        <div class="form-group span-2">
                            <label>Descripción de la Carga *</label>
                            <input type="text" id="viajeCarga" placeholder="Ej. Electrodomésticos y carga seca" required>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" onclick="cerrarModal()">Cancelar</button>
                        <button type="submit" class="btn btn-primary" id="btnGuardarViaje">Programar Viaje</button>
                    </div>
                </form>
            `;

            abrirModal('Programar Nuevo Viaje', html);

            document.getElementById('formViaje').addEventListener('submit', async (e) => {
                e.preventDefault();
                const btn = document.getElementById('btnGuardarViaje');
                btn.disabled = true;

                const payload = {
                    codigo: document.getElementById('viajeCodigo').value.trim().toUpperCase(),
                    peso_carga_kg: parseFloat(document.getElementById('viajePeso').value),
                    conductor_id: parseInt(document.getElementById('viajeConductor').value, 10),
                    vehiculo_id: parseInt(document.getElementById('viajeVehiculo').value, 10),
                    ruta_id: parseInt(document.getElementById('viajeRuta').value, 10),
                    fecha_salida: document.getElementById('viajeSalida').value.replace('T', ' ') + ':00',
                    fecha_llegada_estimada: document.getElementById('viajeLlegada').value.replace('T', ' ') + ':00',
                    carga_descripcion: document.getElementById('viajeCarga').value.trim(),
                    estado: 'programado'
                };

                try {
                    await ApiClient.request(`${API_CONFIG.VIAJES}/viajes`, {
                        method: 'POST',
                        body: JSON.stringify(payload)
                    });
                    cerrarModal();
                    mostrarAlertaGlobal('Viaje programado correctamente.');
                    await aplicarFiltros();
                    if (typeof cargarKPIs === 'function') await cargarKPIs();
                } catch (error) {
                    mostrarAlertaModal(error.message, 'error');
                } finally {
                    btn.disabled = false;
                }
            });
        } catch (error) {
            mostrarAlertaGlobal('Error cargando recursos disponibles: ' + error.message, 'error');
        }
    }

    async function abrirSeguimiento(viajeId) {
        try {
            const res = await ApiClient.request(`${API_CONFIG.VIAJES}/viajes/${viajeId}`);
            const viaje = res.data || {};
            const historial = res.seguimientos || [];

            const html = `
                <div class="seg-box-wrapper">
                    <h4>Bitácora de Seguimiento (${viaje.codigo || '#' + viajeId})</h4>
                    <div class="seg-history-box">
                        ${historial.length ? historial.map(s => `
                            <div class="seg-item">
                                <strong>[${s.estado}]</strong> — ${s.novedad || 'Sin novedad'}
                                <br><small class="text-muted">${s.fecha || ''} ${s.hora || ''}</small>
                            </div>
                        `).join('') : '<p class="text-muted">Aún no hay reportes de seguimiento.</p>'}
                    </div>
                </div>

                <form id="formSeguimiento">
                    <div class="form-grid">
                        <div class="form-group">
                            <label>Nuevo Estado del Viaje *</label>
                            <select id="segEstado" required>
                                <option value="en_transito" ${viaje.estado === 'programado' ? 'selected' : ''}>En Tránsito</option>
                                <option value="retrasado">Retrasado</option>
                                <option value="finalizado">Finalizado</option>
                                <option value="cancelado">Cancelado</option>
                                <option value="programado">Programado</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Novedad / Ubicación Actual *</label>
                            <input type="text" id="segNovedad" placeholder="Ej. Paso por Peaje La Línea sin novedades" required>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" onclick="cerrarModal()">Cerrar</button>
                        <button type="submit" class="btn btn-primary" id="btnGuardarSeg">Actualizar Estado y Bitácora</button>
                    </div>
                </form>
            `;

            abrirModal(`Seguimiento del Viaje ${viaje.codigo || '#' + viajeId}`, html);

            document.getElementById('formSeguimiento').addEventListener('submit', async (e) => {
                e.preventDefault();
                const btn = document.getElementById('btnGuardarSeg');
                btn.disabled = true;

                const payload = {
                    estado: document.getElementById('segEstado').value,
                    novedad: document.getElementById('segNovedad').value.trim()
                };

                try {
                    await ApiClient.request(`${API_CONFIG.VIAJES}/viajes/${viajeId}/estado`, {
                        method: 'PATCH',
                        body: JSON.stringify(payload)
                    });
                    cerrarModal();
                    mostrarAlertaGlobal('Seguimiento registrado y estado actualizado.');
                    await aplicarFiltros();
                    if (typeof cargarKPIs === 'function') await cargarKPIs();
                } catch (error) {
                    mostrarAlertaModal(error.message, 'error');
                } finally {
                    btn.disabled = false;
                }
            });
        } catch (error) {
            mostrarAlertaGlobal(error.message, 'error');
        }
    }

    function aplicarFiltros() {
        const busqueda = document.getElementById('filtroViajeBusqueda')?.value.trim() || '';
        const estado = document.getElementById('filtroViajeEstado')?.value || '';
        return cargar({ busqueda, estado });
    }

    function init() {
        document.getElementById('btnNuevoViaje')?.addEventListener('click', abrirFormularioNuevo);
        document.getElementById('filtroViajeBusqueda')?.addEventListener('input', aplicarFiltros);
        document.getElementById('filtroViajeEstado')?.addEventListener('change', aplicarFiltros);
    }

    return { init, cargar, abrirFormularioNuevo, abrirSeguimiento };
})();