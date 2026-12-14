import mongoose from "mongoose";

const reporteSchema = new mongoose.Schema(
  {
    fincaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Finca",
      required: [true, "La finca es obligatoria"],
      index: true,
    },
    tipoReporte: {
      type: String,
      enum: ["Trazabilidad_BPA", "Uso_Agroquimicos_ICA", "Labores_Operarios", "Monitoreo_Fitosanitario", "Eficiencia_Riego"],
      required: true,
    },
    titulo: {
      type: String,
      required: true,
      trim: true,
    },
    parametros: {
      fechaInicio: Date,
      fechaFin: Date,
      loteId: { type: mongoose.Schema.Types.ObjectId, ref: "Lote" },
    },
    generadoPor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: true,
    },
    archivoUrl: {
      type: String,
      trim: true,
    },
    formato: {
      type: String,
      enum: ["PDF", "EXCEL", "JSON"],
      default: "PDF",
    },
  },
  {
    timestamps: true,
    versionKey: "__v",
  }
);

export default mongoose.model("Reporte", reporteSchema);
