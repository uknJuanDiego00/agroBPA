const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/baseAgroBPA');
const Lote = require('./lotes');
const CicloCultivo = require('./ciclos_cultivo');
const Usuario = require('./usuarios');
const Alerta = require('./alertas');

const Actividad = sequelize.define('Actividad', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  lote_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'lotes',
      key: 'id'
    }
  },
  ciclo_cultivo_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'ciclos_cultivo',
      key: 'id'
    }
  },
  usuario_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'usuarios',
      key: 'id'
    }
  },
  alerta_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'alertas',
      key: 'id'
    }
  },
  titulo: {
    type: DataTypes.STRING(180),
    allowNull: false
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  tipo_actividad: {
    type: DataTypes.ENUM(
      'monitoreo_preventivo',
      'fumigacion',
      'fertilizacion',
      'riego',
      'cosecha',
      'control_plagas',
      'control_enfermedades',
      'preparacion_suelo',
      'siembra',
      'otro'
    ),
    allowNull: false,
    defaultValue: 'monitoreo_preventivo'
  },
  fecha_programada: {
    type: DataTypes.DATE,
    allowNull: false
  },
  fecha_fin_programada: {
    type: DataTypes.DATE,
    allowNull: true
  },
  fecha_reprogramada: {
    type: DataTypes.DATE,
    allowNull: true
  },
  motivo_reprogramacion: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  prioridad: {
    type: DataTypes.ENUM('baja', 'media', 'alta', 'urgente'),
    defaultValue: 'media'
  },
  estado: {
    type: DataTypes.ENUM(
      'pendiente',
      'en_progreso',
      'completada',
      'reprogramada',
      'cancelada',
      'bloqueada_clima'
    ),
    defaultValue: 'pendiente'
  },
  asistida_por_clima: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  ventana_climatica_optima: {
    type: DataTypes.JSON,
    allowNull: true
  }
}, {
  tableName: 'actividades',
  timestamps: true
});

Lote.hasMany(Actividad, { foreignKey: 'lote_id', as: 'actividades' });
Actividad.belongsTo(Lote, { foreignKey: 'lote_id', as: 'lote' });

CicloCultivo.hasMany(Actividad, { foreignKey: 'ciclo_cultivo_id', as: 'actividades' });
Actividad.belongsTo(CicloCultivo, { foreignKey: 'ciclo_cultivo_id', as: 'ciclo_cultivo' });

Usuario.hasMany(Actividad, { foreignKey: 'usuario_id', as: 'actividades' });
Actividad.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'responsable' });

Alerta.hasMany(Actividad, { foreignKey: 'alerta_id', as: 'actividades_generadas' });
Actividad.belongsTo(Alerta, { foreignKey: 'alerta_id', as: 'alerta_origen' });

module.exports = Actividad;
