
const mongoose = require("mongoose");

const bitacoraCorreccionSchema = new mongoose.Schema(
  {
    actividadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BitacoraActividad",
      required: true,
      index: true
    },

    usuarioId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: true
    },

    motivo: {
      type: String,
      required: true,
      trim: true
    },

    valoresAnteriores: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },

    valoresCorregidos: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },

    fechaCorreccion: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "bitacora_correcciones"
  }
);

bitacoraCorreccionSchema.index({
  actividadId: 1,
  fechaCorreccion: -1
});

module.exports =
  mongoose.models.BitacoraCorreccion ||
  mongoose.model("BitacoraCorreccion", bitacoraCorreccionSchema);
