import { useEffect, useState } from 'react';
import { IoPeopleOutline } from 'react-icons/io5';
import { api, fechaHoy } from '../lib/api';
import { Btn } from './ui';

// Inicio del año escolar por defecto: 1 de febrero (o 1 de enero si aún es enero)
const inicioDeAnio = () => {
  const hoy = fechaHoy();
  return hoy.slice(5, 7) === '01' ? `${hoy.slice(0, 4)}-01-01` : `${hoy.slice(0, 4)}-02-01`;
};

// PDF con una hoja por alumno para entregar en la reunión de padres.
// El admin ve todas las clases del colegio; el profesor, las suyas.
export default function ReunionPadres({ nombreProfesor }) {
  const [clases, setClases] = useState([]);
  const [claseId, setClaseId] = useState('');
  const [inicio, setInicio] = useState(inicioDeAnio);
  const [fin, setFin] = useState(fechaHoy);
  const [estado, setEstado] = useState({ cargando: false, error: '', url: '' });

  useEffect(() => {
    api('/materias').then(setClases).catch(() => setClases([]));
  }, []);

  const generar = async () => {
    setEstado({ cargando: true, error: '', url: '' });
    try {
      const r = await api('/reportes-pdf/reunion', {
        params: { materiaId: claseId, fechaInicio: inicio, fechaFin: fin, nombreProfesor },
      });
      setEstado({ cargando: false, error: '', url: r.url });
    } catch (e) {
      setEstado({ cargando: false, error: e.message, url: '' });
    }
  };

  return (
    <div className="card">
      <h3><IoPeopleOutline size={18} /> Reunión de padres</h3>
      <p className="muted" style={{ marginTop: 0 }}>
        Un PDF con el resumen de la clase y una hoja por alumno: asistencia, tardanzas, fechas de ausencia,
        excusas y espacio para observaciones y firmas.
      </p>
      <div className="fila">
        <label>Clase
          <select value={claseId} onChange={(e) => setClaseId(e.target.value)}>
            <option value="">Elige una clase</option>
            {clases.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre || c.carrera} · {c.grado}° {c.seccion || ''}</option>
            ))}
          </select>
        </label>
        <label>Desde <input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} /></label>
        <label>Hasta <input type="date" value={fin} onChange={(e) => setFin(e.target.value)} /></label>
        <Btn icon={IoPeopleOutline} onClick={generar} disabled={!claseId || estado.cargando}>
          {estado.cargando ? 'Generando…' : 'Generar PDF'}
        </Btn>
      </div>
      {estado.error && <div className="aviso error">{estado.error}</div>}
      {estado.url && (
        <div className="aviso ok">
          Listo: <a href={estado.url} target="_blank" rel="noopener noreferrer">Descargar PDF</a> (el enlace vence en 1 hora)
        </div>
      )}
    </div>
  );
}
