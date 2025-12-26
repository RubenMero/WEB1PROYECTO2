document.addEventListener('DOMContentLoaded', () => {
    const user = window.CURRENT_USER;
    const isGuardia = user.role === 'GUARDIA';
    const reporteForm = document.getElementById('reporteForm');
    const groupFechaDesde = document.getElementById('groupFechaDesde');
    const groupFechaHasta = document.getElementById('groupFechaHasta');
    const reporteVisualizacion = document.getElementById('reporteVisualizacion');
    const reportExportButtons = document.getElementById('reportExportButtons');

    if (isGuardia) {
        groupFechaDesde.style.display = 'none';
        groupFechaHasta.style.display = 'none';
        reportExportButtons.style.display = 'none';
    }

    reporteForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const tipoReporte = document.getElementById('tipoReporte').value;
        let fechaDesde = document.getElementById('fechaDesde').value;
        let fechaHasta = document.getElementById('fechaHasta').value;
        
        const allIngresos = window.getStoredData('ingresos');
        const allVehiculos = window.getStoredData('vehiculos');

        if (isGuardia) {
            fechaDesde = window.getTodayDateString();
            fechaHasta = window.getTodayDateString();
        } else if (!fechaDesde || !fechaHasta) {
            window.showNotification('Debe seleccionar el rango de fechas.', 'error');
            return;
        }
        
        const filteredData = allIngresos.filter(i => 
            i.fechaIngreso >= fechaDesde && i.fechaIngreso <= fechaHasta
        );
        
        let reportHTML = '';
        let reportTitle = `Reporte de ${tipoReporte.toUpperCase()} (${fechaDesde} a ${fechaHasta})`;

        // Limpiar área de reporte
        document.getElementById('reportContent').innerHTML = '';

        switch (tipoReporte) {
            case 'ingresos':
                reportHTML = generateIngresosReport(filteredData);
                break;
            case 'usuarios':
                // Insertamos primero el gráfico y luego la tabla
                reportHTML = renderReportChart('Usuarios', filteredData) + generateUsuariosReport(filteredData);
                break;
            case 'permanencia':
                reportHTML = renderReportChart('Permanencia', filteredData) + generatePermanenciaReport(filteredData);
                break;
            case 'vehiculos':
                if (isGuardia) return;
                reportHTML = generateVehiculosReport(allVehiculos);
                break;
        }

        document.getElementById('tituloReporteVisual').textContent = reportTitle;
        document.getElementById('reportContent').innerHTML = reportHTML;
        reporteVisualizacion.style.display = 'block';
        window.showNotification('Reporte y gráficos generados.', 'success');
    });

    // --- NUEVA FUNCIÓN DE GRÁFICOS BONITOS ---
    function renderReportChart(titulo, data) {
        let conteo = {};
        let total = data.length;
        
        if (titulo === 'Usuarios') {
            data.forEach(i => conteo[i.tipoUsuario] = (conteo[i.tipoUsuario] || 0) + 1);
        } else {
            // Para permanencia agrupamos por rangos
            conteo = {"< 1h": 0, "1-4h": 0, "4-8h": 0, "> 8h": 0};
            data.filter(i => i.salidaTimestamp).forEach(i => {
                const horas = (i.salidaTimestamp - i.ingresoTimestamp) / (1000 * 3600);
                if (horas < 1) conteo["< 1h"]++;
                else if (horas < 4) conteo["1-4h"]++;
                else if (horas < 8) conteo["4-8h"]++;
                else conteo["> 8h"]++;
            });
        }

        let chartHTML = `
            <div class="report-chart-box" style="background: #fdfdfd; border: 1px solid #eee; padding: 20px; border-radius: 8px; margin-bottom: 25px;">
                <h4 style="color: var(--color-primary); margin-bottom: 15px; border-bottom: 2px solid #eee; padding-bottom: 5px;">
                    Análisis Visual: ${titulo}
                </h4>
                <div style="display: flex; flex-direction: column; gap: 12px;">`;

        for (const [key, value] of Object.entries(conteo)) {
            const porcentaje = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
            chartHTML += `
                <div style="width: 100%;">
                    <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px;">
                        <span style="font-weight: 600;">${key}</span>
                        <span>${value} (${porcentaje}%)</span>
                    </div>
                    <div style="background: #e9ecef; height: 10px; border-radius: 5px; overflow: hidden;">
                        <div style="background: linear-gradient(90deg, var(--color-primary), #ff4d6a); width: ${porcentaje}%; height: 100%; transition: width 0.8s ease;"></div>
                    </div>
                </div>`;
        }
        chartHTML += `</div></div>`;
        return chartHTML;
    }

    // --- Funciones de Tabla ---
    function generateIngresosReport(data) {
        let tableHTML = `<h5>Detalle de Movimientos (${data.length} registros)</h5>
            <table class="data-table">
                <thead><tr><th>Placa</th><th>Ingreso</th><th>Salida</th><th>Estado</th></tr></thead>
                <tbody>`;
        data.forEach(i => {
            tableHTML += `<tr>
                <td>${i.placa}</td>
                <td>${i.horaIngreso}</td>
                <td>${i.horaSalida || '---'}</td>
                <td><span class="badge ${i.estado === 'ACTIVO' ? 'badge-success' : 'badge-danger'}">${i.estado}</span></td>
            </tr>`;
        });
        return tableHTML + '</tbody></table>';
    }

    function generateUsuariosReport(data) {
        return `<p style="margin-top:10px"><i>* Desglose detallado en la tabla superior.</i></p>`;
    }

    function generatePermanenciaReport(data) {
        const salidas = data.filter(i => i.salidaTimestamp);
        const avgMs = salidas.reduce((sum, i) => sum + (i.salidaTimestamp - i.ingresoTimestamp), 0) / (salidas.length || 1);
        const avgHours = (avgMs / (1000 * 3600)).toFixed(2);
        return `<div class="info-card" style="background: #fff3f3; border-left: 5px solid var(--color-primary); padding: 15px;">
                    <strong>Tiempo Promedio de Estancia:</strong> ${avgHours} horas.
                </div>`;
    }

    function generateVehiculosReport(data) {
        let tableHTML = `<table class="data-table">
            <thead><tr><th>Placa</th><th>Propietario</th><th>Tipo</th><th>Estado</th></tr></thead><tbody>`;
        data.forEach(v => {
            tableHTML += `<tr><td>${v.placa}</td><td>${v.propietario}</td><td>${v.tipoUsuario}</td><td>${v.estado}</td></tr>`;
        });
        return tableHTML + '</tbody></table>';
    }
});