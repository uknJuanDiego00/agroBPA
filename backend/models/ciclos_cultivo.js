const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/baseAgroBPA');
const Lote = require('./lotes');
const Cultivo = require('./cultivos');

const CicloCultivo = sequelize.define('CicloCultivo', {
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
  cultivo_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'cultivos',
      key: 'id'
    }
  },
  fecha_siembra: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  fecha_estimada_cosecha: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  etapa_fenologica_actual: {
    type: DataTypes.STRING(80),
    defaultValue: 'germinacion'
  },
  estado: {
    type: DataTypes.ENUM('activo', 'cosechado', 'cancelado'),
    defaultValue: 'activo'
  }
}, {
  tableName: 'ciclos_cultivo',
  timestamps: true
});

Lote.hasMany(CicloCultivo, { foreignKey: 'lote_id', as: 'ciclos' });
CicloCultivo.belongsTo(Lote, { foreignKey: 'lote_id', as: 'lote' });

Cultivo.hasMany(CicloCultivo, { foreignKey: 'cultivo_id', as: 'ciclos' });
CicloCultivo.belongsTo(Cultivo, { foreignKey: 'cultivo_id', as: 'cultivo' });

module.exports = CicloCultivo;
