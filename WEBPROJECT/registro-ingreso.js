document.addEventListener('DOMContentLoaded', () => {
    const ingresoForm = document.getElementById('ingresoForm');
    const placaInput = document.getElementById('placa');
    const tableBody = document.getElementById('tablaIngresos');
    
    // Reloj en tiempo real
    function updateTime() {
        const now = new Date();
        const element = document.getElementById('horaActual');
        if (element) element.textContent = now.toLocaleTimeString();
    }
    setInterval(updateTime, 1000);
    updateTime();

    // === FUNCIÓN DE AUTOCOMPLETADO ===
    placaInput.addEventListener('blur', () => {
        const placa = placaInput.value.trim().toUpperCase();
        if (placa.length >= 6) {
            const vehiculos = window.getStoredData('vehiculos');
            const vehiculoMatch = vehiculos.find(v => v.placa === placa);

            if (vehiculoMatch) {
                if (vehiculoMatch.estado === 'Suspendido') {
                    window.showNotification('ATENCIÓN: Este vehículo está SUSPENDIDO.', 'error');
                    // Opcional: limpiar campos si está suspendido
                } else {
                    window.showNotification('Vehículo autorizado detectado.', 'success');
                }

                // Rellenar campos automáticamente
                document.getElementById('idConductor').value = vehiculoMatch.idConductor;
                document.getElementById('tipoVehiculo').value = vehiculoMatch.tipoVehiculo;
                document.getElementById('tipoUsuario').value = vehiculoMatch.tipoUsuario;
                
                // Si tienes un campo de observaciones podrías poner "Vehículo Registrado"
                document.getElementById('observaciones').value = `Propietario: ${vehiculoMatch.propietario}`;
            }
        }
    });

    function loadLastIngresos() {
        const ingresos = window.getStoredData('ingresos');
        const sortedIngresos = ingresos
            .sort((a, b) => new Date(b.ingresoTimestamp) - new Date(a.ingresoTimestamp))
            .slice(0, 5);

        tableBody.innerHTML = '';

        if (sortedIngresos.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6">Aún no hay registros de ingreso.</td></tr>';
            return;
        }

        sortedIngresos.forEach(i => {
            const row = tableBody.insertRow();
            // Si es registrado y autorizado sale verde, si no, naranja
            const autorizadoBadge = i.isRegistered ? 
                                    `<span class="badge badge-success">Socio / ULEAM</span>` : 
                                    `<span class="badge badge-warning">Visitante</span>`;
                
            row.innerHTML = `
                <td>${i.horaIngreso}</td>
                <td>${i.placa}</td>
                <td>${i.tipoVehiculo}</td>
                <td><strong>${i.tipoUsuario}</strong></td>
                <td>${i.idConductor}</td>
                <td>${autorizadoBadge}</td>
            `;
        });
    }

    ingresoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const placa = document.getElementById('placa').value.trim().toUpperCase();
        const idConductor = document.getElementById('idConductor').value.trim();
        const tipoVehiculo = document.getElementById('tipoVehiculo').value;
        const tipoUsuario = document.getElementById('tipoUsuario').value;
        const observaciones = document.getElementById('observaciones').value.trim();

        // Validaciones
        if (!window.isValidPlaca(placa)) {
            window.showNotification('Placa inválida. Formato: XXX-123 o XXX-1234', 'error');
            return;
        }

        if (window.getActiveEntries().length >= window.MAX_CAPACITY) {
            window.showNotification('Acceso Denegado. Capacidad máxima alcanzada.', 'error');
            return;
        }
        
        if (window.getActiveEntries().some(i => i.placa === placa)) {
            window.showNotification(`Error: El vehículo ${placa} ya está adentro.`, 'error');
            return;
        }

        // Verificar si existe en el catálogo para el reporte
        const vehiculos = window.getStoredData('vehiculos');
        const vehiculoRegistrado = vehiculos.find(v => v.placa === placa);
        const isRegistered = vehiculoRegistrado && vehiculoRegistrado.estado === 'Autorizado';
        
        const ingresos = window.getStoredData('ingresos');
        const now = new Date();
        const newEntry = {
            id: ingresos.length > 0 ? Math.max(...ingresos.map(i => i.id)) + 1 : 1,
            placa: placa,
            idConductor: idConductor,
            tipoVehiculo: tipoVehiculo,
            tipoUsuario: tipoUsuario,
            isRegistered: isRegistered,
            fechaIngreso: window.getTodayDateString(),
            horaIngreso: now.toLocaleTimeString(),
            ingresoTimestamp: now.getTime(),
            registradoPor: window.CURRENT_USER.username,
            observaciones: observaciones,
            estado: 'ACTIVO',
            fechaSalida: null,
            horaSalida: null,
            salidaTimestamp: null,
        };

        ingresos.push(newEntry);
        window.setStoredData('ingresos', ingresos);
        
        window.showNotification(`Ingreso registrado: ${placa}`, 'success');
        ingresoForm.reset();
        loadLastIngresos();
    });

    loadLastIngresos();
});