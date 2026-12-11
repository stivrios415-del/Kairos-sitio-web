import { useEffect, useRef, useState } from 'react';
import { IoImageOutline, IoSchoolOutline } from 'react-icons/io5';
import { api } from '../lib/api';
import { Aviso, Btn, Modal } from './ui';
import EliminarColegio from './EliminarColegio';

const LADO_LOGO = 256; // px: suficiente para la tarjeta y liviano para el internet rural

// Reduce la imagen elegida a un PNG cuadrado de 256 px antes de subirla
function reducirLogo(archivo) {
  return new Promise((ok, falla) => {
    const img = new Image();
    const url = URL.createObjectURL(archivo);
    img.onload = () => {
      const lado = Math.min(img.width, img.height);
      const canvas = document.createElement('canvas');
      canvas.width = LADO_LOGO; canvas.height = LADO_LOGO;
      canvas.getContext('2d').drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, LADO_LOGO, LADO_LOGO);
      URL.revokeObjectURL(url);
      canvas.toBlob((b) => (b ? ok(b) : falla(new Error('No se pudo procesar la imagen'))), 'image/png');
    };
    img.onerror = () => { URL.revokeObjectURL(url); falla(new Error('Ese archivo no es una imagen válida')); };
    img.src = url;
  });
}

// Agregar (colegio = null) o editar un colegio de la red del coordinador
export default function FormColegio({ colegio, onClose, onGuardado, onEliminado }) {
  const nuevo = !colegio;
  const [nombre, setNombre] = useState(colegio?.nombre || '');
  const [esRural, setEsRural] = useState(colegio ? !!colegio.es_rural : true);
  const [evidencia, setEvidencia] = useState(colegio ? !!colegio.requiere_evidencia : true);
  const [color, setColor] = useState(colegio?.color_primario || '#143C65');
  const [logo, setLogo] = useState(null);          // Blob ya reducido
  const [vista, setVista] = useState(colegio?.logo_url || null);
  const [aviso, setAviso] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const input = useRef(null);

  useEffect(() => () => { if (vista?.startsWith('blob:')) URL.revokeObjectURL(vista); }, [vista]);

  const elegirLogo = async (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    try {
      const reducido = await reducirLogo(archivo);
      setLogo(reducido);
      setVista(URL.createObjectURL(reducido));
      setAviso(null);
    } catch (err) { setAviso({ tipo: 'error', texto: err.message }); }
  };

  const guardar = async (e) => {
    e.preventDefault();
    setGuardando(true); setAviso(null);
    try {
      const datos = { nombre: nombre.trim(), es_rural: esRural, requiere_evidencia: evidencia, color_primario: color };
      const c = nuevo
        ? await api('/red/colegios', { method: 'POST', body: datos })
        : await api(`/red/colegios/${colegio.id}`, { method: 'PUT', body: datos });
      if (logo) {
        const fd = new FormData();
        fd.append('logo', logo, 'logo.png');
        try {
          await api(`/red/colegios/${c.id}/logo`, { method: 'POST', body: fd });
        } catch (err) {
          // El colegio ya quedó guardado: solo falló el logo
          setAviso({ tipo: 'error', texto: `El colegio se guardó, pero el logo no: ${err.message}` });
          setGuardando(false);
          onGuardado(c, { cerrar: false });
          return;
        }
      }
      onGuardado(c, { cerrar: true });
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.message });
      setGuardando(false);
    }
  };

  return (
    <Modal titulo={nuevo ? 'Agregar colegio' : 'Editar colegio'} icon={IoSchoolOutline} onClose={onClose}>
      <form className="form-colegio" onSubmit={guardar}>
        <div className="logo-picker">
          <button type="button" className="logo-vista" style={{ '--c': color }} onClick={() => input.current?.click()}
            aria-label={vista ? 'Cambiar logo' : 'Elegir logo'}>
            {vista ? <img src={vista} alt="Logo del colegio" /> : <IoImageOutline size={30} />}
          </button>
          <div>
            <strong>Logo del colegio</strong>
            <p className="muted" style={{ margin: '2px 0 8px' }}>Se ve al elegir el colegio y en los reportes. PNG o JPG.</p>
            <Btn type="button" variant="sec sm" onClick={() => input.current?.click()}>{vista ? 'Cambiar logo' : 'Elegir imagen'}</Btn>
          </div>
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={elegirLogo} />
        </div>

        <label>Nombre del colegio
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} required minLength={3} maxLength={120}
            placeholder="Ej: Escuela Rural El Pino" autoFocus />
        </label>
        <label>Color del colegio
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="color-input" />
        </label>
        <label className="check">
          <input type="checkbox" checked={esRural} onChange={(e) => setEsRural(e.target.checked)} />
          Colegio rural (multigrado: cada clase incluye a todos los alumnos)
        </label>
        <label className="check">
          <input type="checkbox" checked={evidencia} onChange={(e) => setEvidencia(e.target.checked)} />
          Exigir foto de evidencia para finalizar la clase
        </label>

        <Aviso aviso={aviso} />
        <div className="fila" style={{ justifyContent: 'flex-end' }}>
          <Btn type="button" variant="sec" onClick={onClose}>Cancelar</Btn>
          <Btn disabled={guardando}>{guardando ? 'Guardando…' : nuevo ? 'Agregar colegio' : 'Guardar cambios'}</Btn>
        </div>
      </form>
      {!nuevo && <EliminarColegio colegio={colegio} onEliminado={onEliminado} />}
    </Modal>
  );
}
