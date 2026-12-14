import mongoose from "mongoose";

const actividadSchema = new mongoose.Schema(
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
    tipoActividad: {
      type: String,
      required: [true, "El tipo de actividad es obligatorio"],
      enum: ["Riego", "Fertilización", "Control Fitosanitario", "Poda", "Siembra", "Cosecha", "Mantenimiento"],
    },
    descripcion: {
      type: String,
      required: [true, "La descripción de la actividad es obligatoria"],
      trim: true,
    },
    fechaProgramada: {
      type: Date,
      required: [true, "La fecha programada es obligatoria"],
    },
    fechaEjecucion: {
      type: Date,
    },
    responsableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: [true, "El usuario responsable es obligatorio"],
    },
    insumosUtilizados: [
      {
        nombreInsumo: String,
        cantidad: Number,
        unidadMedida: String,
        registroIca: String,
      },
    ],
    estado: {
      type: String,
      enum: ["Programada", "En Ejecución", "Completada", "Cancelada"],
      default: "Programada",
    },
    observaciones: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: "__v", // Control de concurrencia optimista RNF027
  }
);

actividadSchema.methods.toJSON = function () {
  const { _id, ...actividad } = this.toObject();
  return { id: _id, ...actividad };
};

export default mongoose.model("Actividad", actividadSchema);
