import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  IoHomeOutline, IoSchoolOutline, IoBarChartOutline, IoAnalyticsOutline,
  IoLogOutOutline, IoBusinessOutline, IoMailOutline, IoMenuOutline, IoCloseOutline, IoSwapHorizontalOutline,
} from 'react-icons/io5';
import { FiUsers, FiBookOpen, FiCopy, FiUser, FiFileText, FiBarChart2, FiShield, FiArrowUp } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';

const PROFESOR = [
  { to: '/', label: 'Inicio', icon: IoHomeOutline, end: true },
  { to: '/asistencia', label: 'Tomar asistencia', icon: IoSchoolOutline },
  { to: '/excusas', label: 'Excusas', icon: IoMailOutline },
  { to: '/reportes', label: 'Reportes', icon: IoBarChartOutline },
  { to: '/estadisticas', label: 'Estadísticas', icon: IoAnalyticsOutline },
];
const INDEP = [{ to: '/', label: 'Mi panel', icon: IoSchoolOutline, end: true }];
const COORD_SIN_COLEGIO = [{ to: '/colegios', label: 'Mis colegios', icon: IoBusinessOutline }];
const COORD_CON_COLEGIO = [
  { to: '/', label: 'Inicio', icon: IoHomeOutline, end: true },
  { to: '/excusas', label: 'Excusas', icon: IoMailOutline },
];
const ADMIN = [
  { to: '/admin/profesores', label: 'Profesores', icon: FiUsers },
  { to: '/admin/clases', label: 'Clases', icon: FiBookOpen },
  { to: '/admin/duplicados', label: 'Duplicados', icon: FiCopy },
  { to: '/admin/estudiantes', label: 'Estudiantes', icon: FiUser },
  { to: '/admin/reportes', label: 'Reportes globales', icon: FiFileText },
  { to: '/admin/estadisticas', label: 'Estadísticas globales', icon: FiBarChart2 },
  { to: '/admin/promocion', label: 'Cierre de año', icon: FiArrowUp },
];

const Item = ({ to, label, icon: Icon, end, onClick }) => (
  <NavLink to={to} end={end} onClick={onClick}><Icon size={18} />{label}</NavLink>
);

// Título de la barra superior en el teléfono: la opción del menú que coincide con la ruta
const tituloDe = (ruta, opciones) =>
  opciones.find((o) => (o.end ? ruta === o.to : ruta.startsWith(o.to)))?.label || 'Kairos Assist';

export default function Layout() {
  const { perfil, inst, logout, esAdminEfectivo, salirDeColegio } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // Menú lateral en el teléfono (en computadora siempre está visible)
  const [menuAbierto, setMenuAbierto] = useState(false);
  const cerrarMenu = () => setMenuAbierto(false);

  useEffect(() => {
    if (!menuAbierto) return undefined;
    const alPulsar = (e) => { if (e.key === 'Escape') setMenuAbierto(false); };
    document.addEventListener('keydown', alPulsar);
    document.body.style.overflow = 'hidden'; // la página de atrás no se desplaza
    return () => { document.removeEventListener('keydown', alPulsar); document.body.style.overflow = ''; };
  }, [menuAbierto]);
  const indep = perfil.rol === 'independiente';
  const coord = perfil.rol === 'coordinador';

  const style = indep
    ? { '--p': '#469de5', '--s': '#10B981' }
    : { '--p': inst?.color_primario || '#143C65', '--s': inst?.color_secundario || '#256D5B' };

  const items = indep ? INDEP : coord ? (inst ? COORD_CON_COLEGIO : COORD_SIN_COLEGIO) : PROFESOR;
  const rolTexto = indep ? 'Profesor independiente'
    : coord ? 'Coordinador de red'
    : perfil.rol === 'admin' ? 'Administrador' : 'Profesor';

  const cambiarColegio = () => { cerrarMenu(); salirDeColegio(); navigate('/colegios'); };
  const titulo = tituloDe(pathname, [...items, ...(esAdminEfectivo ? ADMIN : [])]);
  const logo = !indep && inst?.logo_url;

  return (
    <div className={`app${menuAbierto ? ' menu-abierto' : ''}`} style={style}>
      {/* Solo en el teléfono */}
      <header className="barra-movil">
        <button type="button" className="btn-menu" onClick={() => setMenuAbierto(true)}
          aria-label="Abrir menú" aria-expanded={menuAbierto} aria-controls="menu-lateral">
          <IoMenuOutline size={26} />
        </button>
        <strong>{titulo}</strong>
        {logo ? <img src={inst.logo_url} alt="" /> : <span style={{ width: 34 }} />}
      </header>
      <div className="fondo-menu" onClick={cerrarMenu} aria-hidden="true" />

      <aside className="side" id="menu-lateral">
        <button type="button" className="btn-menu cerrar-menu" onClick={cerrarMenu} aria-label="Cerrar menú">
          <IoCloseOutline size={24} />
        </button>
        <div className="brand">
          {logo && <img src={inst.logo_url} alt="" />}
          <div>
            <small>
              {indep ? 'PANEL DEL PROFESOR'
                : coord && !inst ? (perfil.red?.nombre || 'RED DE COLEGIOS').toUpperCase()
                : (inst?.nombre || 'Kairos Assist').toUpperCase()}
            </small>
            <strong>{indep ? 'Profesor Independiente' : 'Panel de Control'}</strong>
          </div>
        </div>
        <nav>
          {!indep && !coord && <span className="navsec">Profesor</span>}
          {items.map((i) => <Item key={i.to} {...i} onClick={cerrarMenu} />)}
          {esAdminEfectivo && (
            <>
              <span className="navsec"><FiShield size={12} /> Administración</span>
              {ADMIN.map((i) => <Item key={i.to} {...i} onClick={cerrarMenu} />)}
            </>
          )}
        </nav>
        {coord && inst && (
          <button className="link" style={{ color: '#fff' }} onClick={cambiarColegio}>
            <IoSwapHorizontalOutline size={16} /> Cambiar de colegio
          </button>
        )}
        <div className="user">
          <strong>{perfil.nombre}</strong>
          <small>{rolTexto}</small>
          <button className="link" onClick={logout}><IoLogOutOutline size={16} /> Cerrar sesión</button>
        </div>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  );
}
