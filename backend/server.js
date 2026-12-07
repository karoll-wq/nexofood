const express = require("express");
const os = require("os");
const mysql = require("mysql2/promise");

const app = express();
const PORT = process.env.PORT || 3000;
const RESTAURANTE = process.env.RESTAURANTE_NOMBRE || "NexoFood";

// Configuración de la base de datos: todo viene de variables de entorno
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "nexofood",
  allowPublicKeyRetrieval: true,
};

let pool;

app.use(express.json());

// CORS básico: permite que el frontend (otro puerto) consulte la API
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// Platos que se cargan solo la primera vez, si la tabla está vacía
const platosIniciales = [
  ["Tamal huilense", "Desayunos", 12000],
  ["Arepa de choclo con queso", "Desayunos", 8000],
  ["Lechona huilense", "Platos fuertes", 22000],
  ["Asado huilense", "Platos fuertes", 26000],
  ["Sancocho de gallina", "Platos fuertes", 20000],
  ["Jugo de lulo", "Bebidas", 6000],
  ["Limonada de coco", "Bebidas", 9000],
  ["Brevas con arequipe", "Postres", 9500],
];

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// MySQL tarda unos segundos en arrancar: se reintenta hasta que responda
async function iniciarBaseDeDatos() {
  const intentos = 30;
  for (let i = 1; i <= intentos; i++) {
    try {
      const { database, ...sinBD } = dbConfig;
      const conexion = await mysql.createConnection(sinBD);
      await conexion.query(`CREATE DATABASE IF NOT EXISTS \`${database}\``);
      await conexion.end();

      pool = mysql.createPool(dbConfig);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS platos (
          id INT AUTO_INCREMENT PRIMARY KEY,
          nombre VARCHAR(100) NOT NULL,
          categoria VARCHAR(50) NOT NULL,
          precio INT NOT NULL
        )
      `);

      const [filas] = await pool.query("SELECT COUNT(*) AS total FROM platos");
      if (filas[0].total === 0) {
        await pool.query(
          "INSERT INTO platos (nombre, categoria, precio) VALUES ?",
          [platosIniciales]
        );
        console.log("Platos iniciales cargados en MySQL");
      }
      console.log(`Conectado a MySQL en ${dbConfig.host}`);
      return;
    } catch (err) {
      console.log(`MySQL no está listo (intento ${i}/${intentos}): ${err.code || err.message}`);
      await esperar(2000);
    }
  }
  throw new Error("No se pudo conectar a MySQL");
}

app.get("/api/health", (req, res) => {
  res.json({
    estado: "ok",
    servicio: "nexofood-api",
    restaurante: RESTAURANTE,
    almacenamiento: `mysql (${dbConfig.host})`,
    contenedor: os.hostname(),
  });
});

app.get("/api/platos", async (req, res) => {
  try {
    const [platos] = await pool.query(
      "SELECT id, nombre, categoria, precio FROM platos ORDER BY id"
    );
    res.json(platos);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "No se pudo leer la base de datos." });
  }
});

app.post("/api/platos", async (req, res) => {
  const { nombre, categoria, precio } = req.body || {};
  if (!nombre || !categoria || !(Number(precio) > 0)) {
    return res.status(400).json({ error: "Escribe nombre, categoría y un precio mayor que 0." });
  }
  try {
    const nuevo = {
      nombre: String(nombre).trim(),
      categoria: String(categoria),
      precio: Number(precio),
    };
    const [resultado] = await pool.query(
      "INSERT INTO platos (nombre, categoria, precio) VALUES (?, ?, ?)",
      [nuevo.nombre, nuevo.categoria, nuevo.precio]
    );
    res.status(201).json({ id: resultado.insertId, ...nuevo });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "No se pudo guardar en la base de datos." });
  }
});

// Primero se prepara la base de datos y luego se abre el puerto
// 0.0.0.0 = escuchar en todas las interfaces (obligatorio dentro de un contenedor)
iniciarBaseDeDatos()
  .then(() => {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`${RESTAURANTE}: API escuchando en el puerto ${PORT}`);
    });
  })
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  });