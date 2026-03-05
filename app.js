// - INICIALIZACIÓN DE SUPABASE -
const supabaseUrl = 'https://pdggnzcswtklsuzinekt.supabase.co'; // Reemplaza con tu URL
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBkZ2duemNzd3RrbHN1emluZWt0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2ODYwMTksImV4cCI6MjA2NzI2MjAxOX0.rd9PC9sG1n8L-1EnGutZoL74SyF_2Q_bIs7KmU7u780'; // Reemplaza con tu Anon Key
const { createClient } = supabase;
const supabaseClient = createClient(supabaseUrl, supabaseAnonKey);
let evidenciasExcesosGlobales = {}; // Para las cartas de exceso de velocidad

// - CONSTANTES -
const CAUSAS_EXTERNAS = ["Emergencia médica", "Situación de seguridad", "Otros"]; // Motivos de justificación

// - FUNCIONES AUXILIARES -
function mostrarAlerta(mensaje, tipo = 'success') {
    const alerta = document.createElement('div');
    alerta.className = `alert alert-${tipo} alert-temporal`;
    alerta.textContent = mensaje;
    alerta.style.position = 'fixed';
    alerta.style.top = '20px';
    alerta.style.right = '20px';
    alerta.style.padding = '15px';
    alerta.style.borderRadius = '8px';
    alerta.style.fontSize = '16px';
    alerta.style.fontWeight = 'bold';
    alerta.style.zIndex = '1000';
    alerta.style.opacity = '0';
    alerta.style.transition = 'opacity 0.3s ease-out';

    if (tipo === 'success') {
        alerta.style.backgroundColor = '#d4edda';
        alerta.style.color = '#155724';
        alerta.style.borderColor = '#c3e6cb';
    } else if (tipo === 'info') {
        alerta.style.backgroundColor = '#cce5ff';
        alerta.style.color = '#004085';
        alerta.style.borderColor = '#b8daff';
    } else if (tipo === 'danger') {
         alerta.style.backgroundColor = '#f8d7da';
         alerta.style.color = '#721c24';
         alerta.style.borderColor = '#f5c6cb';
    }

    document.body.appendChild(alerta);

    setTimeout(() => {
        alerta.style.opacity = '1';
    }, 10);

    setTimeout(() => {
        alerta.style.opacity = '0';
        setTimeout(() => {
            if (document.body.contains(alerta)) {
                document.body.removeChild(alerta);
            }
        }, 300);
    }, 3000);
}

