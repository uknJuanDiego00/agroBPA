const { Op } = require('sequelize');
const Alerta = require('../models/alertas');
const Actividad = require('../models/actividades');

const DEDUP_WINDOW_HOURS = 6;

function calcularDiasDesde(fechaStr) {
  if (!fechaStr) return null;
  const inicio = new Date(fechaStr);
  const hoy = new Date();
  return Math.floor((hoy - inicio) / (1000 * 60 * 60 * 24));
}

function inferirEtapaFenologica(ciclo) {
  if (!ciclo) return null;
  const dias = calcularDiasDesde(ciclo.fecha_siembra);
  const nombreCultivo = (ciclo.cultivo?.nombre || '').toLowerCase();
  const duracion = ciclo.cultivo?.dias_ciclo || 120;

  if (dias === null || dias < 0) return ciclo.etapa_fenologica_actual || 'siembra';

  if (nombreCultivo.includes('maiz') || nombreCultivo.includes('maíz')) {
    if (dias <= 12) return 'emergencia_VE';
    if (dias <= 45) return 'vegetativo_V6';
    if (dias <= 65) return 'floracion_R1';
    if (dias <= 95) return 'llenado_grano_R3';
    return 'madurez_fisiologica_R6';
  }

  const progreso = dias / duracion;
  if (progreso < 0.15) return 'germinacion';
  if (progreso < 0.45) return 'desarrollo_vegetativo';
  if (progreso < 0.7) return 'floracion';
  if (progreso < 0.9) return 'fructificacion';
  return 'madurez_cosecha';
}

function encontrarVentanaFumigacionSegura(pronosticoHorario = []) {
  return pronosticoHorario.find((h) =>
    (h.viento_kmh ?? 0) <= 12 &&
    (h.precipitacion_mm ?? 0) === 0 &&
    (h.probabilidad_lluvia_pct ?? 0) < 30
  ) || null;
}

function encontrarVentanaCosecha(pronosticoDiario = []) {
  const diasSecos = pronosticoDiario.filter(
    (d) => (d.precipitacion_mm ?? 0) < 2 && (d.viento_max_kmh ?? 0) < 25
  );
  if (diasSecos.length === 0) return null;
  return {
    fecha_inicio: diasSecos[0].fecha,
    fecha_fin: diasSecos[diasSecos.length - 1].fecha,
    dias_favorables: diasSecos.length
  };
}

/**
 * Evalúa reglas fitosanitarias, fenológicas y de labores asistidas (RQF15, RQF16, RQF22, RQF23, RQF28, RQF50-51, RQF57, RQF60).
 */
