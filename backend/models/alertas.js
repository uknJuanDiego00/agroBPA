const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/baseAgroBPA');
const Lote = require('./lotes');
const CicloCultivo = require('./ciclos_cultivo');
const Usuario = require('./usuarios');

const Alerta = sequelize.define('Alerta', {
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
  tipo: {
    type: DataTypes.ENUM(
      'enfermedad',
      'plaga',
      'fenologia',
      'clima',
      'restriccion_aplicacion',
      'ventana_cosecha'
    ),
    allowNull: false
  },
  categoria_requerimiento: {
    type: DataTypes.STRING(30),
    allowNull: true
  },
  severidad: {
    type: DataTypes.ENUM('baja', 'media', 'alta', 'critica'),
    allowNull: false,
    defaultValue: 'media'
  },
  titulo: {
    type: DataTypes.STRING(180),
    allowNull: false
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  recomendacion_bpa: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  variables_climaticas: {
    type: DataTypes.JSON,
    allowNull: true
  },
  origen: {
    type: DataTypes.ENUM('meteo_api', 'motor_reglas', 'manual'),
    defaultValue: 'motor_reglas'
  },
  estado: {
    type: DataTypes.ENUM('activa', 'leida', 'en_atencion', 'resuelta', 'descartada'),
    defaultValue: 'activa'
  },
  leida: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  fecha_deteccion: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  fecha_resolucion: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'alertas',
  timestamps: true
});

Lote.hasMany(Alerta, { foreignKey: 'lote_id', as: 'alertas' });
Alerta.belongsTo(Lote, { foreignKey: 'lote_id', as: 'lote' });

CicloCultivo.hasMany(Alerta, { foreignKey: 'ciclo_cultivo_id', as: 'alertas' });
Alerta.belongsTo(CicloCultivo, { foreignKey: 'ciclo_cultivo_id', as: 'ciclo_cultivo' });

Usuario.hasMany(Alerta, { foreignKey: 'usuario_id', as: 'alertas' });
Alerta.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'usuario' });

module.exports = Alerta;
