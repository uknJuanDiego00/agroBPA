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

cultivoSchema.methods.toJSON = function () {
  const { _id, ...cultivo } = this.toObject();
  return { id: _id, ...cultivo };
};

export default mongoose.model("Cultivo", cultivoSchema);
