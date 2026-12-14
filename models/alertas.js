import mongoose from "mongoose";

const alertaSchema = new mongoose.Schema(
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
    },
    tipoAlerta: {
      type: String,
      enum: ["Fitosanitaria", "Climática", "Sensor_IoT", "Mantenimiento_BPA"],
      required: true,
    },
    severidad: {
      type: String,
      enum: ["Informativa", "Advertencia", "Crítica"],
      default: "Advertencia",
    },
    titulo: {
      type: String,
      required: true,
      trim: true,
    },
    mensaje: {
      type: String,
      required: true,
      trim: true,
    },
    leidaPor: [
      {
        usuarioId: { type: mongoose.Schema.Types.ObjectId, ref: "Usuario" },
        fechaLectura: { type: Date, default: Date.now },
      },
    ],
    resuelta: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: "__v",
  }
);

export default mongoose.model("Alerta", alertaSchema);
