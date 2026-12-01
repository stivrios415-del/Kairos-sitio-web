import { useEffect, useMemo, useState } from 'react';
import { IoListOutline, IoSaveOutline } from 'react-icons/io5';
import { api } from '../lib/api';
import { Aviso, Btn, Modal } from './ui';

// Pasa lista de toda la clase en un solo envío: todos empiezan presentes
// y el profesor solo desmarca a los que faltaron.
export default function ListaRapida({ clase, registrados, onClose, onGuardado }) {
  const [alumnos, setAlumnos] = useState(null);
  const [ausentes, setAusentes] = useState(() => new Set());
  const [buscar, setBuscar] = useState('');
  const [aviso, setAviso] = useState(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let activo = true;
    api(`/asistencia/roster/${clase.id}`)
      .then((r) => { if (activo) setAlumnos(r); })
      .catch((e) => { if (activo) { setAlumnos([]); setAviso({ tipo: 'error', texto: e.message }); } });
    return () => { activo = false; };
  }, [clase.id]);

  const visibles = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (alumnos || []).filter((a) => !q || `${a.nombre} ${a.apellido} ${a.cedula}`.toLowerCase().includes(q));
  }, [alumnos, buscar]);

  const pendientes = (alumnos || []).filter((a) => !registrados.has(a.cedula));
  const presentes = pendientes.filter((a) => !ausentes.has(a.cedula));

  const alternar = (cedula) => setAusentes((prev) => {
    const s = new Set(prev);
    if (!s.delete(cedula)) s.add(cedula);
    return s;
  });

  const guardar = async () => {
    setGuardando(true);
    setAviso(null);
    try {
      const r = await api('/asistencia/lista', {
        method: 'POST', body: { materiaId: clase.id, presentes: presentes.map((a) => a.cedula) },
      });
      onGuardado(r);
    } catch (e) {
      setAviso({ tipo: 'error', texto: e.message });
      setGuardando(false);
    }
  };

  return (
    <Modal titulo={`Lista rápida · ${clase.nombre || clase.carrera}`} icon={IoListOutline} onClose={onClose}>
      <p className="muted">Todos están marcados como presentes. Desmarca a los que faltaron y guarda.</p>
      <input placeholder="Buscar alumno" value={buscar} onChange={(e) => setBuscar(e.target.value)} aria-label="Buscar alumno" />
      <Aviso aviso={aviso} />
      {!alumnos ? <p className="muted">Cargando alumnos…</p> : (
        <div className="lista-rapida">
          {visibles.length === 0 && <p className="muted">No hay alumnos.</p>}
          {visibles.map((a) => {
            const ya = registrados.has(a.cedula);
            return (
              <label key={a.cedula} className="lista-item">
                <input type="checkbox" checked={ya || !ausentes.has(a.cedula)} disabled={ya || guardando} onChange={() => alternar(a.cedula)} />
                <span>{a.apellido} {a.nombre}</span>
                {ya && <small className="verde">Ya registrado</small>}
                {!ya && ausentes.has(a.cedula) && <small className="rojo">Ausente</small>}
              </label>
            );
          })}
        </div>
      )}
      <div className="fila between" style={{ marginTop: 12 }}>
        <span className="muted">{presentes.length} por guardar · {ausentes.size} ausentes</span>
        <Btn icon={IoSaveOutline} onClick={guardar} disabled={guardando || presentes.length === 0}>
          {guardando ? 'Guardando…' : 'Guardar lista'}
        </Btn>
      </div>
    </Modal>
  );
}
