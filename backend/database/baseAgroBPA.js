import mongoose from "mongoose";

/**
 * Validadores nativos de colección MongoDB ($jsonSchema) para garantizar
 * integridad estructural en la base de datos (RNF022) además de Mongoose.
 */
const COLLECTION_VALIDATORS = {
  semilleros: {
    $jsonSchema: {
      bsonType: "object",
      required: [
        "fincaId",
        "cultivoId",
        "codigo",
        "tipoPropagacion",
        "tipoMaterial",
        "cantidadSembrada",
        "cantidadGerminadaAcumulada",
        "cantidadTrasladadaAcumulada",
        "fechaSiembra",
        "duracionEstimadaDias",
        "fechaEstimadaTrasplante",
        "estado",
        "registradoPor",
      ],
      properties: {
        tipoPropagacion: { enum: ["trasplante"] },
        tipoMaterial: { enum: ["semilla", "plantula"] },
        cantidadSembrada: { bsonType: ["int", "long", "double", "decimal"], minimum: 1 },
        cantidadGerminadaAcumulada: { bsonType: ["int", "long", "double", "decimal"], minimum: 0 },
        cantidadTrasladadaAcumulada: { bsonType: ["int", "long", "double", "decimal"], minimum: 0 },
        duracionEstimadaDias: { bsonType: ["int", "long", "double", "decimal"], minimum: 1 },
        estado: {
          enum: [
            "Activo",
            "Germinando",
            "ListoParaTrasplante",
            "TrasplantadoParcial",
            "TrasplantadoTotal",
            "Cancelado",
          ],
        },
      },
    },
  },
  ciclos_cultivo: {
    $jsonSchema: {
      bsonType: "object",
      required: ["fincaId", "loteId", "cultivoId", "fechaSiembra", "tipoPropagacion", "estado"],
      properties: {
        tipoPropagacion: { enum: ["directa", "trasplante"] },
        estado: { enum: ["Planificado", "Activo", "Cosechado", "Cancelado"] },
      },
    },
  },
};

export async function ensureCollectionValidators() {
  const db = mongoose.connection.db;
  if (!db) return;

  const existing = await db.listCollections({}, { nameOnly: true }).toArray();
  const names = new Set(existing.map((c) => c.name));

  for (const [collectionName, validator] of Object.entries(COLLECTION_VALIDATORS)) {
    const applyMod = async () =>
      db.command({
        collMod: collectionName,
        validator,
        validationLevel: "strict",
        validationAction: "error",
      });

    if (!names.has(collectionName)) {
      try {
        await db.createCollection(collectionName, {
          validator,
          validationLevel: "strict",
          validationAction: "error",
        });
      } catch (err) {
        // Mongoose autoCreate puede crear la colección en paralelo tras connect()
        if (err?.code === 48) {
          await applyMod();
        } else {
          throw err;
        }
      }
    } else {
      await applyMod();
    }
  }
}

export async function conectarDB() {
  const cnx = process.env.MONGODB_CNX;
  if (!cnx) {
    throw new Error("La variable de entorno MONGODB_CNX no está definida");
  }

  await mongoose.connect(cnx);
  await ensureCollectionValidators();
  await mongoose.syncIndexes();
  console.log("[MongoDB] Conexión establecida, validadores e índices sincronizados.");
  return mongoose.connection;
}
