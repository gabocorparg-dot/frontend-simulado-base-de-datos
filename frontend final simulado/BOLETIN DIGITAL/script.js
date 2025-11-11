// =====================
// script.js (profesor/admin + shared)
// =====================

// --------- Seed inicial (usuarios + boletines) ---------
if (!localStorage.getItem("users")) {
  const seedUsers = [
    { email: "admin@colegio.edu", password: "admin123", rol: "admin", nombre: "Administrador" },
    { email: "profe@colegio.edu", password: "prof123", rol: "profesor", nombre: "Profesor Juan" },
    { email: "alumno1@colegio.edu", password: "alum123", rol: "alumno", nombre: "María Pérez", curso: "6° 2°" },
    { email: "alumno2@colegio.edu", password: "alum234", rol: "alumno", nombre: "Juan López", curso: "5° 1°" },
    { email: "alumno3@colegio.edu", password: "alum345", rol: "alumno", nombre: "Ana Torres", curso: "6° 1°" }
  ];
  localStorage.setItem("users", JSON.stringify(seedUsers));
}

if (!localStorage.getItem("boletines")) {
  const materias = [
    "Matemáticas", "Inglés Técnico", "Marco Jurídico y Derechos del Trabajador",
    "Asistencia 2", "Hardware 4", "Prácticas Profesionalizantes 2", "Programación 4", "Redes 3"
  ];
  const users = JSON.parse(localStorage.getItem("users") || "[]");
  const boletines = {};
  users.forEach(u => {
    if (u.rol === "alumno") {
      boletines[u.email] = materias.map(m => ({
        materia: m, inf1: "", inf2: "", cuat1: "", inf1_2c: "", inf2_2c: "", cuat2: "", recDic: "", recFeb: "", notaFinal: ""
      }));
    }
  });
  localStorage.setItem("boletines", JSON.stringify(boletines));
}

// --------- Utilidades ---------
function getUsers(){ return JSON.parse(localStorage.getItem("users") || "[]"); }
function setUsers(u){ localStorage.setItem("users", JSON.stringify(u)); }
function getBoletines(){ return JSON.parse(localStorage.getItem("boletines") || "{}"); }
function setBoletines(b){ localStorage.setItem("boletines", JSON.stringify(b)); }
function getSession(){ return JSON.parse(localStorage.getItem("user") || "null"); }
function setSession(u){ localStorage.setItem("user", JSON.stringify(u)); }
function clearSession(){ localStorage.removeItem("user"); }

// --------- Dark Mode init (ELIMINADO) ---------

// --------- LOGIN (index.html) - mantenemos tu flujo original ---------
const loginBtn = document.getElementById("login-btn");
if (loginBtn) {
  loginBtn.addEventListener("click", () => {
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();
    const user = getUsers().find(u => u.email === email && u.password === password);
    if (!user) {
      const err = document.getElementById("login-error");
      if (err) { err.textContent = "Correo o contraseña incorrectos."; setTimeout(()=> err.textContent="",3500); }
      return;
    }
    setSession(user);
    if (user.rol === "admin") window.location.href = "panel-admin.html";
    else if (user.rol === "profesor") window.location.href = "panel-profesor.html";
    else window.location.href = "boletin.html";
  });
}

// --------- Global logout buttons (if present) ---------
document.querySelectorAll(".logout-btn").forEach(b => {
  b.addEventListener("click", () => {
    clearSession();
    window.location.href = "index.html";
  });
});


