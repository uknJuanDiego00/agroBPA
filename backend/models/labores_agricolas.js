const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/baseAgroBPA');
const Lote = require('./lotes');
const Usuario = require('./usuarios');
const Actividad = require('./actividades');

const LaborAgricola = sequelize.define('LaborAgricola', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  actividad_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'actividades',
      key: 'id'
    }
  },
  lote_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'lotes',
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
  tipo_labor: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  fecha_ejecucion: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  insumo_utilizado: {
    type: DataTypes.STRING(150),
    allowNull: true
  },
  dosis: {
    type: DataTypes.STRING(80),
    allowNull: true
  },
  observaciones: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  condiciones_climaticas: {
    type: DataTypes.JSON,
    allowNull: true
  },
  cumple_bpa: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'labores_agricolas',
  timestamps: true
});

Actividad.hasMany(LaborAgricola, { foreignKey: 'actividad_id', as: 'labores' });
LaborAgricola.belongsTo(Actividad, { foreignKey: 'actividad_id', as: 'actividad' });

Lote.hasMany(LaborAgricola, { foreignKey: 'lote_id', as: 'labores' });
LaborAgricola.belongsTo(Lote, { foreignKey: 'lote_id', as: 'lote' });

Usuario.hasMany(LaborAgricola, { foreignKey: 'usuario_id', as: 'labores' });
LaborAgricola.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'operario' });

module.exports = LaborAgricola;
