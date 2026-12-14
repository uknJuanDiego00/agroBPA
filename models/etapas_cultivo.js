import mongoose from "mongoose";

const etapaCultivoSchema = new mongoose.Schema(
  {
    cicloCultivoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CicloCultivo",
      required: [true, "El ciclo de cultivo es obligatorio"],
      index: true,
    },
    fincaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Finca",
      required: [true, "La finca es obligatoria"],
      index: true,
    },
    nombreEtapa: {
      type: String,
      required: [true, "El nombre de la etapa fenológica es obligatorio"],
      trim: true,
    },
    fechaInicio: {
      type: Date,
      required: true,
    },
    fechaFin: {
      type: Date,
    },
    observaciones: {
      type: String,
      trim: true,
    },
    estado: {
      type: String,
      enum: ["Pendiente", "En Curso", "Completada"],
      default: "En Curso",
    },
  },
  {
    timestamps: true,
    versionKey: "__v",
  }
);

export default mongoose.model("EtapaCultivo", etapaCultivoSchema);
