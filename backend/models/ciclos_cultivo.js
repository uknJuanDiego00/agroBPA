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
      index: true,
    },
    tipoPropagacion: {
      type: String,
      enum: {
        values: ["directa", "trasplante"],
        message: "El tipo de propagación debe ser 'directa' o 'trasplante'",
      },
      required: [true, "El tipo de propagación es obligatorio"],
      default: "directa",
    },
    semilleroId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Semillero",
      default: null,
      index: true,
    },
    cantidadPlantas: {
      type: Number,
      min: [1, "La cantidad de plantas debe ser al menos 1"],
    },
    distanciaEntrePlantasM: {
      type: Number,
      min: [0.01, "La distancia entre plantas debe ser mayor a 0"],
    },
    distanciaEntreSurcosM: {
      type: Number,
      min: [0.01, "La distancia entre surcos debe ser mayor a 0"],
    },
    densidadPlantasM2: {
      type: Number,
      min: 0,
    },
    fechaSiembra: {
      type: Date,
      required: [true, "La fecha de siembra es obligatoria"],
    },
    fechaEstimadaCosecha: {
      type: Date,
    },
    estado: {
      type: String,
      enum: ["Planificado", "Activo", "Cosechado", "Cancelado"],
      default: "Activo",
    },
    registradoPor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: true,
      immutable: true,
    },
    fechaRegistro: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  {
    timestamps: true,
    versionKey: "__v",
  }
);

cicloCultivoSchema.index({ fincaId: 1, loteId: 1, estado: 1 });

cicloCultivoSchema.methods.toJSON = function () {
  const { _id, ...ciclo } = this.toObject();
  return { id: _id, ...ciclo };
};

export default mongoose.model("CicloCultivo", cicloCultivoSchema);
