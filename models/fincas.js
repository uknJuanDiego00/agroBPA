import mongoose from "mongoose";

const fincaSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, "El nombre de la finca es obligatorio"],
      trim: true,
      maxlength: 100,
    },
    ubicacion: {
      departamento: { type: String, required: true, trim: true },
      municipio: { type: String, required: true, trim: true },
      vereda: { type: String, trim: true },
      coordenadas: {
        latitud: { type: Number },
        longitud: { type: Number },
      },
    },
    codigoIca: {
      type: String,
      trim: true,
      index: true,
    },
    areaTotalM2: {
      type: Number,
      required: [true, "El área total en m² es obligatoria"],
      min: [1, "El área debe ser mayor a 0 m²"],
    },
    productorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: [true, "El productor responsable de la finca es obligatorio"],
      index: true,
    },
    usuariosAsignados: [
      {
        usuarioId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Usuario",
        },
        rolEnFinca: {
          type: String,
          enum: ["Productor", "Operario", "Técnico"],
        },
        fechaAsignacion: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    estado: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: "__v", // Control de concurrencia optimista RNF027
  }
);

fincaSchema.methods.toJSON = function () {
  const { _id, ...finca } = this.toObject();
  return { id: _id, ...finca };
};

export default mongoose.model("Finca", fincaSchema);
