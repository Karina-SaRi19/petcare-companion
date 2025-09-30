// src/components/Location.jsx
import React, { useEffect, useState } from "react";

export default function Location(){
  const [pos, setPos] = useState(null);
  const [err, setErr] = useState(null);
  const [permissionStatus, setPermissionStatus] = useState("checking");

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setErr("Geolocalización no soportada en este navegador");
      setPermissionStatus("unsupported");
      return;
    }

    // Verificar el estado del permiso
    checkPermission();

    // Intentar obtener la ubicación
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setPos(p.coords);
        setPermissionStatus("granted");
        setErr(null);
      },
      (e) => {
        console.error("Error de geolocalización:", e);
        setErr(e.message);
        
        if (e.code === e.PERMISSION_DENIED) {
          setPermissionStatus("denied");
        } else if (e.code === e.POSITION_UNAVAILABLE) {
          setPermissionStatus("unavailable");
        } else if (e.code === e.TIMEOUT) {
          setPermissionStatus("timeout");
        }
      },
      { 
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
    
    return () => navigator.geolocation.clearWatch(id);
  }, []);

  // Función para verificar el estado del permiso
  const checkPermission = async () => {
    try {
      // En navegadores modernos podemos verificar el estado del permiso
      if (navigator.permissions && navigator.permissions.query) {
        const result = await navigator.permissions.query({ name: 'geolocation' });
        setPermissionStatus(result.state);
        
        // Escuchar cambios en el permiso
        result.addEventListener('change', () => {
          setPermissionStatus(result.state);
        });
      }
    } catch (error) {
      console.error("Error al verificar permisos:", error);
    }
  };

  // Función para solicitar permiso explícitamente
  const requestPermission = () => {
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPos(p.coords);
        setPermissionStatus("granted");
        setErr(null);
      },
      (e) => {
        console.error("Error al solicitar permiso:", e);
        setErr(e.message);
        setPermissionStatus("denied");
        alert("Error al obtener ubicación: " + e.message);
      },
      { enableHighAccuracy: true }
    );
  };

  return (
    <div style={{ marginBottom: 12 }}>
      <h4>Ubicación</h4>
      
      {permissionStatus === "denied" && (
        <div>
          <p style={{ color: "red" }}>Permiso de ubicación denegado. Por favor, habilítalo en la configuración del navegador.</p>
          <button onClick={requestPermission}>Solicitar permiso nuevamente</button>
        </div>
      )}
      
      {permissionStatus === "prompt" && (
        <div>
          <p>Se requiere permiso para acceder a tu ubicación.</p>
          <button onClick={requestPermission}>Permitir acceso a ubicación</button>
        </div>
      )}
      
      {err && <p style={{ color: "red" }}>Error: {err}</p>}
      
      {pos ? (
        <div>
          <p>Lat: {pos.latitude.toFixed(6)}, Lon: {pos.longitude.toFixed(6)}</p>
          <p>Precisión: {pos.accuracy.toFixed(1)} metros</p>
        </div>
      ) : (
        permissionStatus === "granted" && <p>Obteniendo ubicación…</p>
      )}
    </div>
  );
}