function evaluarReglasClimaticas(lote, meteoData, cicloActivo = null) {
  const actual = meteoData.actual || {};
  const diario = meteoData.pronostico_diario || [];
  const horario = meteoData.pronostico_horario_24h || [];

  const temp = actual.temperatura_c;
  const humedad = actual.humedad_relativa_pct;
  const viento = actual.viento_kmh ?? 0;
  const rafagas = actual.rafagas_kmh ?? 0;
  const lluvia = actual.precipitacion_mm ?? 0;

  const hallazgos = [];
  const snapshot = {
    temperatura_c: temp,
    humedad_relativa_pct: humedad,
    viento_kmh: viento,
    rafagas_kmh: rafagas,
    precipitacion_mm: lluvia,
    fecha_evaluacion: new Date().toISOString()
  };

  // 1. RQF16: Riesgo de enfermedades fúngicas (alta humedad + temperatura favorable)
  if (humedad !== null && temp !== null && humedad >= 80 && temp >= 15 && temp <= 28) {
    const esCritica = humedad >= 90 || lluvia > 2;
    hallazgos.push({
      tipo: 'enfermedad',
      categoria_requerimiento: 'RQF16',
      severidad: esCritica ? 'critica' : 'alta',
      titulo: `Riesgo fúngico elevado en ${lote.nombre}`,
      descripcion: `Humedad relativa de ${humedad}% y temperatura de ${temp}°C favorecen patógenos fúngicos (mildiu, roya, botrytis).`,
      recomendacion_bpa: 'Realizar monitoreo foliar inmediato, evitar riego por aspersión y evaluar aplicación preventiva autorizada por el ICA.',
      variables_climaticas: snapshot,
      actividad_sugerida: {
        titulo: `Monitoreo preventivo de enfermedades - ${lote.nombre}`,
        tipo_actividad: 'monitoreo_preventivo',
        prioridad: esCritica ? 'urgente' : 'alta'
      }
    });
  }

  // 2. RQF28: Riesgo de plagas (clima cálido y seco o condiciones favorables)
  if (temp !== null && humedad !== null && temp >= 26 && humedad <= 60 && viento < 15) {
    hallazgos.push({
      tipo: 'plaga',
      categoria_requerimiento: 'RQF28',
      severidad: temp >= 30 ? 'alta' : 'media',
      titulo: `Alerta por condiciones favorables para plagas en ${lote.nombre}`,
      descripcion: `Temperatura de ${temp}°C con humedad baja (${humedad}%) y viento calmo (${viento} km/h) incrementa riesgo de ácaros, trips y mosca blanca.`,
      recomendacion_bpa: 'Inspeccionar envés de hojas y trampas cromáticas; aplicar manejo integrado de plagas (MIP) antes de superar umbral económico.',
      variables_climaticas: snapshot,
      actividad_sugerida: {
        titulo: `Inspección MIP de plagas - ${lote.nombre}`,
        tipo_actividad: 'control_plagas',
        prioridad: 'alta'
      }
    });
  }

  // 3. RQF60: Labores asistidas - Restricción de fumigación por viento o lluvia
  const probLluviaHoy = diario[0]?.probabilidad_lluvia_max_pct ?? 0;
  if (viento > 15 || rafagas > 22 || lluvia > 0.5 || probLluviaHoy >= 70) {
    const ventanaSegura = encontrarVentanaFumigacionSegura(horario);
    const detalleVentana = ventanaSegura
      ? `Próxima ventana óptima estimada: ${ventanaSegura.hora} (viento ${ventanaSegura.viento_kmh} km/h).`
      : 'No se detecta ventana segura en las próximas 24 horas; reprogramar aplicación.';

    hallazgos.push({
      tipo: 'restriccion_aplicacion',
      categoria_requerimiento: 'RQF60',
      severidad: viento > 22 || lluvia > 2 ? 'alta' : 'media',
      titulo: `Restricción BPA para fumigación en ${lote.nombre}`,
      descripcion: `Condiciones adversas (viento ${viento} km/h, ráfagas ${rafagas} km/h, precipitación ${lluvia} mm, prob. lluvia ${probLluviaHoy}%) generan deriva o lavado de insumos.`,
      recomendacion_bpa: `Suspender aspersiones foliares. ${detalleVentana}`,
      variables_climaticas: { ...snapshot, ventana_segura: ventanaSegura }
    });
  }

  // 4. RQF15: Monitoreo preventivo por amplitud térmica o lluvias acumuladas
  const hoy = diario[0];
  const amplitudTermica = hoy && hoy.temp_max_c !== null && hoy.temp_min_c !== null
    ? Number((hoy.temp_max_c - hoy.temp_min_c).toFixed(1))
    : 0;
  const lluvia3Dias = diario.slice(0, 3).reduce((acc, d) => acc + (d.precipitacion_mm || 0), 0);

  if (amplitudTermica >= 12 || lluvia3Dias >= 30) {
    hallazgos.push({
      tipo: 'clima',
      categoria_requerimiento: 'RQF15',
      severidad: lluvia3Dias >= 50 ? 'alta' : 'media',
      titulo: `Monitoreo preventivo por variación climática en ${lote.nombre}`,
      descripcion: `Amplitud térmica de ${amplitudTermica}°C y precipitación acumulada a 3 días de ${lluvia3Dias.toFixed(1)} mm.`,
      recomendacion_bpa: 'Verificar drenajes del lote, humedad del suelo y estado sanitario general del cultivo.',
      variables_climaticas: { ...snapshot, amplitud_termica_c: amplitudTermica, lluvia_3_dias_mm: lluvia3Dias }
    });
  }

  // 5. RQF22 y RQF50-RQF51: Evaluación fenológica y alertas específicas de Maíz
  if (cicloActivo) {
    const etapa = inferirEtapaFenologica(cicloActivo);
    const nombreCultivo = (cicloActivo.cultivo?.nombre || '').toLowerCase();
    const esMaiz = nombreCultivo.includes('maiz') || nombreCultivo.includes('maíz');

    if (esMaiz && (etapa === 'floracion_R1' || etapa === 'llenado_grano_R3')) {
      if ((temp !== null && temp >= 32) || lluvia3Dias < 3 || viento > 30) {
        hallazgos.push({
          tipo: 'fenologia',
          categoria_requerimiento: 'RQF50-RQF51',
          severidad: 'critica',
          titulo: `Alerta fenológica crítica en Maíz (${etapa}) - ${lote.nombre}`,
          descripcion: `Etapa sensible (${etapa}) expuesta a estrés térmico (${temp}°C), déficit hídrico (${lluvia3Dias.toFixed(1)} mm/3d) o viento fuerte (${viento} km/h).`,
          recomendacion_bpa: 'Priorizar riego suplementario en horas frescas y verificar posible acame en plantas.',
          variables_climaticas: { ...snapshot, etapa_fenologica: etapa, lluvia_3_dias_mm: lluvia3Dias },
          actividad_sugerida: {
            titulo: `Riego / verificación fenológica Maíz (${etapa}) - ${lote.nombre}`,
            tipo_actividad: 'riego',
            prioridad: 'urgente'
          }
        });
      }
    }

    // 6. RQF57: Ventana de recolección / cosecha
    const diasParaCosecha = cicloActivo.fecha_estimada_cosecha
      ? Math.ceil((new Date(cicloActivo.fecha_estimada_cosecha) - new Date()) / (1000 * 60 * 60 * 24))
      : null;

    if (etapa === 'madurez_fisiologica_R6' || etapa === 'madurez_cosecha' || (diasParaCosecha !== null && diasParaCosecha <= 10 && diasParaCosecha >= -5)) {
      const ventanaCosecha = encontrarVentanaCosecha(diario);
      if (ventanaCosecha) {
        hallazgos.push({
          tipo: 'ventana_cosecha',
          categoria_requerimiento: 'RQF57',
          severidad: 'baja',
          titulo: `Ventana óptima de recolección detectada - ${lote.nombre}`,
          descripcion: `Cultivo próximo a cosecha (${etapa}). Se identificaron ${ventanaCosecha.dias_favorables} días secos entre ${ventanaCosecha.fecha_inicio} y ${ventanaCosecha.fecha_fin}.`,
          recomendacion_bpa: 'Programar cuadrilla, empaque limpio y transporte cumpliendo tiempos de carencia BPA.',
          variables_climaticas: { ...snapshot, etapa_fenologica: etapa, ventana_cosecha: ventanaCosecha },
          actividad_sugerida: {
            titulo: `Recolección / Cosecha asistida - ${lote.nombre}`,
            tipo_actividad: 'cosecha',
            prioridad: 'alta',
            fecha_programada: ventanaCosecha.fecha_inicio
          }
        });
      }
    }
  }

  return hallazgos;
}

