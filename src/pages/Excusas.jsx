import { useCallback, useEffect, useState } from 'react';
import { IoCheckmarkOutline, IoCloseOutline, IoMailOutline, IoRefreshOutline } from 'react-icons/io5';
import { api } from '../lib/api';
import { Aviso, Btn, Vacio } from '../components/ui';

const ESTADOS = [['pendiente', 'Pendientes'], ['aprobada', 'Aprobadas'], ['rechazada', 'Rechazadas']];

export default function Excusas() {
  const [estado, setEstado] = useState('pendiente');
  const [excusas, setExcusas] = useState(null);
  const [motivos, setMotivos] = useState({});
  const [aviso, setAviso] = useState(null);
  const [procesando, setProcesando] = useState(null);

  const cargar = useCallback(async () => {
    setExcusas(null);
    try { setExcusas(await api('/excusas', { params: { estado } })); }
    catch (e) { setExcusas([]); setAviso({ tipo: 'error', texto: e.message }); }
  }, [estado]);

  useEffect(() => { cargar(); }, [cargar]);

  const resolver = async (excusa, nuevo) => {
    const observacion = (motivos[excusa.id] || '').trim();
    if (nuevo === 'rechazada' && !observacion) {
      return setAviso({ tipo: 'error', texto: 'Escribe el motivo del rechazo para que el padre lo vea.' });
    }
    setProcesando(excusa.id);
    try {
      await api(`/excusas/${excusa.id}/estado`, { method: 'PUT', body: { estado: nuevo, observacion_admin: observacion || null } });
      setExcusas((prev) => prev.filter((e) => e.id !== excusa.id));
      setAviso({ tipo: 'ok', texto: nuevo === 'aprobada' ? 'Excusa aprobada: el alumno quedó como excusado.' : 'Excusa rechazada.' });
    } catch (e) {
      setAviso({ tipo: 'error', texto: e.message });
    } finally { setProcesando(null); }
  };

  return (
    <>
      <div className="top">
        <div><h2>Excusas médicas</h2><p className="sub" style={{ margin: 0 }}>Al aprobar, el alumno pasa a excusado automáticamente.</p></div>
        <Btn icon={IoRefreshOutline} variant="sec sm" onClick={cargar}>Actualizar</Btn>
      </div>
      <div className="seg">
        {ESTADOS.map(([v, t]) => (
          <button key={v} type="button" className={estado === v ? 'on' : ''} onClick={() => setEstado(v)}>{t}</button>
        ))}
      </div>
      <Aviso aviso={aviso} />
      {!excusas && <p className="muted">Cargando excusas…</p>}
      {excusas?.length === 0 && <div className="card"><Vacio icon={IoMailOutline} texto="No hay excusas aquí." /></div>}
      {excusas?.map((e) => (
        <div className="card" key={e.id}>
          <div className="fila between">
            <div>
              <strong>{e.estudiante ? `${e.estudiante.nombre} ${e.estudiante.apellido}` : e.estudiante_cedula}</strong>
              <p className="muted" style={{ margin: 0 }}>
                {e.estudiante && `${e.estudiante.grado}° ${e.estudiante.seccion || ''} · `}Ausencia: {e.fecha_ausencia}
                {e.padres?.usuarios && ` · Enviada por ${e.padres.usuarios.nombre} ${e.padres.usuarios.apellido}`}
              </p>
            </div>
            {e.foto_url && <a href={e.foto_url} target="_blank" rel="noopener noreferrer">Ver foto</a>}
          </div>
          {e.descripcion && <p>{e.descripcion}</p>}
          {e.observacion_admin && <p className="muted">Observación: {e.observacion_admin}</p>}
          {estado === 'pendiente' && (
            <div className="fila">
              <input placeholder="Observación (obligatoria si rechazas)" maxLength={300} value={motivos[e.id] || ''}
                onChange={(ev) => setMotivos((m) => ({ ...m, [e.id]: ev.target.value }))} />
              <Btn icon={IoCheckmarkOutline} variant="ok" disabled={procesando === e.id} onClick={() => resolver(e, 'aprobada')}>Aprobar</Btn>
              <Btn icon={IoCloseOutline} variant="danger" disabled={procesando === e.id} onClick={() => resolver(e, 'rechazada')}>Rechazar</Btn>
            </div>
          )}
        </div>
      ))}
    </>
  );
}
