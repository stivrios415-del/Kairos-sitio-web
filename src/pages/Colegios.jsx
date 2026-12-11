import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IoPeopleOutline, IoPersonOutline, IoCheckmarkCircleOutline, IoTimeOutline,
  IoRefreshOutline, IoArrowForward, IoSchoolOutline, IoAddOutline, IoCreateOutline, IoKeyOutline,
} from 'react-icons/io5';
import { useAuth } from '../context/AuthContext';
import { Btn, Vacio, Aviso } from '../components/ui';
import FormColegio from '../components/FormColegio';

const MAX_COLEGIOS = 5;

export default function Colegios() {
  const { perfil, colegios, inst, elegirColegio, salirDeColegio, recargarColegios } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const t = setInterval(recargarColegios, 60000);
    return () => clearInterval(t);
  }, [recargarColegios]);

  // null = cerrado, 'nuevo' = agregar, objeto = editar ese colegio
  const [formulario, setFormulario] = useState(null);
  const [aviso, setAviso] = useState(null);
  const lleno = colegios.length >= MAX_COLEGIOS;

  const entrar = (c) => { elegirColegio(c); navigate('/'); };

  const alGuardar = (c, { cerrar }) => {
    if (cerrar) setFormulario(null);
    setAviso(formulario === 'nuevo'
      ? { tipo: 'ok', texto: `Colegio "${c.nombre}" agregado. Código para sus profesores: ${c.codigo}` }
      : { tipo: 'ok', texto: 'Cambios guardados.' });
    recargarColegios();
  };

  const alEliminar = (c, r) => {
    setFormulario(null);
    if (inst?.id === c.id) salirDeColegio(); // estaba administrando justo ese colegio
    setAviso({ tipo: 'ok', texto: `"${c.nombre}" se eliminó de tu red. ${r.profesoresDesactivados} profesor(es) desactivado(s).` });
    recargarColegios();
  };

  return (
    <>
      <div className="top">
        <div>
          <h2>{perfil.red?.nombre || 'Mis colegios'}</h2>
          <p className="sub" style={{ margin: 0 }}>Elige un colegio para administrar sus maestros, alumnos, reportes y estadísticas.</p>
        </div>
        <div className="fila">
          <Btn icon={IoRefreshOutline} variant="sec sm" onClick={recargarColegios}>Actualizar</Btn>
          <Btn icon={IoAddOutline} variant="sm" onClick={() => setFormulario('nuevo')} disabled={lleno}
            title={lleno ? `Máximo ${MAX_COLEGIOS} colegios por red` : ''}>
            Agregar colegio ({colegios.length}/{MAX_COLEGIOS})
          </Btn>
        </div>
      </div>
      <Aviso aviso={aviso} />
      {aviso && <div style={{ height: 14 }} />}

      {colegios.length === 0 ? (
        <div className="card">
          <Vacio icon={IoSchoolOutline} texto="Tu red todavía no tiene colegios. Agrega el primero." />
          <div style={{ textAlign: 'center' }}><Btn icon={IoAddOutline} onClick={() => setFormulario('nuevo')}>Agregar colegio</Btn></div>
        </div>
      ) : (
        <div className="colegios">
          {colegios.map((c) => {
            const color = c.color_primario || '#143C65';
            return (
              <div key={c.id} className="colegio" style={{ '--c': color }}>
                <div className="col-head">
                  <span className="col-logo">{c.logo_url ? <img src={c.logo_url} alt="" /> : (c.nombre || '?')[0]}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong>{c.nombre}</strong>
                    {c.es_rural && <div className="muted">Colegio rural</div>}
                    {c.codigo && <div className="muted" title="Los profesores escriben este código para entrar"><IoKeyOutline size={12} /> Código: <b>{c.codigo}</b></div>}
                  </div>
                  <button type="button" className="link" onClick={() => setFormulario(c)} aria-label={`Editar ${c.nombre}`} title="Editar nombre y logo">
                    <IoCreateOutline size={20} />
                  </button>
                </div>

                <div className="col-stats">
                  <div><b>{c.estudiantes}</b><small><IoPeopleOutline /> Alumnos</small></div>
                  <div><b>{c.profesores}</b><small><IoPersonOutline /> Maestros</small></div>
                  <div><b>{c.presentesHoy}</b><small>Presentes hoy</small></div>
                </div>

                {c.requiere_evidencia && (
                  <div className={`col-evid ${c.evidenciaHoy > 0 ? 'ok' : 'no'}`}>
                    {c.evidenciaHoy > 0
                      ? <><IoCheckmarkCircleOutline size={16} /> Evidencia de hoy enviada</>
                      : <><IoTimeOutline size={16} /> Evidencia de hoy pendiente</>}
                  </div>
                )}

                <Btn icon={IoArrowForward} style={{ background: color }} onClick={() => entrar(c)}>Entrar</Btn>
              </div>
            );
          })}
        </div>
      )}

      {formulario && (
        <FormColegio
          colegio={formulario === 'nuevo' ? null : formulario}
          onClose={() => setFormulario(null)}
          onGuardado={alGuardar}
          onEliminado={alEliminar}
        />
      )}
    </>
  );
}
