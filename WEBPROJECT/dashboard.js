document.addEventListener('DOMContentLoaded', () => {
    const today = window.getTodayDateString();

    function updateDashboard() {
        const ingresos = window.getStoredData('ingresos');
        const ingresosHoy = ingresos.filter(i => i.fechaIngreso === today);
        const vehiculosEnCampus = window.getActiveEntries();
        const salidasRegistradas = ingresosHoy.filter(i => i.estado === 'INACTIVO');
        const capacidadOcupada = vehiculosEnCampus.length;
        const ocupacionPercent = ((capacidadOcupada / window.MAX_CAPACITY) * 100).toFixed(1);

        // Actualizar contadores superiores
        document.getElementById('totalIngresos').textContent = ingresosHoy.length;
        document.getElementById('vehiculosEnCampus').textContent = capacidadOcupada;
        document.getElementById('salidasRegistradas').textContent = salidasRegistradas.length;
        document.getElementById('capacidadOcupada').textContent = `${ocupacionPercent}%`;
        document.getElementById('ocupacionDetalle').textContent = `${capacidadOcupada} / ${window.MAX_CAPACITY} espacios`;

        // Tabla de últimos movimientos
        const ultimosMovimientos = ingresos
            .sort((a, b) => new Date(b.ingresoTimestamp) - new Date(a.ingresoTimestamp))
            .slice(0, 5);

        const tableBody = document.getElementById('ultimosMovimientosTable');
        tableBody.innerHTML = '';

        if (ultimosMovimientos.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="4">No hay movimientos recientes.</td></tr>';
        } else {
            ultimosMovimientos.forEach(movimiento => {
                const row = tableBody.insertRow();
                const hora = movimiento.horaSalida ? movimiento.horaSalida : movimiento.horaIngreso;
                const estado = movimiento.estado === 'ACTIVO' ? 
                               `<span class="badge badge-success">Dentro</span>` : 
                               `<span class="badge badge-danger">Salió</span>`;
                
                row.innerHTML = `
                    <td>${hora}</td>
                    <td>${movimiento.placa}</td>
                    <td>${movimiento.tipoVehiculo}</td>
                    <td>${estado}</td>
                `;
            });
        }

        // --- LÓGICA DEL GRÁFICO PROFESIONAL ---
        const user = window.CURRENT_USER;
        if (user.role === 'GUARDIA') {
             const chartContainer = document.querySelector('.chart-container');
             if (chartContainer) chartContainer.style.display = 'none';
        } else {
            // Si el usuario es Admin o Supervisor, renderizar gráfico interactivo
            window.renderChart('hoy'); 
        }
    }

    // Función global para que los botones del gráfico funcionen
    window.renderChart = function(periodo) {
        const chartArea = document.querySelector('.chart');
        if (!chartArea) return;

        const ingresos = window.getStoredData('ingresos');
        const ahora = new Date();
        let etiquetas = [];
        let datos = [];

        if (periodo === 'hoy') {
            etiquetas = ['06:00', '09:00', '12:00', '15:00', '18:00', '21:00'];
            datos = [0, 0, 0, 0, 0, 0];
            const hoyStr = window.getTodayDateString();
            
            ingresos.filter(i => i.fechaIngreso === hoyStr).forEach(i => {
                const h = new Date(i.ingresoTimestamp).getHours();
                if (h >= 6 && h < 9) datos[0]++;
                else if (h >= 9 && h < 12) datos[1]++;
                else if (h >= 12 && h < 15) datos[2]++;
                else if (h >= 15 && h < 18) datos[3]++;
                else if (h >= 18 && h < 21) datos[4]++;
                else if (h >= 21) datos[5]++;
            });
        } else {
            // Últimos 30 días agrupados por semanas
            etiquetas = ['Hace 3 semanas', 'Hace 2 semanas', 'Semana Pasada', 'Esta Semana'];
            datos = [0, 0, 0, 0];
            const msPorSemana = 7 * 24 * 60 * 60 * 1000;

            ingresos.forEach(i => {
                const dif = ahora - i.ingresoTimestamp;
                if (dif <= msPorSemana) datos[3]++;
                else if (dif <= msPorSemana * 2) datos[2]++;
                else if (dif <= msPorSemana * 3) datos[1]++;
                else if (dif <= msPorSemana * 4) datos[0]++;
            });
        }

        const maxVal = Math.max(...datos, 1);

        // Construir HTML del gráfico "Bonito"
        let html = `
            <div style="display: flex; justify-content: center; gap: 10px; margin-bottom: 20px;">
                <button onclick="renderChart('hoy')" style="padding: 5px 15px; border-radius: 20px; border: none; cursor: pointer; background: ${periodo === 'hoy' ? 'var(--color-primary)' : '#ddd'}; color: ${periodo === 'hoy' ? 'white' : '#333'}">Hoy</button>
                <button onclick="renderChart('mes')" style="padding: 5px 15px; border-radius: 20px; border: none; cursor: pointer; background: ${periodo === 'mes' ? 'var(--color-primary)' : '#ddd'}; color: ${periodo === 'mes' ? 'white' : '#333'}">Últimos 30 días</button>
            </div>
            <div style="display: flex; align-items: flex-end; height: 180px; gap: 20px; padding: 10px; border-bottom: 2px solid #eee;">
        `;

        datos.forEach((val, idx) => {
            const altura = (val / maxVal) * 100;
            html += `
                <div style="flex: 1; display: flex; flex-direction: column; align-items: center; height: 100%;">
                    <div style="width: 100%; max-width: 40px; background: linear-gradient(180deg, #ff4d6a 0%, var(--color-primary) 100%); 
                                height: ${altura}%; border-radius: 6px 6px 0 0; position: relative; transition: height 0.6s cubic-bezier(0.4, 0, 0.2, 1);
                                box-shadow: 0 4px 6px rgba(0,0,0,0.1);" title="${val} ingresos">
                        <span style="position: absolute; top: -22px; width: 100%; text-align: center; font-size: 11px; font-weight: bold; color: var(--color-primary);">${val > 0 ? val : ''}</span>
                    </div>
                    <span style="font-size: 10px; color: #666; margin-top: 10px; text-align: center;">${etiquetas[idx]}</span>
                </div>
            `;
        });

        html += `</div>`;
        chartArea.innerHTML = html;
    };

    updateDashboard();
    setInterval(updateDashboard, 60000); 
});