import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IoAlertCircleOutline } from 'react-icons/io5';
import { api } from '../lib/api';

const nombres = (clases) => clases.map((c) => `${c.nombre} ${c.grado}°`).join(', ');

// Recordatorio de lo que le falta hoy al profesor. Si falla, no estorba al panel.
export default function Pendientes({ refresco }) {
  const [p, setP] = useState(null);

  useEffect(() => {
    let activo = true;
    api('/asistencia/pendientes').then((r) => { if (activo) setP(r); }).catch(() => {});
    return () => { activo = false; };
  }, [refresco]);

  if (!p) return null;
  const avisos = [
    p.sinFinalizar.length > 0 && { to: '/asistencia', texto: `Sin finalizar: ${nombres(p.sinFinalizar)}` },
    p.sinEvidencia.length > 0 && { to: '/asistencia', texto: `Falta foto de evidencia: ${nombres(p.sinEvidencia)}` },
    p.sinLista.length > 0 && { to: '/asistencia', texto: `Sin pasar lista: ${nombres(p.sinLista)}` },
    p.excusasPendientes > 0 && { to: '/excusas', texto: `${p.excusasPendientes} excusa(s) por revisar` },
  ].filter(Boolean);
  if (!avisos.length) return null;

  return (
    <div className="card">
      <h3><IoAlertCircleOutline size={18} /> Pendientes de hoy</h3>
      {avisos.map((a) => (
        <div className="fila-lista" key={a.texto}><span>{a.texto}</span><Link to={a.to}>Ir</Link></div>
      ))}
    </div>
  );
}
