import mongoose from "mongoose";

const monitoreoFitosanitarioSchema = new mongoose.Schema(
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
    tecnicoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: [true, "El evaluador técnico es obligatorio"],
    },
    tipoMonitoreo: {
      type: String,
      enum: ["Plaga", "Enfermedad", "Maleza", "Deficiencia Nutricional"],
      required: true,
    },
    nombreAgente: {
      type: String,
      required: [true, "El nombre del agente causal o plaga es obligatorio"],
      trim: true,
    },
    incidenciaPorcentaje: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },
    severidad: {
      type: String,
      enum: ["Baja", "Media", "Alta", "Crítica"],
      default: "Baja",
    },
    umbralEconomicoSuperado: {
      type: Boolean,
      default: false,
    },
    recomendacionTecnica: {
      type: String,
      trim: true,
    },
    fechaMonitoreo: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: "__v",
  }
);

export default mongoose.model("MonitoreoFitosanitario", monitoreoFitosanitarioSchema);
