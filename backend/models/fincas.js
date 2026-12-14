const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/baseAgroBPA');
const Usuario = require('./usuarios');

const Finca = sequelize.define('Finca', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nombre: {
    type: DataTypes.STRING(150),
    allowNull: false
  },
  ubicacion: {
    type: DataTypes.STRING(200),
    allowNull: true
  },
  latitud: {
    type: DataTypes.DECIMAL(10, 7),
    allowNull: false
  },
  longitud: {
    type: DataTypes.DECIMAL(10, 7),
    allowNull: false
  },
  altitud_msnm: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  usuario_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'usuarios',
      key: 'id'
    }
  }
}, {
  tableName: 'fincas',
  timestamps: true
});

Usuario.hasMany(Finca, { foreignKey: 'usuario_id', as: 'fincas' });
Finca.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'propietario' });

module.exports = Finca;
