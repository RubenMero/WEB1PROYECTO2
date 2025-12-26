document.addEventListener('DOMContentLoaded', () => {
    const user = window.CURRENT_USER;
    const isAdministrador = user.permissions.includes('vehiculos-full');
    const isRW = user.permissions.includes('vehiculos-rw'); // Supervisor
    
    const vehiculoForm = document.getElementById('vehiculoForm');
    const vehiculoFormCard = document.getElementById('vehiculoFormCard');
    const tableBody = document.getElementById('vehiculosTableBody');
    const btnSubmit = document.getElementById('btnSubmit');
    const thAcciones = document.getElementById('thAcciones');

    let isEditing = false;
    let currentVehiculoId = null;

    // RBAC: Ocultar formulario si el rol solo permite consulta (Guardia)
    if (!isAdministrador && !isRW) {
        if (vehiculoFormCard) vehiculoFormCard.style.display = 'none';
        if (thAcciones) thAcciones.style.display = 'none';
    }

    function loadVehiculos() {
        const vehiculos = window.getStoredData('vehiculos');
        tableBody.innerHTML = '';

        vehiculos.forEach(v => {
            const row = tableBody.insertRow();

            const estadoBadge = v.estado === 'Autorizado' ? 
                                `<span class="badge badge-success">Autorizado</span>` : 
                                `<span class="badge badge-danger">Suspendido</span>`;
            
            let accionesHTML = 'N/A';
            if (isAdministrador || isRW) {
                accionesHTML = `
                    <button class="btn btn-secondary btn-sm" onclick="editVehiculo(${v.id})">Editar</button>
                `;
            }
            
            if (isAdministrador) {
                accionesHTML += `<button class="btn btn-danger btn-sm" onclick="deleteVehiculo(${v.id})">Eliminar</button>`;
            }

            row.innerHTML = `
                <td>${v.placa}</td>
                <td>${v.propietario}</td>
                <td>${v.idConductor}</td>
                <td>${v.tipoVehiculo}</td>
                <td>${v.tipoUsuario}</td>
                <td>${estadoBadge}</td>
                <td style="${(!isAdministrador && !isRW) ? 'display: none;' : ''}">${accionesHTML}</td>
            `;
        });
    }

    vehiculoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        // Mapeo de campos según el nuevo HTML (modelo = ID Conductor)
        const data = {
            placa: document.getElementById('placa').value.trim().toUpperCase(),
            propietario: document.getElementById('propietario').value.trim(),
            idConductor: document.getElementById('modelo').value.trim(), 
            tipoVehiculo: document.getElementById('tipoVehiculo').value,
            tipoUsuario: document.getElementById('tipoUsuario').value,
            estado: document.getElementById('estado').value,
        };

        if (!window.isValidPlaca(data.placa)) {
            window.showNotification('Placa inválida. Formato: XXX-123 o XXX-1234', 'error');
            return;
        }

        let vehiculos = window.getStoredData('vehiculos');
        
        if (isEditing) {
            const index = vehiculos.findIndex(v => v.id === currentVehiculoId);
            if (index !== -1) {
                vehiculos[index] = { ...vehiculos[index], ...data };
                window.setStoredData('vehiculos', vehiculos);
                window.showNotification(`Vehículo ${data.placa} actualizado.`, 'success');
            }
        } else {
            if (vehiculos.some(v => v.placa === data.placa)) {
                window.showNotification('Error: Placa ya registrada.', 'error');
                return;
            }

            const newVehiculo = {
                ...data,
                id: vehiculos.length > 0 ? Math.max(...vehiculos.map(v => v.id)) + 1 : 1,
            };

            vehiculos.push(newVehiculo);
            window.setStoredData('vehiculos', vehiculos);
            window.showNotification(`Vehículo ${data.placa} registrado.`, 'success');
        }

        resetForm();
        loadVehiculos(); 
    });

    window.editVehiculo = function(id) {
        const vehiculos = window.getStoredData('vehiculos');
        const v = vehiculos.find(veh => veh.id === id);

        if (v) {
            isEditing = true;
            currentVehiculoId = id;
            document.getElementById('vehiculoId').value = id;
            document.getElementById('placa').value = v.placa;
            document.getElementById('propietario').value = v.propietario;
            document.getElementById('modelo').value = v.idConductor;
            document.getElementById('tipoVehiculo').value = v.tipoVehiculo;
            document.getElementById('tipoUsuario').value = v.tipoUsuario;
            document.getElementById('estado').value = v.estado;
            
            document.getElementById('placa').disabled = true;
            btnSubmit.textContent = 'Guardar Cambios';
            btnSubmit.classList.replace('btn-primary', 'btn-success');
        }
    };
    
    window.deleteVehiculo = function(id) {
        if (!isAdministrador) return;
        if (confirm('¿Eliminar este vehículo permanentemente?')) {
            let vehiculos = window.getStoredData('vehiculos').filter(v => v.id !== id);
            window.setStoredData('vehiculos', vehiculos);
            window.showNotification('Vehículo eliminado.', 'success');
            loadVehiculos();
        }
    };

    function resetForm() {
        vehiculoForm.reset();
        isEditing = false;
        currentVehiculoId = null;
        document.getElementById('placa').disabled = false;
        btnSubmit.textContent = 'Registrar Vehículo';
        btnSubmit.classList.replace('btn-success', 'btn-primary');
    }

    document.getElementById('btnLimpiar').addEventListener('click', resetForm);
    loadVehiculos();
});