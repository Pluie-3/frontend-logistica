const VehiculosModule = (() => {
    let listaVehiculos = [];

    async function cargar(filtros = {}) {
        const tbody = document.getElementById('tablaVehiculosBody');
        if (!tbody) return;
        tbody.innerHTML = '<tr><td colspan="7">Cargando vehículos...</td></tr>';

        try {
            const params = new URLSearchParams();
            if (filtros.estado) params.append('estado', filtros.estado);
            const queryString = params.toString() ? `?${params.toString()}` : '';

            const res = await ApiClient.request(`${API_CONFIG.VEHICULOS}/vehiculos${queryString}`);
            listaVehiculos = res.data || [];

            let filtrados = listaVehiculos;
            if (filtros.busqueda) {
                const term = filtros.busqueda.toLowerCase();
                filtrados = filtrados.filter(v =>
                    (v.placa || '').toLowerCase().includes(term) ||
                    (v.marca || '').toLowerCase().includes(term) ||
                    (v.modelo || '').toLowerCase().includes(term)
                );
            }
            renderTabla(filtrados);
        } catch (error) {
            tbody.innerHTML = `<tr><td colspan="7" style="color:var(--danger);">${error.message}</td></tr>`;
        }
    }

    function badgeEstado(estado) {
        if (estado === 'disponible') return 'badge-success';
        if (estado === 'en_ruta' || estado === 'mantenimiento') return 'badge-warning';
        return 'badge-danger';
    }

    function renderTabla(registros) {
        const tbody = document.getElementById('tablaVehiculosBody');
        const esAdmin = ApiClient.isAdmin();

        if (!registros.length) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--muted);">No se encontraron vehículos.</td></tr>';
            return;
        }

        tbody.innerHTML = registros.map(v => {
            const tipo = v.tipo_vehiculo || v.tipo || '-';
            const capacidad = v.capacidad_carga ?? v.capacidad_kg;
            const botonesAdmin = esAdmin ? `
                <button class="btn btn-info btn-sm" onclick="VehiculosModule.abrirFormulario(${v.id})">Editar</button>
                <select class="btn btn-secondary btn-sm" style="padding:4px 6px;" onchange="VehiculosModule.cambiarEstado(${v.id}, this.value)">
                    <option value="">Estado...</option>
                    <option value="disponible">Disponible</option>
                    <option value="mantenimiento">Mantenimiento</option>
                    <option value="inactivo">Inactivo</option>
                </select>
            ` : '<span style="color:var(--muted);font-size:0.82rem;">Solo lectura</span>';

            return `
                <tr>
                    <td>${v.id}</td>
                    <td><strong>${v.placa}</strong></td>
                    <td>${v.marca} ${v.modelo}${v.anio ? ` (${v.anio})` : ''}</td>
                    <td>${tipo}</td>
                    <td>${capacidad ? `${capacidad} kg` : '-'}</td>
                    <td><span class="badge ${badgeEstado(v.estado)}">${v.estado}</span></td>
                    <td class="actions-cell">${botonesAdmin}</td>
                </tr>
            `;
        }).join('');
    }

    function abrirFormulario(id = null) {
        const v = id ? listaVehiculos.find(item => item.id === id) : null;
        const tipoActual = v ? (v.tipo_vehiculo || v.tipo) : '';
        const capActual = v ? (v.capacidad_carga ?? v.capacidad_kg ?? '') : '';

        const html = `
            <form id="formVehiculo">
                <div class="form-grid">
                    <div class="form-group">
                        <label>Placa *</label>
                        <input type="text" id="vehPlaca" value="${v ? v.placa : ''}" placeholder="Ej. ABC-123" required>
                    </div>
                    <div class="form-group">
                        <label>Marca *</label>
                        <input type="text" id="vehMarca" value="${v ? v.marca : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Modelo *</label>
                        <input type="text" id="vehModelo" value="${v ? v.modelo : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Año *</label>
                        <input type="number" id="vehAnio" value="${v ? (v.anio || 2024) : 2024}" min="1990" max="2030" required>
                    </div>
                    <div class="form-group">
                        <label>Tipo de Vehículo *</label>
                        <select id="vehTipo" required>
                            ${['Camión', 'Tractomula', 'Furgón', 'Camioneta'].map(t =>
                                `<option value="${t}" ${tipoActual === t ? 'selected' : ''}>${t}</option>`
                            ).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Capacidad (kg) *</label>
                        <input type="number" id="vehCapacidad" value="${capActual}" min="100" required>
                    </div>
                    <div class="form-group">
                        <label>Vencimiento SOAT *</label>
                        <input type="date" id="vehSoat" value="${v ? (v.fecha_vencimiento_soat || '') : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Vencimiento Tecnomecánica *</label>
                        <input type="date" id="vehTecno" value="${v ? (v.fecha_vencimiento_tecnomecanica || '') : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Estado</label>
                        <select id="vehEstado">
                            <option value="disponible" ${!v || v.estado === 'disponible' ? 'selected' : ''}>Disponible</option>
                            <option value="mantenimiento" ${v && v.estado === 'mantenimiento' ? 'selected' : ''}>Mantenimiento</option>
                            <option value="inactivo" ${v && v.estado === 'inactivo' ? 'selected' : ''}>Inactivo</option>
                        </select>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" onclick="cerrarModal()">Cancelar</button>
                    <button type="submit" class="btn btn-primary" id="btnGuardarVehiculo">${v ? 'Actualizar' : 'Guardar'}</button>
                </div>
            </form>
        `;

        abrirModal(v ? `Editar Vehículo ${v.placa}` : 'Registrar Nuevo Vehículo', html);

        document.getElementById('formVehiculo').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btnGuardarVehiculo');
            btn.disabled = true;

            const payload = {
                placa: document.getElementById('vehPlaca').value.trim().toUpperCase(),
                marca: document.getElementById('vehMarca').value.trim(),
                modelo: document.getElementById('vehModelo').value.trim(),
                anio: parseInt(document.getElementById('vehAnio').value, 10),
                tipo_vehiculo: document.getElementById('vehTipo').value,
                capacidad_carga: parseFloat(document.getElementById('vehCapacidad').value),
                fecha_vencimiento_soat: document.getElementById('vehSoat').value,
                fecha_vencimiento_tecnomecanica: document.getElementById('vehTecno').value,
                estado: document.getElementById('vehEstado').value
            };

            try {
                await ApiClient.request(
                    v ? `${API_CONFIG.VEHICULOS}/vehiculos/${v.id}` : `${API_CONFIG.VEHICULOS}/vehiculos`,
                    { method: v ? 'PUT' : 'POST', body: JSON.stringify(payload) }
                );
                cerrarModal();
                mostrarAlertaGlobal(v ? 'Vehículo actualizado.' : 'Vehículo registrado.');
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
            await ApiClient.request(`${API_CONFIG.VEHICULOS}/vehiculos/${id}/estado`, {
                method: 'PATCH',
                body: JSON.stringify({ estado: nuevoEstado })
            });
            mostrarAlertaGlobal(`Vehículo actualizado a ${nuevoEstado}.`);
            await aplicarFiltros();
            if (typeof cargarKPIs === 'function') await cargarKPIs();
        } catch (error) {
            mostrarAlertaGlobal(error.message, 'error');
        }
    }

    function aplicarFiltros() {
        const busqueda = document.getElementById('filtroVehBusqueda')?.value.trim() || '';
        const estado = document.getElementById('filtroVehEstado')?.value || '';
        return cargar({ busqueda, estado });
    }

    function init() {
        document.getElementById('btnNuevoVehiculo')?.addEventListener('click', () => abrirFormulario());
        document.getElementById('filtroVehBusqueda')?.addEventListener('input', aplicarFiltros);
        document.getElementById('filtroVehEstado')?.addEventListener('change', aplicarFiltros);
    }

    return { init, cargar, abrirFormulario, cambiarEstado, getLista: () => listaVehiculos };
})();