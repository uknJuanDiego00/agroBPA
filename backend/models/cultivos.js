import mongoose from "mongoose";

const cultivoSchema = new mongoose.Schema(
  {
    nombreComun: {
      type: String,
      required: [true, "El nombre común del cultivo es obligatorio"],
      trim: true,
    },
    nombreCientifico: {
      type: String,
      trim: true,
    },
    variedad: {
      type: String,
      trim: true,
    },
    densidadSiembraRecomendada: {
      type: String,
      trim: true,
    },
    // Parámetros técnicos de catálogo para RQF39, RQF42 y RQF45 (sin valores mágicos)
    distanciaEntrePlantasM: {
      type: Number,
      min: [0.01, "La distancia entre plantas debe ser mayor a 0"],
    },
    distanciaEntreSurcosM: {
      type: Number,
      min: [0.01, "La distancia entre surcos debe ser mayor a 0"],
    },
    porcentajeGerminacion: {
      type: Number,
      min: [1, "El porcentaje de germinación debe ser al menos 1%"],
      max: [100, "El porcentaje de germinación no puede superar 100%"],
    },
    porcentajePerdidaSemillero: {
      type: Number,
      min: [0, "El porcentaje de pérdida no puede ser negativo"],
      max: [99, "El porcentaje de pérdida debe ser menor a 100%"],
    },
    semillasPorGramo: {
      type: Number,
      min: [0.001, "Las semillas por gramo deben ser mayores a 0"],
    },
    pesoMilSemillasG: {
      type: Number,
      min: [0.001, "El peso de mil semillas debe ser mayor a 0"],
    },
    diasSemilleroMin: {
      type: Number,
      min: [1, "Los días mínimos de semillero deben ser al menos 1"],
    },
    diasSemilleroMax: {
      type: Number,
      min: [1, "Los días máximos de semillero deben ser al menos 1"],
    },
    diasSemilleroPromedio: {
      type: Number,
      min: [1, "Los días promedio de semillero deben ser al menos 1"],
    },
    cicloDiasPromedio: {
      type: Number,
      min: 1,
    },
    temperaturaOptima: {
      min: Number,
      max: Number,
    },
    humedadOptima: {
      min: Number,
      max: Number,
    },
    estado: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: "__v",
  }
);

cultivoSchema.pre("validate", function (next) {
  if (
    this.diasSemilleroMin != null &&
    this.diasSemilleroMax != null &&
    this.diasSemilleroMin > this.diasSemilleroMax
  ) {
    this.invalidate("diasSemilleroMin", "diasSemilleroMin no puede ser mayor que diasSemilleroMax");
  }
  next();
});

cultivoSchema.index({ nombreComun: 1, variedad: 1 });
cultivoSchema.index({ estado: 1 });

cultivoSchema.methods.toJSON = function () {
  const { _id, ...cultivo } = this.toObject();
  return { id: _id, ...cultivo };
};

export default mongoose.model("Cultivo", cultivoSchema);
