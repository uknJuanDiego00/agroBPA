import mongoose from "mongoose";

const finanzaSchema = new mongoose.Schema(
  {
    fincaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Finca",
      required: [true, "La finca es obligatoria"],
      index: true,
    },
    tipoMovimiento: {
      type: String,
      enum: ["Ingreso", "Egreso"],
      required: true,
    },
    categoria: {
      type: String,
      enum: ["Insumos", "Mano de Obra", "Maquinaria", "Venta Cosecha", "Certificación ICA", "Servicios", "Otros"],
      required: true,
    },
    monto: {
      type: Number,
      required: [true, "El monto es obligatorio"],
      min: [0, "El monto no puede ser negativo"],
    },
    concepto: {
      type: String,
      required: [true, "El concepto es obligatorio"],
      trim: true,
    },
    fecha: {
      type: Date,
      default: Date.now,
    },
    registradoPor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: true,
    },
    soporteFactura: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: "__v",
  }
);

export default mongoose.model("Finanza", finanzaSchema);
