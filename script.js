// --- PEGA TUS CREDENCIALES DE FIREBASE AQUÍ ---
        const firebaseConfig = {
            apiKey: "AIzaSyASnPyDR2tJswE7VyyqrIPIzmF-hn0zy1w",
            databaseURL: "https://brazil2027-3560c-default-rtdb.firebaseio.com"
        };

        // Inicializamos Firebase
        firebase.initializeApp(firebaseConfig);
        const database = firebase.database();

        // Configuración Base de Integrantes
        const INTEGRANTES = ["Daniel", "Santiago", "Jaime", "Adry"];
        let META_INDIVIDUAL = 6000000; // Respaldo inicial local

        // Elementos del DOM
        const toastEl = document.getElementById('toast-alert');
        const formularioEl = document.getElementById('ahorro-form');
        const listaAhorrosEl = document.getElementById('lista-ahorros');
        const inputMetaConfig = document.getElementById('input-meta-config');
        
        let editandoID = null;

        function switchTab(tabName) {
            document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
            document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));

            if(tabName === 'progreso') {
                document.querySelector('[onclick="switchTab(\'progreso\')"]').classList.add('active');
                document.getElementById('section-progreso').classList.add('active');
            } else {
                document.querySelector('[onclick="switchTab(\'aportar\')"]').classList.add('active');
                document.getElementById('section-aportar').classList.add('active');
            }
        }

        function showNotification(message, type = 'success') {
            toastEl.textContent = message;
            toastEl.style.backgroundColor = type === 'success' ? 'var(--primary)' : 'var(--danger)';
            toastEl.style.display = 'block';
            setTimeout(() => { toastEl.style.display = 'none'; }, 3000);
        }

        // GUARDAR META EN FIREBASE REALTIME
        function guardarNuevaMeta() {
            const nuevaMeta = parseFloat(inputMetaConfig.value);
            if (!nuevaMeta || nuevaMeta <= 0) {
                showNotification("Ingresa una cantidad de meta válida", "error");
                return;
            }

            database.ref('configuracion/valor_meta').set(nuevaMeta, (error) => {
                if (error) {
                    showNotification("Error al guardar la meta", "error");
                } else {
                    showNotification("¡Meta global sincronizada en Firebase!");
                }
            });
        }

        // ESCUCHADOR EN TIEMPO REAL (Firebase actualiza la pantalla al instante si algo cambia)
        function iniciarSincronizacionRealtime() {
            // Escuchar cambios en la meta configurada
            database.ref('configuracion/valor_meta').on('value', (snapshot) => {
                const valor = snapshot.val();
                if(valor) {
                    META_INDIVIDUAL = valor;
                    inputMetaConfig.value = META_INDIVIDUAL;
                }
                procesarYRenderizarContenido();
            });

            // Escuchar cambios en el nodo de ahorros
            database.ref('ahorros').on('value', (snapshot) => {
                procesarYRenderizarContenido(snapshot.val());
            });
        }

        function procesarYRenderizarContenido(ahorrosRaw) {
            let META_GLOBAL = META_INDIVIDUAL * INTEGRANTES.length;
            let acumuladoPorPersona = { Daniel: 0, Santiago: 0, Jaime: 0, Adry: 0 };
            let totalGlobal = 0;
            let listaAhorrosOrdenada = [];

            if (ahorrosRaw) {
                Object.keys(ahorrosRaw).forEach(id => {
                    const item = ahorrosRaw[id];
                    if (acumuladoPorPersona.hasOwnProperty(item.nombre)) {
                        acumuladoPorPersona[item.nombre] += item.monto;
                        totalGlobal += item.monto;
                    }
                    listaAhorrosOrdenada.push({ id: id, ...item });
                });
                // Ordenar por fecha descendente (más reciente primero)
                listaAhorrosOrdenada.sort((a, b) => b.created_at - a.created_at);
            }

            // Renderizar Interfaz Global
            document.getElementById('global-actual').textContent = `$${totalGlobal.toLocaleString('es-ES', { minimumFractionDigits: 0 })}`;
            let porcGlobal = (totalGlobal / META_GLOBAL) * 100;
            if (porcGlobal > 100) porcGlobal = 100;
            document.getElementById('global-bar').style.width = `${porcGlobal}%`;
            document.getElementById('global-txt-porcentaje').textContent = `${porcGlobal.toFixed(1)}% de $${META_GLOBAL.toLocaleString('es-ES', { maximumFractionDigits: 0 })}`;

            // Renderizar Interfaz Individual
            INTEGRANTES.forEach(nombre => {
                const totalUser = acumuladoPorPersona[nombre];
                document.getElementById(`monto-${nombre}`).textContent = `$${totalUser.toLocaleString('es-ES', { minimumFractionDigits: 0 })} / $${META_INDIVIDUAL.toLocaleString('es-ES', { maximumFractionDigits: 0 })}`;
                
                let porcUser = (totalUser / META_INDIVIDUAL) * 100;
                if (porcUser > 100) porcUser = 100;
                document.getElementById(`bar-${nombre}`).style.width = `${porcUser}%`;
            });

            // Pintar Historial Completo
            listaAhorrosEl.innerHTML = '';
            if(listaAhorrosOrdenada.length === 0) {
                listaAhorrosEl.innerHTML = '<div style="color: var(--muted); text-align:center; padding-top:10px;">No hay aportes aún</div>';
                return;
            }

            listaAhorrosOrdenada.forEach(item => {
                const fecha = new Date(item.created_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute:'2-digit' });
                const div = document.createElement('div');
                div.className = 'historial-item';
                div.innerHTML = `
                    <div>
                        <span class="user">${item.nombre}</span>
                        <span class="date">${fecha}</span>
                    </div>
                    <div class="right-side">
                        <span class="val">+$${item.monto.toLocaleString('es-ES')}</span>
                        <button class="btn-action" onclick="activarEdicion('${item.id}', '${item.nombre}', ${item.monto})" title="Editar aporte">✏️</button>
                        <button class="btn-action" onclick="eliminarAhorro('${item.id}')" title="Eliminar aporte">🗑️</button>
                    </div>
                `;
                listaAhorrosEl.appendChild(div);
            });
        }

        // Procesar Envíos (Inserción y Actualización)
        formularioEl.addEventListener('submit', (e) => {
            e.preventDefault();
            const nombreSelect = document.getElementById('nombre');
            const montoInput = document.getElementById('monto');

            const nombre = nombreSelect.value;
            const monto = parseFloat(montoInput.value);

            if (editandoID) {
                // MODO EDICIÓN EN FIREBASE
                database.ref('ahorros/' + editandoID).update({
                    nombre: nombre,
                    monto: monto
                }, (error) => {
                    if (error) {
                        showNotification("Error al modificar el aporte", "error");
                    } else {
                        showNotification("¡Aporte modificado con éxito!");
                        cancelarEdicion();
                        switchTab('progreso');
                    }
                });
            } else {
                // MODO NUEVO EN FIREBASE
                const nuevoAhorroRef = database.ref('ahorros').push();
                nuevoAhorroRef.set({
                    nombre: nombre,
                    monto: monto,
                    created_at: firebase.database.ServerValue.TIMESTAMP
                }, (error) => {
                    if (error) {
                        showNotification("Error al guardar el aporte", "error");
                    } else {
                        montoInput.value = '';
                        nombreSelect.selectedIndex = 0;
                        showNotification("¡Ahorro registrado correctamente!");
                        switchTab('progreso');
                    }
                });
            }
        });

        function activarEdicion(id, nombre, monto) {
            editandoID = id;
            document.getElementById('nombre').value = nombre;
            document.getElementById('monto').value = monto;
            
            formularioEl.classList.add('edit-mode');
            document.getElementById('form-title').textContent = "✏️ Editando Aporte Seleccionado";
            document.getElementById('btn-submit-text').textContent = "Guardar Cambios";
            document.getElementById('btn-cancel-edit').style.display = "block";
            
            formularioEl.scrollIntoView({ behavior: 'smooth' });
        }

        function cancelarEdicion() {
            editandoID = null;
            document.getElementById('nombre').selectedIndex = 0;
            document.getElementById('monto').value = '';
            
            formularioEl.classList.remove('edit-mode');
            document.getElementById('form-title').textContent = "Registrar Nuevo Ahorro";
            document.getElementById('btn-submit-text').textContent = "Registrar Ahorro";
            document.getElementById('btn-cancel-edit').style.display = "none";
        }

        function eliminarAhorro(id) {
            const password = prompt("Por seguridad, ingresa el código de confirmación para eliminar este registro:");
            if (password === null) return;
            
            if (password !== "brazil2027") {
                showNotification("Código incorrecto. Acción denegada.", "error");
                return;
            }

            database.ref('ahorros/' + id).remove((error) => {
                if (error) {
                    showNotification("Error al intentar eliminar", "error");
                } else {
                    showNotification("Aporte eliminado correctamente");
                    if (editandoID === id) cancelarEdicion();
                }
            });
        }

        // Ejecutar los escuchadores en tiempo real al cargar la página
        iniciarSincronizacionRealtime();