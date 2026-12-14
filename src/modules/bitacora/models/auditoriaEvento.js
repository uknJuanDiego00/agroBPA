
const mongoose = require("mongoose");

const auditoriaEventoSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: true,
      index: true
    },

    accion: {
      type: String,
      enum: [
        "CREAR",
        "CONSULTAR",
        "ACTUALIZAR",
        "CONFIRMAR",
        "CORREGIR",
        "ANULAR"
      ],
      required: true
    },

    entidad: {
      type: String,
      required: true,
      trim: true
    },

    entidadId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },

    descripcion: {
      type: String,
      trim: true,
      default: ""
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },

    fechaEvento: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: false,
    versionKey: false,
    collection: "auditoria_eventos"
  }
);

auditoriaEventoSchema.index({
  entidad: 1,
  entidadId: 1,
  fechaEvento: -1
});

module.exports =
  mongoose.models.AuditoriaEvento ||
  mongoose.model("AuditoriaEvento", auditoriaEventoSchema);
