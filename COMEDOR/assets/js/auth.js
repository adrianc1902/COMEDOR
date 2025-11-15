const USERS_KEY   = 'coffe_break_usuarios_v1';
const SESSION_KEY = 'coffe_break_session_v1';

const Auth = {
  norm(e){ return String(e||'').trim().toLowerCase(); },

  ensureSeed(force=true){
    let users;
    try { users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); }
    catch { users = []; }
    if(!Array.isArray(users)) users = [];

    users = users.map((u,i)=>({
      id: u.id ?? (Date.now()+i),
      nombre: u.nombre ?? 'Usuario',
      email: this.norm(u.email ?? ''),
      rol: u.rol ?? 'Consulta',
      activo: (typeof u.activo === 'boolean') ? u.activo : true,
      lastLogin: u.lastLogin ?? '—',
      password: String(u.password ?? '')
    }));

    const needAdmin   = !users.some(u => this.norm(u.email) === 'admin@comedor.local');
    const needAlmacen = !users.some(u => this.norm(u.email) === 'almacen@comedor.local');

    if(force && (users.length===0 || needAdmin || needAlmacen)){
      if(needAdmin){
        users.push({id:1, nombre:'Admin',   email:'admin@comedor.local',   rol:'Administrador', activo:true, lastLogin:'—', password:'admin123'});
      }
      if(needAlmacen){
        users.push({id:2, nombre:'Almacén', email:'almacen@comedor.local', rol:'Almacén',       activo:true, lastLogin:'—', password:'almacen123'});
      }
    }

    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return users;
  },

  getUsers(){ return this.ensureSeed(true); },
  saveUsers(users){ localStorage.setItem(USERS_KEY, JSON.stringify(users||[])); },

  current(){
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); }
    catch { return null; }
  },
  isLoggedIn(){
    const s = this.current();
    return !!(s && s.email && s.rol);
  },
  requireAuth(redirect='login.html'){
    if(!this.isLoggedIn()){
      window.location.replace(redirect);
      return false;
    }
    return true;
  },

  login(email, password){
    const users = this.getUsers();
    const em = this.norm(email);
    const u = users.find(x => this.norm(x.email) === em);

    if(!u)                 return { ok:false, msg:'Usuario no encontrado' };
    if(!u.activo)          return { ok:false, msg:'Usuario inactivo' };
    if(String(u.password) !== String(password))
                           return { ok:false, msg:'Contraseña incorrecta' };

    const now = new Date().toISOString().replace('T',' ').slice(0,19);
    u.lastLogin = now; this.saveUsers(users);

    const session = { id:u.id, nombre:u.nombre, email:u.email, rol:u.rol, ts: Date.now() };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok:true, user:session };
  },

  logout(redirect='login.html'){
    localStorage.removeItem(SESSION_KEY);
    try { window.location.href = redirect; } catch(e){}
  },

  applyRoleUI(){
    const s = this.current(); if(!s) return;
    const role = s.rol;

    const hideSection = (name)=>{
      document.querySelectorAll(`.nav-link[data-section="${name}"]`).forEach(el=> el.closest('li')?.classList.add('d-none'));
      document.querySelectorAll(`.section[data-section="${name}"]`).forEach(el=> el.classList.add('d-none'));
    };
    if(role === 'Almacén'){
      hideSection('proveedores');
      hideSection('usuarios');
    }

    const brandSpan = document.querySelector('.navbar .ml-auto .nav-link.muted, .navbar .ml-auto .nav-link');
    if(brandSpan){ brandSpan.textContent = s.nombre + ' · ' + s.rol; }
  }
};

window.Auth = Auth;