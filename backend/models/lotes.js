const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/baseAgroBPA');
const Finca = require('./fincas');

const Lote = sequelize.define('Lote', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nombre: {
    type: DataTypes.STRING(120),
    allowNull: false
  },
  area_hectareas: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 1.0
  },
  latitud: {
    type: DataTypes.DECIMAL(10, 7),
    allowNull: true
  },
  longitud: {
    type: DataTypes.DECIMAL(10, 7),
    allowNull: true
  },
  tipo_suelo: {
    type: DataTypes.STRING(80),
    allowNull: true
  },
  estado: {
    type: DataTypes.ENUM('activo', 'en_descanso', 'inactivo'),
    defaultValue: 'activo'
  },
  finca_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'fincas',
      key: 'id'
    }
  }
}, {
  tableName: 'lotes',
  timestamps: true
});

Finca.hasMany(Lote, { foreignKey: 'finca_id', as: 'lotes' });
Lote.belongsTo(Finca, { foreignKey: 'finca_id', as: 'finca' });

module.exports = Lote;
