import mongoose from "mongoose";

const laborAgricolaSchema = new mongoose.Schema(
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
    actividadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Actividad",
    },
    operarioId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: [true, "El operario es obligatorio"],
    },
    laborRealizada: {
      type: String,
      required: [true, "La labor realizada es obligatoria"],
      trim: true,
    },
    horasTrabajadas: {
      type: Number,
      min: [0.1, "Las horas trabajadas deben ser mayores a 0"],
      required: true,
    },
    fechaLabor: {
      type: Date,
      default: Date.now,
    },
    condicionesClimaticas: {
      type: String,
      trim: true,
    },
    estado: {
      type: String,
      enum: ["En Proceso", "Finalizada", "Validada"],
      default: "Finalizada",
    },
  },
  {
    timestamps: true,
    versionKey: "__v",
  }
);

export default mongoose.model("LaborAgricola", laborAgricolaSchema);
