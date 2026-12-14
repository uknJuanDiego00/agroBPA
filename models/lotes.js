import mongoose from "mongoose";

const loteSchema = new mongoose.Schema(
  {
    fincaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Finca",
      required: [true, "La finca asociada es obligatoria"],
      index: true,
    },
    codigo: {
      type: String,
      required: [true, "El código o identificador del lote es obligatorio"],
      trim: true,
    },
    nombre: {
      type: String,
      required: [true, "El nombre del lote es obligatorio"],
      trim: true,
    },
    areaM2: {
      type: Number,
      required: [true, "El área en m² es obligatoria"],
      min: [1, "El área debe ser mayor a 0 m²"],
    },
    tipoSuelo: {
      type: String,
      trim: true,
      default: "Franco",
    },
    cultivoActualId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cultivo",
      default: null,
    },
    estado: {
      type: String,
      enum: ["Disponible", "En Preparación", "Sembrado", "En Cosecha", "En Descanso"],
      default: "Disponible",
    },
  },
  {
    timestamps: true,
    versionKey: "__v", // Control de concurrencia optimista (RNF027)
  }
);

loteSchema.index({ fincaId: 1, codigo: 1 }, { unique: true });

loteSchema.methods.toJSON = function () {
  const { _id, ...lote } = this.toObject();
  return { id: _id, ...lote };
};

export default mongoose.model("Lote", loteSchema);
