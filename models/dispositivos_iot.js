import mongoose from "mongoose";

const dispositivoIoTSchema = new mongoose.Schema(
  {
    fincaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Finca",
      required: [true, "La finca es obligatoria"],
      index: true,
    },
    loteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lote",
      required: [true, "El lote es obligatorio"],
    },
    codigoDispositivo: {
      type: String,
      required: [true, "El código único del dispositivo es obligatorio"],
      unique: true,
      trim: true,
    },
    tipoDispositivo: {
      type: String,
      enum: ["Sensor de Humedad de Suelo", "Sensor de Temperatura y Humedad Ambiental", "Estación Meteorológica", "Sensor de pH", "Actuador de Riego"],
      required: true,
    },
    modelo: {
      type: String,
      trim: true,
    },
    estado: {
      type: String,
      enum: ["Activo", "Inactivo", "En Mantenimiento", "Falla"],
      default: "Activo",
    },
    claveAccesoHash: {
      type: String,
      required: true,
      select: false, // Oculto por seguridad
    },
    ultimaLectura: {
      type: Date,
    },
  },
  {
    timestamps: true,
    versionKey: "__v",
  }
);

export default mongoose.model("DispositivoIoT", dispositivoIoTSchema);
