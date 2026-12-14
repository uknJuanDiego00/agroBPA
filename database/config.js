// Conexión centralizada a MongoDB con Mongoose (RNF003: Autenticación y Privilegios mínimos)
import mongoose from "mongoose";

export const dbConnection = async () => {
  try {
    const cnx = process.env.MONGODB_CNX;
    if (!cnx) {
      throw new Error("La variable de entorno MONGODB_CNX no está definida");
    }

    await mongoose.connect(cnx);
    console.log("[MongoDB] Conexión establecida exitosamente con la base de datos.");
  } catch (error) {
    console.error("[MongoDB] Error al conectar a la base de datos:", error.message);
    throw new Error("Error al iniciar la base de datos");
  }
};
