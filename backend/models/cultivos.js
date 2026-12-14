const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/baseAgroBPA');

const Cultivo = sequelize.define('Cultivo', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nombre: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  variedad: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  dias_ciclo: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 120
  },
  temp_min_optima: {
    type: DataTypes.FLOAT,
    defaultValue: 15
  },
  temp_max_optima: {
    type: DataTypes.FLOAT,
    defaultValue: 28
  },
  humedad_min_optima: {
    type: DataTypes.FLOAT,
    defaultValue: 55
  },
  humedad_max_optima: {
    type: DataTypes.FLOAT,
    defaultValue: 80
  }
}, {
  tableName: 'cultivos',
  timestamps: true
});

module.exports = Cultivo;
