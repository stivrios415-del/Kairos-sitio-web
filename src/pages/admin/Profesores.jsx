import { useCallback, useEffect, useMemo, useState } from 'react';
import { FiUserPlus, FiUser, FiCheckCircle, FiXCircle, FiUsers } from 'react-icons/fi';
import { IoSchoolOutline } from 'react-icons/io5';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Btn, Vacio, Aviso } from '../../components/ui';

const FORM_VACIO = { email: '', nombre: '', password: '' };

export default function Profesores() {
  const { perfil, inst, colegios } = useAuth();
  // El coordinador de una red (colegios rurales) maneja los profesores de todos sus colegios
  const coord = perfil.rol === 'coordinador';

  const [lista, setLista] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [form, setForm] = useState(FORM_VACIO);
  const [colegioNuevo, setColegioNuevo] = useState(inst?.id || '');
  const [filtro, setFiltro] = useState(coord ? (inst?.id || '') : '');
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState(null);

  const cargar = useCallback(async () => {
    try { setLista(await api('/admin/profesores', { params: coord ? { red: 1 } : undefined })); }
    catch (e) { setAviso({ tipo: 'error', texto: e.message }); }
    finally { setCargando(false); }
  }, [coord]);
  useEffect(() => { cargar(); }, [cargar]);

  const visibles = useMemo(
    () => (filtro ? lista.filter((p) => p.institucion_id === filtro) : lista),
    [lista, filtro],
  );
  const nombreColegio = (id) => colegios.find((c) => c.id === id)?.nombre;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const registrar = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) return setAviso({ tipo: 'error', texto: 'La contraseña debe tener al menos 8 caracteres.' });
    if (coord && !colegioNuevo) return setAviso({ tipo: 'error', texto: 'Elige el colegio al que pertenece el profesor.' });
    setGuardando(true); setAviso(null);
    try {
      await api('/admin/profesores', {
        method: 'POST',
        body: {
          email: form.email.trim(), nombre: form.nombre.trim(), password: form.password,
          ...(coord ? { institucion_id: colegioNuevo } : {}),
        },
      });
      setForm(FORM_VACIO);
      setAviso({ tipo: 'ok', texto: coord ? `Profesor registrado en ${nombreColegio(colegioNuevo)}.` : 'Profesor registrado.' });
      if (coord) setFiltro(colegioNuevo); // se muestra en la lista de su colegio
      cargar();
    } catch (err) { setAviso({ tipo: 'error', texto: err.message }); }
    finally { setGuardando(false); }
  };

  const toggle = async (p) => {
    try {
      await api(`/admin/profesores/${p.id}/toggle`, { method: 'PUT', body: { activo: !p.activo } });
      cargar();
    } catch (err) { setAviso({ tipo: 'error', texto: err.message }); }
  };

  return (
    <>
      <h2>Profesores</h2>
      <p className="sub">
        {coord ? 'Registra profesores en cualquier colegio de tu red y activa o desactiva su acceso.'
          : 'Registra profesores y activa o desactiva su acceso.'}
      </p>

      <form className="card" onSubmit={registrar}>
        <h3>Registrar nuevo profesor</h3>
        <div className="fila">
          <label style={{ flex: 1 }}>Correo
            <input type="email" value={form.email} onChange={set('email')} required autoComplete="off" />
          </label>
          <label style={{ flex: 1 }}>Nombre completo
            <input value={form.nombre} onChange={set('nombre')} required />
          </label>
          <label style={{ flex: 1 }}>Contraseña
            <input type="password" value={form.password} onChange={set('password')} required minLength={8} autoComplete="new-password" />
          </label>
          {coord && (
            <label style={{ flex: 1 }}>Colegio
              <select value={colegioNuevo} onChange={(e) => setColegioNuevo(e.target.value)} required>
                <option value="">Elige el colegio</option>
                {colegios.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </label>
          )}
          <Btn icon={FiUserPlus} variant="s" disabled={guardando}>{guardando ? 'Registrando…' : 'Registrar'}</Btn>
        </div>
        <Aviso aviso={aviso} />
      </form>

      {coord && (
        <div className="fila" style={{ marginBottom: 12, alignItems: 'center' }}>
          <label style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <IoSchoolOutline size={18} /> Ver profesores de
            <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
              <option value="">Todos los colegios ({lista.length})</option>
              {colegios.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre} ({lista.filter((p) => p.institucion_id === c.id).length})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {cargando ? <p className="muted">Cargando…</p> : visibles.length === 0
        ? <Vacio icon={FiUsers} texto={filtro && coord ? 'Este colegio aún no tiene profesores' : 'No hay profesores registrados'} />
        : visibles.map((p) => (
          <div className="li" key={p.id}>
            <span className="avatar" style={{ background: p.activo ? 'var(--success-soft)' : 'var(--danger-soft)', color: p.activo ? 'var(--success)' : 'var(--danger)' }}>
              <FiUser size={18} />
            </span>
            <div className="info">
              <strong>{p.nombre}</strong><br />
              <span className="muted">{p.email}</span>
              {coord && !filtro && p.institucion_nombre && (
                <><br /><span className="muted"><IoSchoolOutline size={12} /> {p.institucion_nombre}</span></>
              )}
            </div>
            <span className={`badge ${p.activo ? 'on' : 'off'}`}>
              {p.activo ? <FiCheckCircle size={12} /> : <FiXCircle size={12} />}{p.activo ? 'Activo' : 'Inactivo'}
            </span>
            <Btn variant={p.activo ? 'danger sm' : 'ok sm'} onClick={() => toggle(p)} disabled={p.id === perfil.id}
              title={p.id === perfil.id ? 'No puedes desactivar tu propia cuenta' : ''}>
              {p.activo ? 'Desactivar' : 'Activar'}
            </Btn>
          </div>
        ))}
    </>
  );
}