// --------- PANEL PROFESOR: menú lateral behavior, búsqueda y carga de boletín ---------
if (document.querySelector(".prof-main") && !document.querySelector(".admin-dashboard")) {

  // session guard
  const session = getSession();
  if (!session || session.rol !== "profesor") {
    window.location.href = "index.html";
  }

  // --- Rellenar nombre en Navbar y "Mis Datos" del Profesor ---
  const userNameProfEl = document.getElementById("user-name-prof");
  if (userNameProfEl) userNameProfEl.textContent = session.nombre || "Profesor";

  const profNombreInput = document.getElementById("prof-nombre-usuario");
  const profCorreoInput = document.getElementById("prof-correo-usuario");
  const profClaveInput = document.getElementById("prof-clave-usuario");

  if (profNombreInput) {
    profNombreInput.value = session.nombre || "";
    profCorreoInput.value = session.email || "";
    profClaveInput.value = session.password || "";
  }
  
  // UI elements
  const menuButtons = Array.from(document.querySelectorAll(".prof-menu-btn"));
  const sections = Array.from(document.querySelectorAll(".prof-section"));
  const listaAlumnos = document.getElementById("lista-alumnos");
  const buscarInput = document.getElementById("buscar-alumno");
  const profAlumnoName = document.getElementById("prof-alumno-nombre");
  const profBoletinBody = document.getElementById("prof-boletin-body");
  let selectedAlumnoEmail = null;

  // menu click -> switch sections
  menuButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      menuButtons.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      const section = btn.getAttribute("data-section");
      sections.forEach(s => s.classList.remove("active"));
      const target = document.getElementById(section);
      if (target) target.classList.add("active");
    });
  });

  // render list of alumnos (with course)
  function renderAlumnoList(filter="") {
    const alumnos = getUsers().filter(u => u.rol === "alumno");
    listaAlumnos.innerHTML = "";
    const q = filter.trim().toLowerCase();
    alumnos.filter(a => {
      const hay = `${a.nombre} ${a.email} ${a.curso || ""}`.toLowerCase();
      return hay.includes(q);
    }).forEach(a => {
      const div = document.createElement("div");
      div.className = "lista-item";
      div.innerHTML = `<div>
          <div style="font-weight:700">${a.nombre}</div>
          <div class="muted" style="font-size:0.9rem">${a.email} — ${a.curso || '-'}</div>
        </div>
        <div><button class="save-btn small" data-email="${a.email}">Abrir</button></div>`;
      listaAlumnos.appendChild(div);
      div.querySelector("button")?.addEventListener("click", () => selectAlumno(a.email));
      div.addEventListener("dblclick", () => selectAlumno(a.email));
    });
  }

  // select alumno -> cargar boletín en profBoletinBody
  function selectAlumno(email) {
    selectedAlumnoEmail = email;
    const user = getUsers().find(u => u.email === email);
    profAlumnoName.textContent = user ? `${user.nombre} — ${user.curso || ''}`.trim() : "Alumno seleccionado";
    renderProfBoletin(email);
    // switch to boletin section
    menuButtons.forEach(b=>b.classList.remove("active"));
    document.querySelector('.prof-menu-btn[data-section="boletin"]')?.classList.add("active");
    sections.forEach(s=>s.classList.remove("active"));
    document.getElementById("boletin")?.classList.add("active");
  }

  function renderProfBoletin(email) {
    profBoletinBody.innerHTML = "";
    const boletines = getBoletines();
    const filas = boletines[email] || [];
    filas.forEach((r, i) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="mat">${r.materia}</td>
        <td contenteditable="true" data-field="inf1" data-idx="${i}">${r.inf1}</td>
        <td contenteditable="true" data-field="inf2" data-idx="${i}">${r.inf2}</td>
        <td contenteditable="true" data-field="cuat1" data-idx="${i}">${r.cuat1}</td>
        <td contenteditable="true" data-field="inf1_2c" data-idx="${i}">${r.inf1_2c}</td>
        <td contenteditable="true" data-field="inf2_2c" data-idx="${i}">${r.inf2_2c}</td>
        <td contenteditable="true" data-field="cuat2" data-idx="${i}">${r.cuat2}</td>
        <td contenteditable="true" data-field="recDic" data-idx="${i}">${r.recDic}</td>
        <td contenteditable="true" data-field="recFeb" data-idx="${i}">${r.recFeb}</td>
        <td contenteditable="true" data-field="notaFinal" data-idx="${i}">${r.notaFinal}</td>
      `;
      profBoletinBody.appendChild(tr);
    });
  }

  buscarInput.addEventListener("input", (e) => renderAlumnoList(e.target.value));

  // save boletin
  document.getElementById("guardar-boletin-prof").addEventListener("click", () => {
    if (!selectedAlumnoEmail) return alert("Seleccioná un alumno primero.");
    const rows = Array.from(profBoletinBody.querySelectorAll("tr"));
    const newData = rows.map(tr => {
      const cells = tr.querySelectorAll("td");
      return {
        materia: cells[0].textContent.trim(),
        inf1: cells[1].textContent.trim(),
        inf2: cells[2].textContent.trim(),
        cuat1: cells[3].textContent.trim(),
        inf1_2c: cells[4].textContent.trim(),
        inf2_2c: cells[5].textContent.trim(),
        cuat2: cells[6].textContent.trim(),
        recDic: cells[7].textContent.trim(),
        recFeb: cells[8].textContent.trim(),
        notaFinal: cells[9].textContent.trim()
      };
    });
    const boletines = getBoletines();
    boletines[selectedAlumnoEmail] = newData;
    setBoletines(boletines);
    alert("✅ Notas guardadas correctamente.");
  });

  // inicial
  renderAlumnoList();
}

// --------- PANEL ADMIN (con nueva estructura) ---------
if (document.querySelector(".admin-dashboard")) {
  const session = getSession();
  if (!session || session.rol !== "admin") { window.location.href = "index.html"; }

  // --- Rellenar nombre en Navbar y "Mis Datos" del Admin ---
  const userNameAdminEl = document.getElementById("user-name-admin");
  if (userNameAdminEl) userNameAdminEl.textContent = session.nombre || "Administrador";

  const adminNombreInput = document.getElementById("admin-nombre-usuario");
  const adminCorreoInput = document.getElementById("admin-correo-usuario");
  const adminClaveInput = document.getElementById("admin-clave-usuario");

  if (adminNombreInput) {
    adminNombreInput.value = session.nombre || "";
    adminCorreoInput.value = session.email || "";
    adminClaveInput.value = session.password || "";
  }
  
  // --- Lógica de Pestañas (NUEVA) ---
  const menuButtons = Array.from(document.querySelectorAll(".prof-menu-btn"));
  const sections = Array.from(document.querySelectorAll(".prof-section"));

  menuButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      menuButtons.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      const section = btn.getAttribute("data-section");
      sections.forEach(s => s.classList.remove("active"));
      const target = document.getElementById(section);
      if (target) target.classList.add("active");
    });
  });
  
  // --- Lógica de Gestión de Usuarios (Existente, adaptada) ---
  const userListDiv = document.getElementById("admin-user-list");
  const form = {
    nombre: document.getElementById("admin-nombre"),
    email: document.getElementById("admin-email"),
    password: document.getElementById("admin-password"),
    rol: document.getElementById("admin-rol")
  };
  let editingEmail = null;

  function renderUserList() {
    const users = getUsers();
    userListDiv.innerHTML = "";
    users.forEach(u => {
      const el = document.createElement("div");
      el.className = "lista-item";
      el.innerHTML = `<div><strong>${u.nombre}</strong><div class="muted">${u.email} — ${u.curso||''}</div></div>
        <div style="display:flex;gap:8px;">
          <button class="save-btn small btn-edit" data-email="${u.email}">Editar</button>
          <button class="save-btn small btn-boletin" data-email="${u.email}">Boletín</button>
        </div>`;
      userListDiv.appendChild(el);
    });

    userListDiv.querySelectorAll(".btn-edit").forEach(b => {
      b.addEventListener("click", (e) => {
        const email = e.target.getAttribute("data-email");
        const u = getUsers().find(x=>x.email===email);
        if (u) {
          editingEmail = email;
          form.nombre.value = u.nombre;
          form.email.value = u.email;
          form.password.value = u.password;
          form.rol.value = u.rol;
        }
      });
    });

    userListDiv.querySelectorAll(".btn-boletin").forEach(b => {
      b.addEventListener("click", (e) => {
        const email = e.target.getAttribute("data-email");
        loadAdminBoletin(email);
        
        // --- (NUEVO) Cambiar a la pestaña de boletines ---
        menuButtons.forEach(b => b.classList.remove("active"));
        document.querySelector('.prof-menu-btn[data-section="admin-boletines"]')?.classList.add("active");
        sections.forEach(s => s.classList.remove("active"));
        document.getElementById("admin-boletines")?.classList.add("active");
      });
    });
  }

  document.getElementById("btn-nuevo-usuario").addEventListener("click", () => {
    editingEmail = null; 
    form.nombre.value = form.email.value = form.password.value = ""; 
    form.rol.value="alumno";
  });

  document.getElementById("admin-guardar").addEventListener("click", () => {
    const users = getUsers();
    const nombre = form.nombre.value.trim();
    const email = form.email.value.trim();
    const password = form.password.value.trim();
    const rol = form.rol.value;
    if (!nombre || !email || !password) return alert("Completá todos los campos.");
    if (editingEmail) {
      const idx = users.findIndex(u=>u.email===editingEmail);
      if (idx>=0) {
        users[idx].nombre = nombre;
        if (editingEmail !== email) {
          const boletines = getBoletines();
          boletines[email] = boletines[editingEmail] || [];
          delete boletines[editingEmail];
          setBoletines(boletines);
          users[idx].email = email;
        }
        users[idx].password = password;
        users[idx].rol = rol;
        setUsers(users);
        renderUserList(); 
        editingEmail=null;
        form.nombre.value = form.email.value = form.password.value = "";
        alert("✅ Usuario actualizado.");
      }
    } else {
      if (users.some(u=>u.email===email)) return alert("Ya existe un usuario con ese email.");
      users.push({ nombre, email, password, rol });
      if (rol === "alumno") {
        const boletines = getBoletines();
        const materias = [
          "Matemáticas","Inglés Técnico","Marco Jurídico y Derechos del Trabajador",
          "Asistencia 2","Hardware 4","Prácticas Profesionalizantes 2","Programación 4","Redes 3"
        ];
        boletines[email] = materias.map(m=>({ materia:m, inf1:"",inf2:"",cuat1:"",inf1_2c:"",inf2_2c:"",cuat2:"",recDic:"",recFeb:"",notaFinal:"" }));
        setBoletines(boletines);
      }
      setUsers(users);
      renderUserList();
      alert("✅ Usuario creado.");
      form.nombre.value = form.email.value = form.password.value = "";
    }
  });

  document.getElementById("admin-eliminar").addEventListener("click", () => {
    if (!editingEmail) return alert("Seleccioná un usuario para eliminar.");
    if (!confirm("¿Eliminar usuario seleccionado?")) return;
    let users = getUsers();
    users = users.filter(u=>u.email!==editingEmail);
    setUsers(users);
    const boletines = getBoletines();
    delete boletines[editingEmail];
    setBoletines(boletines);
    editingEmail=null; form.nombre.value=form.email.value=form.password.value="";
    renderUserList();
    alert("✅ Usuario eliminado.");
  });

  // --- Lógica de Boletines (Existente) ---
  function loadAdminBoletin(email) {
    const tbody = document.getElementById("admin-boletin-body");
    tbody.innerHTML = "";
    const filas = getBoletines()[email] || [];
    filas.forEach((r,i) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${r.materia}</td>
        <td contenteditable="true">${r.inf1}</td>
        <td contenteditable="true">${r.inf2}</td>
        <td contenteditable="true">${r.cuat1}</td>
        <td contenteditable="true">${r.inf1_2c}</td>
        <td contenteditable="true">${r.inf2_2c}</td>
        <td contenteditable="true">${r.cuat2}</td>
        <td contenteditable="true">${r.recDic}</td>
        <td contenteditable="true">${r.recFeb}</td>
        <td contenteditable="true">${r.notaFinal}</td>
      `;
      tbody.appendChild(tr);
    });
    document.getElementById("admin-guardar-boletin").setAttribute("data-email", email);
  }

  document.getElementById("admin-guardar-boletin").addEventListener("click", () => {
    const email = document.getElementById("admin-guardar-boletin").getAttribute("data-email");
    if (!email) return alert("Seleccioná el boletín de un usuario en la lista.");
    const rows = Array.from(document.querySelectorAll("#admin-boletin-body tr"));
    const newData = rows.map(tr => {
      const cells = tr.querySelectorAll("td");
      return {
        materia: cells[0].textContent.trim(),
        inf1: cells[1].textContent.trim(),
        inf2: cells[2].textContent.trim(),
        cuat1: cells[3].textContent.trim(),
        inf1_2c: cells[4].textContent.trim(),
        inf2_2c: cells[5].textContent.trim(),
        cuat2: cells[6].textContent.trim(),
        recDic: cells[7].textContent.trim(),
        recFeb: cells[8].textContent.trim(),
        notaFinal: cells[9].textContent.trim()
      };
    });
    const boletines = getBoletines();
    boletines[email] = newData;
    setBoletines(boletines);
    alert("✅ Boletín guardado.");
  });
  
  document.getElementById("exportar-pdf-admin").addEventListener("click", async () => {
    const email = document.getElementById("admin-guardar-boletin").getAttribute("data-email");
    if (!email) {
        return alert("Para exportar, primero debes cargar el boletín de un usuario (usa el botón 'Boletín' en la lista).");
    }
    const table = document.getElementById("admin-boletin-excel");
    if (!table) return alert("No se encontró la tabla del boletín.");
    const user = getUsers().find(u => u.email === email);
    const alumnoNombre = user ? user.nombre : "Boletín";
    await exportTableToPDF(table, alumnoNombre);
  });
  
  // --- Lógica de "Mis Datos" del Admin (NUEVA) ---
  document.getElementById("admin-guardar-datos").addEventListener("click", () => {
    const session = getSession();
    if (!session) return; 

    const newNombre = document.getElementById("admin-nombre-usuario").value.trim();
    const newEmail = document.getElementById("admin-correo-usuario").value.trim();
    const newPass = document.getElementById("admin-clave-usuario").value.trim();

    if (!newNombre || !newEmail || !newPass) {
      alert("Por favor, completa todos los campos.");
      return;
    }

    let users = getUsers();
    const userIndex = users.findIndex(u => u.email === session.email);
    if (userIndex === -1) return alert("Error: No se encontró tu usuario.");

    if (newEmail !== session.email && users.some(u => u.email === newEmail)) {
      alert("Error: Ese correo electrónico ya está en uso por otro usuario.");
      return;
    }

    users[userIndex].nombre = newNombre;
    users[userIndex].email = newEmail;
    users[userIndex].password = newPass;

    setUsers(users);
    setSession(users[userIndex]);

    document.getElementById("user-name-admin").textContent = newNombre;
    alert("✅ Datos actualizados correctamente.");
  });


  // --- Inicializar ---
  renderUserList();
}

