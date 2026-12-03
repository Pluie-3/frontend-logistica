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
                    (v.descripcion_carga || '').toLowerCase().includes(term) ||
                    String(v.conductor_id).includes(term) ||
                    String(v.vehiculo_id).includes(term)
                );
            }
            renderTabla(filtrados);
        } catch (error) {
            tbody.innerHTML = `<tr><td colspan="7" style="color:var(--danger);">${error.message}</td></tr>`;
        }
    }

    function badgeEstado(estado) {
        if (estado === 'finalizado') return 'badge-success';
        if (estado === 'en_curso' || estado === 'programado') return 'badge-warning';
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
            ruta: rut ? `${rut.origen} → ${rut.destino}` : `Ruta #${v.ruta_id}`
        };
    }

    function renderTabla(registros) {
        const tbody = document.getElementById('tablaViajesBody');

        if (!registros.length) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--muted);">No hay viajes registrados.</td></tr>';
            return;
        }

        tbody.innerHTML = registros.map(v => {
            const info = resolverNombres(v);
            return `
                <tr>
                    <td>#${v.id}</td>
                    <td><strong>${info.ruta}</strong><br><small style="color:var(--muted);">${v.descripcion_carga || ''}</small></td>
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
                ApiClient.request(`${API_CONFIG.CONDUCTORES}/conductores?estado=activo`),
                ApiClient.request(`${API_CONFIG.VEHICULOS}/vehiculos?estado=disponible`),
                ApiClient.request(`${API_CONFIG.RUTAS}/rutas?estado=activa`)
            ]);

            const conductores = resCond.data || [];
            const vehiculos = resVeh.data || [];
            const rutas = resRut.data || [];

            const html = `
                <form id="formViaje">
                    <div class="form-grid">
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
                                ${vehiculos.map(v => `<option value="${v.id}">${v.placa} - ${v.marca} ${v.modelo}</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group" style="grid-column: span 2;">
                            <label>Ruta Activa *</label>
                            <select id="viajeRuta" required>
                                <option value="">Seleccione ruta...</option>
                                ${rutas.map(r => `<option value="${r.id}">${r.nombre} (${r.origen} → ${r.destino})</option>`).join('')}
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
                        <div class="form-group" style="grid-column: span 2;">
                            <label>Descripción de la Carga *</label>
                            <input type="text" id="viajeCarga" placeholder="Ej. 12 toneladas de carga seca" required>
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
                    conductor_id: parseInt(document.getElementById('viajeConductor').value, 10),
                    vehiculo_id: parseInt(document.getElementById('viajeVehiculo').value, 10),
                    ruta_id: parseInt(document.getElementById('viajeRuta').value, 10),
                    fecha_salida: document.getElementById('viajeSalida').value.replace('T', ' ') + ':00',
                    fecha_llegada_estimada: document.getElementById('viajeLlegada').value.replace('T', ' ') + ':00',
                    descripcion_carga: document.getElementById('viajeCarga').value.trim(),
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
            const res = await ApiClient.request(`${API_CONFIG.VIAJES}/viajes/${viajeId}/seguimientos`);
            const historial = res.data || [];

            const html = `
                <div style="margin-bottom:14px;">
                    <h4 style="margin-bottom:8px;">Historial de Seguimiento</h4>
                    <div style="max-height:180px;overflow-y:auto;border:1px solid var(--border);border-radius:6px;padding:10px;background:#f8fafc;">
                        ${historial.length ? historial.map(s => `
                            <div style="padding:6px 0;border-bottom:1px solid #e2e8f0;font-size:0.88rem;">
                                <strong>[${s.estado_viaje || s.estado || 'Actualización'}]</strong> — ${s.ubicacion_actual || s.ubicacion || 'Sin ubicación'}
                                <br><small style="color:var(--muted);">${s.observaciones || ''} (${s.fecha_registro || s.created_at || ''})</small>
                            </div>
                        `).join('') : '<p style="color:var(--muted);font-size:0.88rem;">Aún no hay reportes de seguimiento.</p>'}
                    </div>
                </div>

                <form id="formSeguimiento">
                    <div class="form-grid">
                        <div class="form-group">
                            <label>Nuevo Estado del Viaje *</label>
                            <select id="segEstado" required>
                                <option value="en_curso">En Curso</option>
                                <option value="finalizado">Finalizado</option>
                                <option value="cancelado">Cancelado</option>
                                <option value="programado">Programado</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Ubicación Actual *</label>
                            <input type="text" id="segUbicacion" placeholder="Ej. Peaje La Línea" required>
                        </div>
                        <div class="form-group" style="grid-column: span 2;">
                            <label>Observaciones *</label>
                            <input type="text" id="segObs" placeholder="Ej. Tránsito normal sin novedades" required>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" onclick="cerrarModal()">Cerrar</button>
                        <button type="submit" class="btn btn-primary" id="btnGuardarSeg">Registrar Seguimiento</button>
                    </div>
                </form>
            `;

            abrirModal(`Seguimiento del Viaje #${viajeId}`, html);

            document.getElementById('formSeguimiento').addEventListener('submit', async (e) => {
                e.preventDefault();
                const btn = document.getElementById('btnGuardarSeg');
                btn.disabled = true;

                const nuevoEstado = document.getElementById('segEstado').value;
                const payload = {
                    estado_viaje: nuevoEstado,
                    ubicacion_actual: document.getElementById('segUbicacion').value.trim(),
                    observaciones: document.getElementById('segObs').value.trim()
                };

                try {
                    await ApiClient.request(`${API_CONFIG.VIAJES}/viajes/${viajeId}/seguimientos`, {
                        method: 'POST',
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