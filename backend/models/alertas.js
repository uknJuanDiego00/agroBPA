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
      default: null,
    },
    semilleroId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Semillero",
      default: null,
      index: true,
    },
    cicloCultivoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CicloCultivo",
      default: null,
    },
    tipoAlerta: {
      type: String,
      enum: ["Fitosanitaria", "Climática", "Sensor_IoT", "Mantenimiento_BPA", "Trasplante_Semillero"],
      required: true,
    },
    claveRegla: {
      type: String,
      trim: true,
      default: null,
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
    recomendacionBpa: {
      type: String,
      trim: true,
    },
    metadatos: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    generadaPorUsuarioId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      default: null,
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
    fechaResolucion: {
      type: Date,
      default: null,
    },
    resueltaPor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: "__v",
  }
);

alertaSchema.index({ fincaId: 1, resuelta: 1, createdAt: -1 });
alertaSchema.index(
  { fincaId: 1, semilleroId: 1, tipoAlerta: 1, claveRegla: 1, resuelta: 1 },
  { name: "idx_alerta_semillero_dedup" }
);

alertaSchema.methods.toJSON = function () {
  const { _id, ...alerta } = this.toObject();
  return { id: _id, ...alerta };
};

export default mongoose.model("Alerta", alertaSchema);
