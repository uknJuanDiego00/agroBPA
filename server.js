const bitacoraRoutes = require(
  "./modules/bitacora/routes/bitacoraRoutes"
);

app.use("/api/bitacora", bitacoraRoutes);
