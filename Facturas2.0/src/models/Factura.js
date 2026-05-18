const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Factura = sequelize.define('Factura', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  driveFileId: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false
  },
  nombreArchivo: {
    type: DataTypes.STRING
  },
  proveedor: {
    type: DataTypes.STRING
  },
  numeroFactura: {
    type: DataTypes.STRING
  },
  fecha: {
    type: DataTypes.DATEONLY
  },
  subtotal: {
    type: DataTypes.FLOAT
  },
  impuestos: {
    type: DataTypes.FLOAT
  },
  total: {
    type: DataTypes.FLOAT
  },
  status: {
    type: DataTypes.ENUM('PENDING', 'PROCESSED', 'ERROR'),
    defaultValue: 'PENDING'
  },
  rawResponse: {
    type: DataTypes.TEXT
  }
}, {
  timestamps: true
});

module.exports = Factura;
