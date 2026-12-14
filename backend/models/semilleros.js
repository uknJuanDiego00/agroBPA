import mongoose from "mongoose";

const eventoGerminacionSchema = new mongoose.Schema(
  {
    cantidadGerminada: {
      type: Number,
      required: [true, "La cantidad germinada es obligatoria"],
      min: [1, "La cantidad germinada debe ser al menos 1"],
      validate: {
        validator: Number.isInteger,
        message: "La cantidad germinada debe ser un número entero",
      },
    },
    porcentajeAcumulado: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    fecha: {
      type: Date,
      required: [true, "La fecha de germinación es obligatoria"],
    },
    observaciones: {
      type: String,
      trim: true,
      maxlength: 400,
    },
    usuarioId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: [true, "El usuario que registra la germinación es obligatorio"],
      immutable: true,
    },
    registradoEn: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  { _id: true }
);

const eventoTrasladoSchema = new mongoose.Schema(
  {
    loteDestinoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lote",
      required: [true, "El lote destino es obligatorio"],
      immutable: true,
    },
    cicloCultivoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CicloCultivo",
      required: [true, "El ciclo de cultivo asociado es obligatorio"],
      immutable: true,
    },
    cantidadTrasladada: {
      type: Number,
      required: [true, "La cantidad trasladada es obligatoria"],
      min: [1, "La cantidad trasladada debe ser al menos 1"],
      validate: {
        validator: Number.isInteger,
        message: "La cantidad trasladada debe ser un número entero",
      },
    },
    fechaTraslado: {
      type: Date,
      required: [true, "La fecha de traslado es obligatoria"],
      immutable: true,
    },
    observaciones: {
      type: String,
      trim: true,
      maxlength: 400,
    },
    usuarioId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: [true, "El usuario que registra el traslado es obligatorio"],
      immutable: true,
    },
    registradoEn: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  { _id: true }
);

const semilleroSchema = new mongoose.Schema(
  {
    fincaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Finca",
      required: [true, "La finca es obligatoria"],
      index: true,
    },
    loteDestinoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lote",
      default: null,
      index: true,
    },
    cultivoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cultivo",
      required: [true, "El cultivo del catálogo es obligatorio"],
      index: true,
    },
    codigo: {
      type: String,
      required: [true, "El código del semillero es obligatorio"],
      trim: true,
      maxlength: 60,
    },
    tipoPropagacion: {
      type: String,
      enum: {
        values: ["trasplante"],
        message: "Solo la propagación por 'trasplante' puede crear un semillero",
      },
      required: [true, "El tipo de propagación es obligatorio"],
      default: "trasplante",
      immutable: true,
    },
    tipoMaterial: {
      type: String,
      enum: {
        values: ["semilla", "plantula"],
        message: "El tipo de material debe ser 'semilla' o 'plantula'",
      },
      required: [true, "El tipo de material es obligatorio"],
    },
    cantidadSembrada: {
      type: Number,
      required: [true, "La cantidad sembrada es obligatoria"],
      min: [1, "La cantidad sembrada debe ser al menos 1"],
      validate: {
        validator: Number.isInteger,
        message: "La cantidad sembrada debe ser un número entero",
      },
      immutable: true,
    },
    cantidadGerminadaAcumulada: {
      type: Number,
      required: true,
      default: 0,
      min: [0, "La cantidad germinada acumulada no puede ser negativa"],
      validate: {
        validator: Number.isInteger,
        message: "La cantidad germinada acumulada debe ser un número entero",
      },
    },
    cantidadTrasladadaAcumulada: {
      type: Number,
      required: true,
      default: 0,
      min: [0, "La cantidad trasladada acumulada no puede ser negativa"],
      validate: {
        validator: Number.isInteger,
        message: "La cantidad trasladada acumulada debe ser un número entero",
      },
    },
    fechaSiembra: {
      type: Date,
      required: [true, "La fecha de siembra en semillero es obligatoria"],
      immutable: true,
    },
    duracionEstimadaDias: {
      type: Number,
      required: [true, "La duración estimada del semillero es obligatoria"],
      min: [1, "La duración estimada debe ser al menos 1 día"],
      validate: {
        validator: Number.isInteger,
        message: "La duración estimada en días debe ser un número entero",
      },
    },
    fechaMinimaTrasplante: {
      type: Date,
      default: null,
    },
    fechaEstimadaTrasplante: {
      type: Date,
      required: [true, "La fecha estimada de trasplante es obligatoria"],
    },
    fechaLimiteTrasplante: {
      type: Date,
      default: null,
    },
    parametrosCalculo: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    estado: {
      type: String,
      enum: [
        "Activo",
        "Germinando",
        "ListoParaTrasplante",
        "TrasplantadoParcial",
        "TrasplantadoTotal",
        "Cancelado",
      ],
      default: "Activo",
    },
    observaciones: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    registradoPor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: [true, "El usuario registrador es obligatorio"],
      immutable: true,
    },
    fechaRegistro: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
    historialGerminacion: {
      type: [eventoGerminacionSchema],
      default: [],
    },
    historialTraslados: {
      type: [eventoTrasladoSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: "__v",
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

semilleroSchema.virtual("cantidadDisponibleTraslado").get(function () {
  return Math.max(0, (this.cantidadGerminadaAcumulada || 0) - (this.cantidadTrasladadaAcumulada || 0));
});

// Garantía de invariantes de dominio y no sobrescritura de historial (RNF006)
semilleroSchema.pre("validate", function (next) {
  if (this.cantidadGerminadaAcumulada > this.cantidadSembrada) {
    this.invalidate(
      "cantidadGerminadaAcumulada",
      "No se puede germinar más de la cantidad sembrada en el semillero"
    );
  }
  if (this.cantidadTrasladadaAcumulada > this.cantidadGerminadaAcumulada) {
    this.invalidate(
      "cantidadTrasladadaAcumulada",
      "No se puede trasladar a campo más de la cantidad germinada"
    );
  }
  next();
});

// Índices para consultas críticas y unicidad por finca (RNF022)
semilleroSchema.index({ fincaId: 1, codigo: 1 }, { unique: true });
semilleroSchema.index({ fincaId: 1, estado: 1, fechaEstimadaTrasplante: 1 });
semilleroSchema.index({ fincaId: 1, cultivoId: 1 });

semilleroSchema.methods.toJSON = function () {
  const obj = this.toObject({ virtuals: true });
  const { _id, ...rest } = obj;
  return { id: _id, ...rest };
};

export default mongoose.model("Semillero", semilleroSchema);
