import mongoose from "mongoose";

const lecturaIoTSchema = new mongoose.Schema(
  {
    dispositivoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DispositivoIoT",
      required: [true, "El dispositivo es obligatorio"],
      index: true,
    },
    fincaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Finca",
      required: [true, "La finca es obligatoria"],
      index: true,
    },
    variable: {
      type: String,
      required: true,
      enum: ["temperatura", "humedad_suelo", "humedad_relativa", "ph_suelo", "radiacion_solar", "lluvia"],
    },
    valor: {
      type: Number,
      required: true,
    },
    unidad: {
      type: String,
      required: true,
    },
    fechaHora: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

lecturaIoTSchema.index({ fincaId: 1, fechaHora: -1 });

export default mongoose.model("LecturaIoT", lecturaIoTSchema);
