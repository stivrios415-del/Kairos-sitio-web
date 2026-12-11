import { useState } from 'react';
import { IoTrashOutline, IoWarningOutline } from 'react-icons/io5';
import { api } from '../lib/api';
import { Aviso, Btn } from './ui';

const igual = (a, b) => a.replace(/\s+/g, ' ').trim().toLowerCase() === b.replace(/\s+/g, ' ').trim().toLowerCase();

// Zona de peligro: para eliminar hay que escribir el nombre exacto del colegio
export default function EliminarColegio({ colegio, onEliminado }) {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState('');
  const [eliminando, setEliminando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const coincide = igual(texto, colegio.nombre);

  const eliminar = async () => {
    setEliminando(true); setAviso(null);
    try {
      const r = await api(`/red/colegios/${colegio.id}`, { method: 'DELETE', body: { confirmacion: texto } });
      onEliminado(colegio, r);
    } catch (e) {
      setAviso({ tipo: 'error', texto: e.message });
      setEliminando(false);
    }
  };

  if (!abierto) {
    return (
      <div className="zona-peligro">
        <Btn type="button" icon={IoTrashOutline} variant="danger sm" onClick={() => setAbierto(true)}>Eliminar este colegio</Btn>
      </div>
    );
  }

  return (
    <div className="zona-peligro abierta" role="alertdialog" aria-labelledby="titulo-eliminar">
      <strong id="titulo-eliminar"><IoWarningOutline size={18} /> Eliminar "{colegio.nombre}"</strong>
      <ul>
        <li>Desaparece de tu red y su código <b>{colegio.codigo}</b> deja de funcionar.</li>
        <li>Todos sus profesores quedan <b>desactivados</b> y se les cierra la sesión.</li>
        <li>La asistencia, los alumnos y las excusas <b>no se borran</b>: se puede recuperar contactando al soporte de Kairos.</li>
      </ul>
      <label>Para confirmar, escribe el nombre del colegio: <b>{colegio.nombre}</b>
        <input value={texto} onChange={(e) => setTexto(e.target.value)} autoComplete="off" spellCheck={false}
          placeholder={colegio.nombre} aria-invalid={texto && !coincide ? 'true' : 'false'} />
      </label>
      <Aviso aviso={aviso} />
      <div className="fila" style={{ justifyContent: 'flex-end' }}>
        <Btn type="button" variant="sec sm" onClick={() => { setAbierto(false); setTexto(''); }}>Cancelar</Btn>
        <Btn type="button" icon={IoTrashOutline} variant="danger sm" onClick={eliminar} disabled={!coincide || eliminando}>
          {eliminando ? 'Eliminando…' : 'Eliminar definitivamente'}
        </Btn>
      </div>
    </div>
  );
}
