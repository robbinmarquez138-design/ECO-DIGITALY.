let chartInstancia;

window.addEventListener('load', () => {
    setTimeout(() => {
        const preloader = document.getElementById('preloader');
        if(preloader) preloader.style.display = 'none';
    }, 2000);
});

document.addEventListener('DOMContentLoaded', () => {
    cargarRutas();
    cargarNoticias();
    mostrarReportesGuardados();
    configurarInputsDinamicos();
    actualizarCampoDinamico("Quema");
    iniciarGrafico();
    renderVoluntarios();
});

function showSection(id) {
    const logoFondo = document.getElementById('logo-fondo-marca');
    logoFondo.style.display = id === 'inicio' ? 'none' : 'block';
    document.querySelectorAll('.content-section').forEach(s => s.classList.add('d-none'));
    const section = document.getElementById(id);
    if(section) section.classList.remove('d-none');
    window.scrollTo(0,0);
}

document.getElementById('ubicacion').addEventListener('input', function(e) {
    const text = e.target.value;
    const mapa = document.getElementById('mapaGoogle');
    if(text.length > 4) {
        mapa.src = `https://maps.google.com/maps?q=${encodeURIComponent(text + " Ciudad Ojeda")}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
    }
});

function cargarRutas() {
    const rutas = [
        {p: "P. Libertad", d: "Lunes y Jueves (Centro)."}, 
        {p: "P. Paraute", d: "Martes y Viernes."},
        {p: "P. Alonso", d: "Sábados (Sector L)."}, 
        {p: "P. Tamare", d: "Miércoles y Sábados."},
        {p: "P. El Danto", d: "Lunes y Jueves."}, 
        {p: "P. Venezuela", d: "Martes y Viernes."}
    ];
    document.getElementById('rutasGrid').innerHTML = rutas.map(r => `
        <div class="col-6 col-md-3">
            <div class="p-3 bg-white shadow-sm h-100 text-start border-start border-5 border-success rounded-3" style="border-left-color: #008767 !important;">
                <strong class="text-dark">${r.p}</strong><br>
                <small class="text-muted">${r.d}</small>
            </div>
        </div>`).join('');
}

document.getElementById('formDenuncia').addEventListener('submit', function(e) {
    e.preventDefault();
    const reader = new FileReader();
    reader.onload = function(event) {
        const reporte = {
            id: Date.now(),
            nombre: document.getElementById('nombre').value,
            lugar: document.getElementById('ubicacion').value,
            tipo: document.querySelector('input[name="tipo"]:checked').value,
            foto: event.target.result,
            fecha: new Date().toLocaleDateString()
        };
        let reportes = JSON.parse(localStorage.getItem('ecovigia_db')) || [];
        reportes.unshift(reporte);
        localStorage.setItem('ecovigia_db', JSON.stringify(reportes));
        mostrarReportesGuardados();
        iniciarGrafico();
        bootstrap.Modal.getInstance(document.getElementById('modalDenuncia')).hide();
        this.reset();
        showSection('reportes');
    }.bind(this);
    reader.readAsDataURL(document.getElementById('fotoArchivo').files[0]);
});

function mostrarReportesGuardados() {
    const reportes = JSON.parse(localStorage.getItem('ecovigia_db')) || [];
    const grid = document.getElementById('muroGrid');
    grid.innerHTML = reportes.length ? reportes.map(rep => `
        <div class="col-md-4">
            <div class="card p-2 border-0 shadow-sm rounded-4 h-100 bg-white-transparent">
                <img src="${rep.foto}" class="rounded-4 mb-2" style="height:150px; object-fit:cover;">
                <div class="p-2">
                    <span class="badge bg-success-custom mb-2">${rep.tipo}</span>
                    <h6 class="fw-bold mb-0">${rep.nombre}</h6>
                    <p class="x-small text-muted mb-3"><i class="bi bi-geo-alt"></i> ${rep.lugar}</p>
                    <button onclick="eliminarReporte(${rep.id})" class="btn btn-warning-custom btn-sm w-100 rounded-pill fw-bold">RESOLVER / ELIMINAR</button>
                </div>
            </div>
        </div>`).join('') : '<p class="text-center w-100 py-5">Sin reportes activos.</p>';
}

function eliminarReporte(id) {
    let reportes = JSON.parse(localStorage.getItem('ecovigia_db')) || [];
    reportes = reportes.filter(r => r.id !== id);
    localStorage.setItem('ecovigia_db', JSON.stringify(reportes));
    mostrarReportesGuardados();
    iniciarGrafico();
}

// VOLUNTARIOS
const formVol = document.getElementById('formVoluntario');
if(formVol) {
    formVol.addEventListener('submit', function(e) {
        e.preventDefault();
        const v = {
            nombre: document.getElementById('vNombre').value,
            edad: document.getElementById('vEdad').value,
            telefono: document.getElementById('vTelefono').value,
            parroquia: document.getElementById('vParroquia').value
        };
        let list = JSON.parse(localStorage.getItem('ecovigia_voluntarios')) || [];
        list.unshift(v);
        localStorage.setItem('ecovigia_voluntarios', JSON.stringify(list));
        this.reset();
        renderVoluntarios();
    });
}

function renderVoluntarios() {
    const list = JSON.parse(localStorage.getItem('ecovigia_voluntarios')) || [];
    const tbody = document.getElementById('tablaVoluntarios');
    if (tbody) {
        tbody.innerHTML = list.map((v, index) => `
            <tr>
                <td>${v.nombre}</td>
                <td>${v.edad}</td>
                <td>${v.telefono}</td>
                <td>${v.parroquia}</td>
                <td>
                    <button onclick="eliminarVoluntario(${index})" class="btn btn-danger btn-sm rounded-pill">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>`).join('');
    }
}

function eliminarVoluntario(index) {
    if(confirm("¿Eliminar a este voluntario de la lista?")) {
        let list = JSON.parse(localStorage.getItem('ecovigia_voluntarios')) || [];
        list.splice(index, 1);
        localStorage.setItem('ecovigia_voluntarios', JSON.stringify(list));
        renderVoluntarios();
    }
}

function descargarPDFVoluntarios() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const list = JSON.parse(localStorage.getItem('ecovigia_voluntarios')) || [];
    doc.text("REGISTRO DE VOLUNTARIOS ECO-VIGÍA 2026", 14, 20);
    doc.autoTable({
        head: [['Nombre', 'Edad', 'Tlf', 'Parroquia']],
        body: list.map(v => [v.nombre, v.edad, v.telefono, v.parroquia]),
        startY: 30
    });
    doc.save("voluntarios_ojeda.pdf");
}

function iniciarGrafico() {
    const reportes = JSON.parse(localStorage.getItem('ecovigia_db')) || [];
    const count = { "Quema": 0, "Basura": 0, "Agua": 0 };
    reportes.forEach(r => { if(count[r.tipo] !== undefined) count[r.tipo]++; });
    const canvas = document.getElementById('graficoDenuncias');
    if(!canvas) return;
    if (chartInstancia) chartInstancia.destroy();
    chartInstancia = new Chart(canvas.getContext('2d'), {
        type: 'bar',
        data: {
            labels: ['Quema', 'Basura', 'Agua'],
            datasets: [{ label: 'Casos Reportados', data: [count["Quema"], count["Basura"], count["Agua"]], backgroundColor: ['#d9534f', '#008767', '#0275d8'] }]
        }
    });
}

function configurarInputsDinamicos() {
    document.querySelectorAll('input[name="tipo"]').forEach(r => {
        r.addEventListener('change', (e) => actualizarCampoDinamico(e.target.value));
    });
}

function actualizarCampoDinamico(tipo) {
    const contenedor = document.getElementById('campoDinamico');
    let label = tipo === "Quema" ? "¿Qué se está quemando?" : (tipo === "Basura" ? "¿Días sin recolección?" : "¿Tipo de falla de agua?");
    contenedor.innerHTML = `<label class="fw-bold small text-success-custom">${label}</label><input type="text" class="form-control rounded-pill mb-2" required>`;
}

function cargarNoticias() {
    const news = [
        { title: "Plan de Aseo Lagunillas", url: "https://primeraedicioncol.com/gobierno-regional-y-nacional-activaran-plan-de-emergencia-ante-problemas-del-servicio-de-aseo-urbano-en-lagunillas/", img: "img.1.jpg" },
        { title: "Limpieza Callejón Mérida", url: "https://diarioelregionaldelzulia.com/neutralizan-botadero-clandestino-de-basura-en-el-callejon-merida-de-ciudad-ojeda/", img: "img.2.jpg" }
    ];
    document.getElementById('newsGrid').innerHTML = news.map(n => `
        <div class="col-md-6">
            <div class="card h-100 shadow-sm rounded-4 overflow-hidden border-0">
                <img src="${n.img}" style="height:200px; object-fit:cover;">
                <div class="p-3 text-center">
                    <h6 class="fw-bold">${n.title}</h6>
                    <a href="${n.url}" target="_blank" class="btn btn-outline-success btn-sm rounded-pill w-100">Ver noticia</a>
                </div>
            </div>
        </div>`).join('');
}