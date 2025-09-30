import express from "express";
import path, { dirname, resolve } from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { renderToString } from "react-dom/server";
import React from "react";
import admin from "firebase-admin";
import compression from "compression";
import { ServerStyleSheet } from "styled-components";
import { networkInterfaces } from "os";

// Importar bundle SSR generado por Vite
import { render } from "../dist/server/entry-server.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Firebase Admin
const serviceAccount = JSON.parse(
  fs.readFileSync(path.resolve("./server/serviceAccountKey.json"), "utf-8")
);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const app = express();
const PORT = process.env.PORT || 3000;

app.use(compression());

app.use(
  express.static(resolve(__dirname, "../dist/client"), {
    maxAge: "1y",
    setHeaders: (res, path) => {
      if (path.endsWith(".html")) res.setHeader("Cache-Control", "no-cache");
    },
  })
);

app.use((req, res, next) => {
  const userAgent = req.headers["user-agent"] || "";
  req.isMobile = /mobile|android|iphone|ipad|ipod/i.test(userAgent);
  next();
});

app.get("*", async (req, res) => {
  try {
    let initialData = { pets: [] };
    try {
      const petsSnapshot = await admin.firestore().collection("pets").get();
      initialData.pets = petsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
    } catch (err) {
      console.error("Error al obtener datos:", err);
    }

    const sheet = new ServerStyleSheet();
    // Usar la función render del bundle SSR
    const appHtml = renderToString(sheet.collectStyles(render(req.url, { initialData })));
    const styles = sheet.getStyleTags();

    const indexHtml = fs.readFileSync(
      resolve(__dirname, "../dist/client/index.html"),
      "utf-8"
    );

    const html = indexHtml
      .replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`)
      .replace("</head>", `${styles}</head>`)
      .replace(
        "</body>",
        `<script>window.__INITIAL_DATA__ = ${JSON.stringify(initialData)}</script></body>`
      );

    res.setHeader("Content-Type", "text/html");
    res.send(html);
  } catch (err) {
    console.error("Error en SSR:", err);
    res.status(500).send("Error interno del servidor");
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
  
  // Mostrar la IP local para facilitar el acceso desde otros dispositivos
  const nets = networkInterfaces();
  
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      // Mostrar solo IPv4 y no la interfaz interna
      if (net.family === 'IPv4' && !net.internal) {
        console.log(`Accede desde otros dispositivos usando: http://${net.address}:${PORT}`);
      }
    }
  }
});