// - CARGA DE DATOS -
// - CARGA DE DATOS -
async function cargarConductoresVehiculos() {
    try {
        // LEER DE TABLA ESPECÍFICA PARA EXCESOS/PARADAS
        const { data: conductores, error: errorCond } = await supabaseClient.from('conductores_exce_para').select('id, nombre') .order('nombre', { ascending: true });
        if (errorCond) throw errorCond;

        // LEER DE TABLA ESPECÍFICA PARA EXCESOS/PARADAS
        const { data: vehiculos, error: errorVeh } = await supabaseClient.from('vehiculos_exce_para').select('id, numero_interno');
        if (errorVeh) throw errorVeh;

        // El resto del código para poblar los selects permanece IGUAL
        const selectCond = document.getElementById('conductor_id_vel'); // O 'conductor_id_par' en el script de paradas
        const selectVeh = document.getElementById('vehiculo_id_vel'); // O 'vehiculo_id_par' en el script de paradas

        if (selectCond) {
            selectCond.innerHTML = '<option value="">-- Seleccionar Conductor --</option>';
            conductores.forEach(c => {
                const option = document.createElement('option');
                option.value = c.id;
                option.textContent = c.nombre;
                selectCond.appendChild(option);
            });
        }
        if (selectVeh) {
            selectVeh.innerHTML = '<option value="">-- Seleccionar Vehículo --</option>';
            vehiculos.forEach(v => {
                const option = document.createElement('option');
                option.value = v.id;
                option.textContent = v.numero_interno;
                selectVeh.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error al cargar conductores o vehículos (Exce/Para):', error);
        mostrarAlerta(`Error al cargar datos: ${error.message}`, 'danger');
    }
}
// - LÓGICA DE FORMULARIO -
document.addEventListener('DOMContentLoaded', function() {
    cargarConductoresVehiculos();

    // Manejar cambio en velocidades para evaluar justificación
    const velocidadMaxInput = document.getElementById('velocidad_max_permitida');
    const velocidadAlcInput = document.getElementById('velocidad_alcanzada');
    const justificacionContainer = document.getElementById('justificacion-vel-container');
    const justificadoSiRadio = document.querySelector('input[name="justificado_vel"][value="si"]');
    const justificadoNoRadio = document.querySelector('input[name="justificado_vel"][value="no"]');
    const motivoSelect = document.getElementById('motivo_justificacion_vel');

    function evaluarJustificacionVel() {
        if (velocidadMaxInput && velocidadAlcInput && justificacionContainer) {
            const max = parseInt(velocidadMaxInput.value) || 0;
            const alc = parseInt(velocidadAlcInput.value) || 0;
            // Mostrar la sección de justificación si la velocidad alcanzada supera la permitida
            if (alc > max) {
                justificacionContainer.style.display = 'block';
            } else {
                justificacionContainer.style.display = 'none';
                // Si no hay exceso, deseleccionar justificación y deshabilitar motivo
                if (justificadoNoRadio) justificadoNoRadio.checked = true;
                if (motivoSelect) {
                    motivoSelect.disabled = true;
                    motivoSelect.value = '';
                }
            }
        }
    }

    if (velocidadMaxInput && velocidadAlcInput) {
        velocidadMaxInput.addEventListener('input', evaluarJustificacionVel);
        velocidadAlcInput.addEventListener('input', evaluarJustificacionVel);
    }

    // Manejar cambio en justificación para habilitar/deshabilitar motivo
    if (justificadoSiRadio && justificadoNoRadio && motivoSelect) {
        function toggleMotivoSelect() {
            motivoSelect.disabled = !justificadoSiRadio.checked;
            if (!justificadoSiRadio.checked) {
                motivoSelect.value = '';
            }
        }
        justificadoSiRadio.addEventListener('change', toggleMotivoSelect);
        justificadoNoRadio.addEventListener('change', toggleMotivoSelect);
    }

    // Manejar cálculo y guardado
    const btnCalcular = document.getElementById('btn-calcular-vel');
    if (btnCalcular) {
        btnCalcular.addEventListener('click', async function() {
            btnCalcular.disabled = true; // Prevenir doble clic
            try {
                const formData = new FormData(document.getElementById('formExcesoVelocidad'));
                const datosParaGuardar = {
                    fecha_registro: formData.get('fecha_registro_vel'),
                    conductor_id: parseInt(formData.get('conductor_id_vel')),
                    vehiculo_id: parseInt(formData.get('vehiculo_id_vel')),
                    ruta: formData.get('ruta_vel'),
                    velocidad_max_permitida: parseInt(formData.get('velocidad_max_permitida')),
                    velocidad_alcanzada: parseInt(formData.get('velocidad_alcanzada')),
                    lugar: formData.get('lugar'),
                    justificado: formData.get('justificado_vel') === 'si', // Booleano
                    motivo_justificacion: formData.get('justificado_vel') === 'si' ? formData.get('motivo_justificacion_vel') : null
                };

                // --- CÁLCULO DE CLASIFICACIÓN ---
                let tipoClasificacion = '';
                let detalleClasificacion = '';
                const exceso = datosParaGuardar.velocidad_alcanzada - datosParaGuardar.velocidad_max_permitida;

                if (exceso > 0) {
                    if (datosParaGuardar.justificado) {
                        tipoClasificacion = 'A Tiempo'; // O un tipo específico para justificado
                        detalleClasificacion = `Exceso de velocidad de ${exceso} km/h justificado (${datosParaGuardar.motivo_justificacion}).`;
                    } else {
                        tipoClasificacion = 'Novedad Injustificada'; // O 'Novedad Leve' según regla de negocio
                        detalleClasificacion = `Exceso de velocidad de ${exceso} km/h no justificado (Vel. Permitida: ${datosParaGuardar.velocidad_max_permitida}, Vel. Alcanzada: ${datosParaGuardar.velocidad_alcanzada}).`;
                    }
                } else {
                    tipoClasificacion = 'A Tiempo';
                    detalleClasificacion = 'No se registró exceso de velocidad.';
                }

                datosParaGuardar.clasificacion_final = tipoClasificacion;
                datosParaGuardar.detalle_clasificacion = detalleClasificacion;
                // --- FIN CÁLCULO ---

                const { data, error } = await supabaseClient.from('excesos_velocidad').insert([datosParaGuardar]).select();
                if (error) throw error;

                mostrarAlerta("¡Exceso de velocidad guardado con éxito!", "success");
                document.getElementById('formExcesoVelocidad').reset(); // Limpiar formulario
                // Ocultar la sección de justificación si se reinicia el formulario
                if (justificacionContainer) justificacionContainer.style.display = 'none';
                if (motivoSelect) {
                     motivoSelect.disabled = true;
                     motivoSelect.value = '';
                }

            } catch (error) {
                console.error('Error al guardar exceso de velocidad:', error);
                mostrarAlerta(`Error al guardar el exceso: ${error.message}`, "danger");
            } finally {
                btnCalcular.disabled = false; // Rehabilitar botón
            }
        });
    }

    // --- CARGA DE LISTAS E INFORMES ---
    // Similar a los viajes, pero adaptado a 'excesos_velocidad'
    // Cargar Registros
    const btnCargarRegistros = document.getElementById('btn-cargar-registros-vel');
    const tablaRegistrosContainer = document.getElementById('tabla-registros-vel-container');
    if (btnCargarRegistros && tablaRegistrosContainer) {
        btnCargarRegistros.addEventListener('click', async function() {
            try {
                const { data: excesos, error } = await supabaseClient
                    .from('excesos_velocidad')
                    .select(`
                        *,
                        conductores_exce_para!inner (nombre),
                        vehiculos_exce_para!inner (numero_interno)
                    `)
                    .order('created_at', { ascending: false });

                if (error) throw error;

                if (!excesos || excesos.length === 0) {
                    tablaRegistrosContainer.innerHTML = '<div class="empty-state"><i class="fas fa-table"></i><h3>No hay datos</h3></div>';
                    return;
                }

                // --- FILTRAR DUPLICADOS (si aplica) ---
                const excesosUnicos = excesos.filter((exc, index, self) =>
                    index === self.findIndex(e => e.id === exc.id)
                );
                // --- FIN FILTRO ---

                let tablaHTML = `<table id="tabla-registros-vel"><thead><tr><th>Fecha</th><th>Conductor</th><th>Vehículo</th><th>Ruta</th><th>Vel. Máx. Permitida</th><th>Vel. Alcanzada</th><th>Lugar</th><th>Justificado</th><th>Motivo Justificación</th><th>Clasificación</th><th>Detalle</th></tr></thead><tbody>`;
                excesosUnicos.forEach(exc => {
                    // Cambia .conductores por .conductores_exce_para
// Cambia .vehiculos por .vehiculos_exce_para
                     const conductorNombre = exc.conductores_exce_para?.nombre || 'Desconocido';
                     const vehiculoInterno = exc.vehiculos_exce_para?.numero_interno || 'Desconocido';
                    tablaHTML += `<tr>
                        <td>${exc.fecha_registro}</td>
                        <td>${conductorNombre}</td>
                        <td>${vehiculoInterno}</td>
                        <td>${exc.ruta}</td>
                        <td>${exc.velocidad_max_permitida}</td>
                        <td>${exc.velocidad_alcanzada}</td>
                        <td>${exc.lugar}</td>
                        <td>${exc.justificado ? 'Sí' : 'No'}</td>
                        <td>${exc.motivo_justificacion || 'N/A'}</td>
                        <td><span class="${exc.clasificacion_final === 'Novedad Injustificada' ? 'estado-novedad' : exc.clasificacion_final === 'Novedad Leve' ? 'estado-novedad-leve' : 'estado-a-tiempo'}">${exc.clasificacion_final}</span></td>
                        <td>${exc.detalle_clasificacion}</td>
                    </tr>`;
                });
                tablaHTML += `</tbody></table>`;
                tablaRegistrosContainer.innerHTML = tablaHTML;

            } catch (error) {
                console.error('Error al cargar registros de excesos:', error);
                tablaRegistrosContainer.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><h3>Error al cargar datos</h3></div>';
            }
        });
    }

    // Cargar Informe Advertencias
// --- CARGAR INFORME ADVERTENCIAS EXCESOS (ACTUALIZADO) ---
const btnCargarInformeAdvVel = document.getElementById('btn-cargar-informe-adv-vel');
const tablaInformeAdvVel = document.getElementById('tabla-informe-adv-vel');

if (btnCargarInformeAdvVel && tablaInformeAdvVel) {
    btnCargarInformeAdvVel.addEventListener('click', async function() {
        try {
            const { data: excesos, error } = await supabaseClient
                .from('excesos_velocidad')
                .select(`
                    *,
                    conductores_exce_para!inner (nombre),
                    vehiculos_exce_para!inner (numero_interno)
                `) // <--- IMPORTANTE: Ahora pedimos el número del vehículo
                .order('created_at', { ascending: false });

            if (error) throw error;

            if (!excesos || excesos.length === 0) {
                tablaInformeAdvVel.innerHTML = '<div class="empty-state"><h3>No hay datos</h3></div>';
                return;
            }

            const advertenciasPorConductor = {};
            const evidenciasPorConductor = {};

            excesos.forEach(exc => {
                const conductor = exc.conductores_exce_para?.nombre || 'Desconocido';
                const excesoVel = exc.velocidad_alcanzada - exc.velocidad_max_permitida;

                // Solo contamos si es exceso real y no está justificado
                if (excesoVel > 0 && !exc.justificado) {
                    if (!advertenciasPorConductor[conductor]) {
                        advertenciasPorConductor[conductor] = 0;
                        evidenciasPorConductor[conductor] = [];
                    }
                    advertenciasPorConductor[conductor]++;
                    evidenciasPorConductor[conductor].push(exc);
                }
            });

            // Guardamos las evidencias para que la carta pueda leerlas luego
            evidenciasExcesosGlobales = evidenciasPorConductor;

            let tablaHTML = `<table id="tabla-informe-adv-vel"><thead><tr><th>Conductor</th><th>Total Advertencias</th><th>Acción</th></tr></thead><tbody>`;
            
            for (const [conductor, count] of Object.entries(advertenciasPorConductor)) {
                tablaHTML += `<tr>
                    <td>${conductor}</td>
                    <td>${count}</td>
                    <td style="display: flex; gap: 10px;">
                        <button class="btn-ver-detalles" data-conductor="${conductor}">Ver Detalles</button>
                        
                        <!-- BOTÓN VERDE PARA LA CARTA -->
                        <button class="btn-generar-carta-vel" data-conductor="${conductor}" style="background: #10b981; color: white; border: none; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 0.8rem;">
                            <i class="fas fa-file-invoice"></i> Generar Notificación
                        </button>
                    </td>
                </tr>`;
            }
            tablaHTML += `</tbody></table>`;
            tablaInformeAdvVel.innerHTML = tablaHTML;

            // Evento para ver detalles (Modal azul)
            tablaInformeAdvVel.querySelectorAll('.btn-ver-detalles').forEach(btn => {
                btn.addEventListener('click', function() {
                    const cond = this.getAttribute('data-conductor');
                    const evidencias = evidenciasPorConductor[cond] || [];
                    let detalleHTML = `<h3>Excesos para ${cond}</h3><ul>`;
                    evidencias.forEach(exc => {
                        detalleHTML += `<li><strong>Fecha:</strong> ${exc.fecha_registro} | <strong>Vel:</strong> ${exc.velocidad_alcanzada}km/h (Límite: ${exc.velocidad_max_permitida})</li>`;
                    });
                    detalleHTML += `</ul>`;
                    
                    const modal = document.createElement('div');
                    modal.className = 'modal-detalles';
                    modal.innerHTML = `<div class="modal-content"><div class="modal-header"><h3>Detalles Advertencias</h3><button class="btn-cerrar-modal">&times;</button></div><div class="modal-body">${detalleHTML}</div></div>`;
                    document.body.appendChild(modal);
                    modal.querySelector('.btn-cerrar-modal').addEventListener('click', () => document.body.removeChild(modal));
                });
            });

        } catch (error) {
            console.error('Error:', error);
            tablaInformeAdvVel.innerHTML = '<div class="empty-state"><h3>Error al cargar datos</h3></div>';
        }
    });
}

// ================================================================
// 3. CARGAR INFORME DE DESCARGOS (CON BOTÓN DE CITACIÓN)
// ================================================================
const btnCargarInformeDesc = document.getElementById('btn-cargar-informe-desc-vel');
const tablaInformeDesc = document.getElementById('tabla-informe-desc-vel');

if (btnCargarInformeDesc && tablaInformeDesc) {
     btnCargarInformeDesc.addEventListener('click', async function() {
        try {
            const { data: excesos, error } = await supabaseClient
                .from('excesos_velocidad')
                .select(`
                    *,
                    conductores_exce_para!inner (nombre),  
                    vehiculos_exce_para!inner (numero_interno) 
                `)
                .order('created_at', { ascending: false });

            if (error) throw error;

            if (!excesos || excesos.length === 0) {
                tablaInformeDesc.innerHTML = '<div class="empty-state"><h3>No hay datos</h3></div>';
                return;
            }

            const advertenciasPorConductor = {};
            const evidenciasPorConductor = {};

            excesos.forEach(exc => {
                const conductor = exc.conductores_exce_para?.nombre || 'Desconocido';
                const exceso = exc.velocidad_alcanzada - exc.velocidad_max_permitida;
                
                if (exceso > 0 && !exc.justificado) {
                    if (!advertenciasPorConductor[conductor]) {
                        advertenciasPorConductor[conductor] = 0;
                        evidenciasPorConductor[conductor] = [];
                    }
                    advertenciasPorConductor[conductor]++;
                    evidenciasPorConductor[conductor].push(exc);
                }
            });

            // Filtramos conductores con 5 o más advertencias (UMBRAL DE DESCARGOS)
            const conductoresDescargo = Object.keys(advertenciasPorConductor).filter(
                cond => advertenciasPorConductor[cond] >= 5 
            );

            if (conductoresDescargo.length === 0) {
                tablaInformeDesc.innerHTML = '<div class="empty-state"><h3>No hay conductores que alcancen las 5 infracciones para descargo.</h3></div>';
                return;
            }

            let tablaHTML = `<table>
                <thead>
                    <tr>
                        <th>Conductor</th>
                        <th>Total Faltas</th>
                        <th>Acción Disciplinaria</th>
                    </tr>
                </thead>
                <tbody>`;

            conductoresDescargo.forEach(conductor => {
                tablaHTML += `<tr>
                    <td>${conductor}</td>
                    <td><b style="color:var(--danger)">${advertenciasPorConductor[conductor]}</b></td>
                    <td>
                        <button class="btn-generar-descargo" data-conductor="${conductor}" style="background:var(--danger); color:white; border:none; padding:8px 15px; border-radius:8px; cursor:pointer; font-weight:bold; display:flex; align-items:center; gap:8px;">
                            <i class="fas fa-gavel"></i> Generar Citación a Descargos
                        </button>
                    </td>
                </tr>`;
            });
            tablaHTML += `</tbody></table>`;
            tablaInformeDesc.innerHTML = tablaHTML;

        } catch (error) {
            console.error('Error:', error);
            tablaInformeDesc.innerHTML = '<div class="empty-state"><h3>Error al cargar datos</h3></div>';
        }
    });
}

    // - NAVEGACIÓN ENTRE SECCIONES -
    // Similar a los viajes
    document.querySelectorAll('.sidebar-menu button').forEach(button => {
        button.addEventListener('click', function() {
            document.querySelectorAll('.sidebar-menu button').forEach(b => b.classList.remove('active'));
            this.classList.add('active');

            const sectionId = this.id.replace('nav-', 'section-');
            document.querySelectorAll('main section').forEach(section => {
                section.classList.remove('section-active');
                section.classList.add('section-hidden');
            });
            const targetSection = document.getElementById(sectionId);
            if (targetSection) {
                targetSection.classList.remove('section-hidden');
                targetSection.classList.add('section-active');
            }
        });
    });

});
// --- LÓGICA PARA GENERAR NOTIFICACIÓN DE EXCESO ---
// --- LÓGICA PARA CARTA DE EXCESO (ACUMULATIVA) ---
document.addEventListener('click', function(e) {
    if (e.target.closest('.btn-generar-carta-vel')) {
        const btn = e.target.closest('.btn-generar-carta-vel');
        const nombreConductor = btn.getAttribute('data-conductor');
        
        const listaEvidencias = evidenciasExcesosGlobales[nombreConductor];
        if (!listaEvidencias || listaEvidencias.length === 0) return;
        
        const totalFaltas = listaEvidencias.length;
        const fechaHoy = new Date().toLocaleDateString();
        
        // Creamos el listado de todas las infracciones encontradas
        let listadoInfracciones = "";
        listaEvidencias.forEach((exc, index) => {
            const numInterno = exc.vehiculos_exce_para?.numero_interno || "---";
            listadoInfracciones += `   ${index + 1}. El día ${exc.fecha_registro} en el vehículo #${numInterno}, marcó ${exc.velocidad_alcanzada} km/h en ${exc.lugar} (Límite: ${exc.velocidad_max_permitida} km/h).\n`;
        });

        const mensaje = `Fecha: ${fechaHoy}\nConductor: ${nombreConductor}\n\nREQUERIMIENTO POR REINCIDENCIA EN EXCESO DE VELOCIDAD\n\nPor medio de la presente se le notifica que nuestro sistema de monitoreo GPS ha registrado un total de (${totalFaltas}) excesos de velocidad a su nombre, detallados a continuación:\n\n${listadoInfracciones}\n\nLe recordamos que superar los límites de velocidad permitidos pone en riesgo su vida y la de terceros. Esta es una notificación formal de advertencia.\n\nEsperamos que esta situación sea corregida de inmediato, ya que de presentarse una nueva infracción, el caso será escalado automáticamente al área de Gestión Humana para iniciar el proceso disciplinario correspondiente.\n\nMuchas gracias y feliz tarde.`;

        abrirModalTexto(nombreConductor, mensaje); 
    }
});
// --- FUNCIÓN MAESTRA PARA ABRIR EL MODAL DE TEXTO (COMPARTIDA) ---
function abrirModalTexto(conductor, texto) {
    const modal = document.createElement('div');
    modal.className = 'modal-detalles';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 600px;">
            <div class="modal-header">
                <h3>Notificación Formal - ${conductor}</h3>
                <button class="btn-cerrar-modal">&times;</button>
            </div>
            <div class="modal-body">
                <textarea id="texto-notificacion" style="width: 100%; height: 320px; background: #0f172a; color: #f8fafc; border: 1px solid rgba(255,255,255,0.1); padding: 20px; border-radius: 12px; font-family: 'Inter', sans-serif; font-size: 0.95rem; line-height: 1.5; resize: none;">${texto}</textarea>
                <button id="btn-copiar-notif" class="btn-primary" style="margin-top: 15px;">
                    <i class="fas fa-copy"></i> Copiar para WhatsApp / Correo
                </button>
            </div>
        </div>`;
    document.body.appendChild(modal);
    
    // Configurar botón cerrar
    modal.querySelector('.btn-cerrar-modal').onclick = () => document.body.removeChild(modal);
    
    // Configurar botón copiar
    modal.querySelector('#btn-copiar-notif').onclick = function() {
        const textarea = document.getElementById('texto-notificacion');
        textarea.select();
        document.execCommand('copy');
        
        // Efecto visual de confirmación
        const originalText = this.innerHTML;
        this.innerHTML = '<i class="fas fa-check"></i> ¡Copiado con éxito!';
        this.style.background = '#10b981';
        
        setTimeout(() => {
            this.innerHTML = originalText;
            this.style.background = '';
        }, 2000);
    };
}
// --- LÓGICA PARA CITACIÓN A DESCARGOS ---
document.addEventListener('click', function(e) {
    if (e.target.closest('.btn-generar-descargo')) {
        const btn = e.target.closest('.btn-generar-descargo');
        const nombreConductor = btn.getAttribute('data-conductor');
        const fechaHoy = new Date().toLocaleDateString();

        const mensaje = `Fecha: ${fechaHoy}\nConductor: ${nombreConductor}\n\nASUNTO: CITACIÓN A DILIGENCIA DE DESCARGOS\n\nDebido a la reincidencia constante en infracciones de tránsito (Excesos de Velocidad / Paradas no autorizadas) captadas por nuestro sistema de monitoreo, y habiendo agotado las instancias de advertencia previa, se le cita a la oficina de Gestión Humana el día [FECHA] a las [HORA].\n\nEl objetivo de esta diligencia es escuchar su versión sobre los hechos y tomar las medidas administrativas/disciplinarias pertinentes según el reglamento interno de trabajo.\n\nFavor confirmar recibido.\n\nAtentamente,\nDirección de Operaciones / Gestión Humana`;

        abrirModalTexto(nombreConductor, mensaje);
    }
});