// --------- EXPORT PDF helper (se mantiene igual) ---------
async function exportTableToPDF(tableElement, alumnoNombre) {
  if (!tableElement) return alert("No hay tabla para exportar.");
  try {
    const canvas = await html2canvas(tableElement, { scale: 2 });
    const img = canvas.toDataURL("image/png");
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation:'landscape', unit:'mm', format:'a4' });
    const pageW = pdf.internal.pageSize.getWidth();
    const margin = 10;
    // title
    const fecha = new Date().toLocaleDateString();
    pdf.setFontSize(14);
    pdf.text("Boletín Académico", margin, 12);
    pdf.setFontSize(10);
    pdf.text(`Alumno: ${alumnoNombre || "-"}    Fecha: ${fecha}`, margin, 20);
    // add image scaled
    const imgProps = { w: canvas.width, h: canvas.height };
    const pdfW = pageW - margin*2;
    const pdfH = (imgProps.h / imgProps.w) * pdfW;
    pdf.addImage(img, "PNG", margin, 24, pdfW, pdfH);
    const name = `boletin_${(alumnoNombre||'alumno').replace(/\s+/g,'_')}.pdf`;
    pdf.save(name);
  } catch (e) {
    console.error(e);
    alert("Error al exportar PDF: " + (e.message || e));
  }
}

