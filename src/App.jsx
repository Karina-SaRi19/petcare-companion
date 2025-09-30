import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Splash from "./pages/Splash";
import Home from "./pages/Home";
import "./styles/splash.css";
import "./styles/home.css";

export default function App({ url, initialData }) {
  const [loading, setLoading] = useState(true);
  const isServer = typeof window === "undefined";

  useEffect(() => {
    if (!isServer) {
      // Aumentamos el tiempo del splash a 3.5 segundos
      const t = setTimeout(() => setLoading(false), 3500);
      return () => clearTimeout(t);
    }
  }, [isServer]);

  if (isServer) {
    // SSR: solo renderizamos Home directamente, StaticRouter se usa en entry-server.js
    return <Home initialData={initialData} />;
  }

  // Cliente: Splash o Home
  return (
    <BrowserRouter>
      <Routes>
        {loading ? (
          <Route path="*" element={<Splash />} />
        ) : (
          <Route path="*" element={<Home initialData={initialData} />} />
        )}
      </Routes>
    </BrowserRouter>
  );
}