/**
 * Persiste alertas evitando duplicados recientes (RQF23-a/b) y crea actividades sugeridas si se solicita.
 */
async function generarYGuardarAlertas({ lote, meteoData, cicloActivo = null, usuarioId = null, generarActividades = true }) {
  const hallazgos = evaluarReglasClimaticas(lote, meteoData, cicloActivo);
  const ventanaDedup = new Date(Date.now() - DEDUP_WINDOW_HOURS * 60 * 60 * 1000);

  const alertasCreadas = [];
  const actividadesCreadas = [];

  for (const h of hallazgos) {
    const existente = await Alerta.findOne({
      where: {
        lote_id: lote.id,
        tipo: h.tipo,
        estado: { [Op.in]: ['activa', 'leida', 'en_atencion'] },
        fecha_deteccion: { [Op.gte]: ventanaDedup }
      }
    });

    if (existente) {
      continue;
    }

    const nuevaAlerta = await Alerta.create({
      lote_id: lote.id,
      ciclo_cultivo_id: cicloActivo ? cicloActivo.id : null,
      usuario_id: usuarioId,
      tipo: h.tipo,
      categoria_requerimiento: h.categoria_requerimiento,
      severidad: h.severidad,
      titulo: h.titulo,
      descripcion: h.descripcion,
      recomendacion_bpa: h.recomendacion_bpa,
      variables_climaticas: h.variables_climaticas,
      origen: 'motor_reglas',
      estado: 'activa',
      leida: false
    });

    alertasCreadas.push(nuevaAlerta);

    if (generarActividades && h.actividad_sugerida) {
      const fechaProg = h.actividad_sugerida.fecha_programada
        ? new Date(h.actividad_sugerida.fecha_programada)
        : new Date(Date.now() + 2 * 60 * 60 * 1000);

      const nuevaActividad = await Actividad.create({
        lote_id: lote.id,
        ciclo_cultivo_id: cicloActivo ? cicloActivo.id : null,
        usuario_id: usuarioId,
        alerta_id: nuevaAlerta.id,
        titulo: h.actividad_sugerida.titulo,
        descripcion: h.recomendacion_bpa,
        tipo_actividad: h.actividad_sugerida.tipo_actividad,
        fecha_programada: fechaProg,
        prioridad: h.actividad_sugerida.prioridad || 'media',
        estado: 'pendiente',
        asistida_por_clima: true,
        ventana_climatica_optima: h.variables_climaticas
      });

      actividadesCreadas.push(nuevaActividad);
    }
  }

  return {
    total_evaluadas: hallazgos.length,
    alertas_creadas: alertasCreadas,
    actividades_creadas: actividadesCreadas
  };
}

module.exports = {
  evaluarReglasClimaticas,
  generarYGuardarAlertas,
  inferirEtapaFenologica
};