// --------- BOLETIN (ALUMNO) (se mantiene igual) ---------
(function renderAlumnoBoletinPage(){
  const tbody = document.getElementById("boletin-body");
  if (!tbody) return;
  const session = getSession();
  if (!session) { window.location.href = "index.html"; return; }

  // --- Rellenar "Mis Datos" del Alumno ---
  const userNameEl = document.getElementById("user-name");
  if (userNameEl) userNameEl.textContent = session.nombre || "Alumno";
  const nombreInput = document.getElementById("nombre-usuario");
  const correoInput = document.getElementById("correo-usuario");
  const claveInput = document.getElementById("clave-usuario");
  if (nombreInput) {
    nombreInput.value = session.nombre || "";
    correoInput.value = session.email || "";
    claveInput.value = session.password || "";
  }

  // load or init
  let boletines = getBoletines();
  const materias = [
    "Matemáticas","Inglés Técnico","Marco Jurídico y Derechos del Trabajador",
    "Asistencia 2","Hardware 4","Prácticas Profesionalizantes 2","Programación 4","Redes 3"
  ];
  if (!boletines[session.email]) {
    boletines[session.email] = materias.map(m=>({ materia:m, inf1:"",inf2:"",cuat1:"",inf1_2c:"",inf2_2c:"",cuat2:"",recDic:"",recFeb:"",notaFinal:"" }));
    setBoletines(boletines);
  }
  const rows = boletines[session.email];
  tbody.innerHTML = "";
  rows.forEach((r,i) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${r.materia}</td>
      <td ${session.rol==='profesor'?'contenteditable="true"':''}>${r.inf1}</td>
      <td ${session.rol==='profesor'?'contenteditable="true"':''}>${r.inf2}</td>
      <td ${session.rol==='profesor'?'contenteditable="true"':''}>${r.cuat1}</td>
      <td ${session.rol==='profesor'?'contenteditable="true"':''}>${r.inf1_2c}</td>
      <td ${session.rol==='profesor'?'contenteditable="true"':''}>${r.inf2_2c}</td>
      <td ${session.rol==='profesor'?'contenteditable="true"':''}>${r.cuat2}</td>
      <td ${session.rol==='profesor'?'contenteditable="true"':''}>${r.recDic}</td>
      <td ${session.rol==='profesor'?'contenteditable="true"':''}>${r.recFeb}</td>
      <td ${session.rol==='profesor'?'contenteditable="true"':''}>${r.notaFinal}</td>
    `;
    tbody.appendChild(tr);
  });
})();


// --------- Guardar Mis Datos ALUMNO (se mantiene igual) ---------
(function initGuardarDatosAlumno() {
  const btnGuardar = document.getElementById("guardar-datos");
  if (!btnGuardar) return; 

  btnGuardar.addEventListener("click", () => {
    const session = getSession();
    if (!session) return; 

    const newNombre = document.getElementById("nombre-usuario").value.trim();
    const newEmail = document.getElementById("correo-usuario").value.trim();
    const newPass = document.getElementById("clave-usuario").value.trim();

    if (!newNombre || !newEmail || !newPass) {
      alert("Por favor, completa todos los campos.");
      return;
    }

    let users = getUsers();
    const userIndex = users.findIndex(u => u.email === session.email);
    if (userIndex === -1) return alert("Error: No se encontró tu usuario.");

    if (newEmail !== session.email && users.some(u => u.email === newEmail)) {
      alert("Error: Ese correo electrónico ya está en uso por otro usuario.");
      return;
    }
    
    if (newEmail !== session.email) {
      const boletines = getBoletines();
      boletines[newEmail] = boletines[session.email];
      delete boletines[session.email];
      setBoletines(boletines);
    }

    users[userIndex].nombre = newNombre;
    users[userIndex].email = newEmail;
    users[userIndex].password = newPass;

    setUsers(users);
    setSession(users[userIndex]);

    document.getElementById("user-name").textContent = newNombre;
    alert("✅ Datos actualizados correctamente.");
  });
})();

// --------- Guardar Mis Datos PROFESOR (se mantiene igual) ---------
(function initGuardarDatosProfesor() {
  const btnGuardar = document.getElementById("prof-guardar-datos");
  if (!btnGuardar) return; 

  btnGuardar.addEventListener("click", () => {
    const session = getSession();
    if (!session) return; 

    const newNombre = document.getElementById("prof-nombre-usuario").value.trim();
    const newEmail = document.getElementById("prof-correo-usuario").value.trim();
    const newPass = document.getElementById("prof-clave-usuario").value.trim();

    if (!newNombre || !newEmail || !newPass) {
      alert("Por favor, completa todos los campos.");
      return;
    }

    let users = getUsers();
    const userIndex = users.findIndex(u => u.email === session.email);
    if (userIndex === -1) return alert("Error: No se encontró tu usuario.");

    if (newEmail !== session.email && users.some(u => u.email === newEmail)) {
      alert("Error: Ese correo electrónico ya está en uso por otro usuario.");
      return;
    }
    
    users[userIndex].nombre = newNombre;
    users[userIndex].email = newEmail;
    users[userIndex].password = newPass;

    setUsers(users);
    setSession(users[userIndex]);

    document.getElementById("user-name-prof").textContent = newNombre;
    alert("✅ Datos actualizados correctamente.");
  });
})();


// --------- Tabs del Panel de ALUMNO (se mantiene igual) ---------
(function initAlumnoTabs() {
    const navTabs = document.querySelectorAll(".nav-tab[data-tab]");
    const tabContents = document.querySelectorAll(".tab-content");

    if (!navTabs.length || !tabContents.length) {
        return; // No estamos en la página del alumno (boletin.html)
    }

    navTabs.forEach(tabButton => {
        tabButton.addEventListener("click", () => {
            const tabName = tabButton.getAttribute("data-tab");
            
            tabContents.forEach(content => {
                content.classList.remove("active");
            });

            const targetContent = document.getElementById(tabName);
            if (targetContent) {
                targetContent.classList.add("active");
            }
        });
    });
})();


// --------- Exportar PDF Alumno (se mantiene igual) ---------
(function initExportPdfAlumno() {
  const btnExport = document.getElementById("exportar-pdf-alumno");
  if (!btnExport) return; 

  btnExport.addEventListener("click", async () => {
    const session = getSession();
    if (!session) return;

    const table = document.getElementById("boletin-excel");
    if (!table) return alert("No se encontró la tabla del boletín.");

    const alumnoNombre = session.nombre || "Alumno";
    await exportTableToPDF(table, alumnoNombre);
  });
})();