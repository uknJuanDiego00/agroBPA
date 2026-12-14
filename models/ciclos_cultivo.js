import mongoose from "mongoose";

const cicloCultivoSchema = new mongoose.Schema(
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
      index: true,
    },
    cultivoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cultivo",
      required: [true, "El cultivo es obligatorio"],
    },
    fechaSiembra: {
      type: Date,
      required: [true, "La fecha de siembra es obligatoria"],
    },
    fechaEstimadaCosecha: {
      type: Date,
    },
    densidadPlantasM2: {
      type: Number,
      min: 0,
    },
    estado: {
      type: String,
      enum: ["Planificado", "Activo", "Cosechado", "Cancelado"],
      default: "Activo",
    },
  },
  {
    timestamps: true,
    versionKey: "__v",
  }
);

export default mongoose.model("CicloCultivo", cicloCultivoSchema);
