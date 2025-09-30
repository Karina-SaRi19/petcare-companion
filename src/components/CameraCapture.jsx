// src/components/CameraCapture.jsx
import React, { useRef, useState, useEffect } from "react";
import { storage } from "../firebase";
import { ref, uploadString, getDownloadURL } from "firebase/storage";

export default function CameraCapture({ onPhotoTaken }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [streamStarted, setStreamStarted] = useState(false);
  const [lastUrl, setLastUrl] = useState(null);
  const [cameraError, setCameraError] = useState(null);

  useEffect(() => {
    startCamera();

    // Limpiar al desmontar
    return () => {
      if (videoRef.current?.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  async function startCamera() {
    if (streamStarted) return;
    setCameraError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: 1280, height: 720 }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setStreamStarted(true);
      }
    } catch (err) {
      console.error("Error de cámara:", err);
      setCameraError("No se pudo iniciar la cámara: " + err.message);
    }
  }

  const takePhoto = async () => {
    if (!streamStarted || !videoRef.current) {
      alert("Por favor inicia la cámara primero");
      return;
    }

    const canvas = canvasRef.current;
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(videoRef.current, 0, 0);

    const dataUrl = canvas.toDataURL("image/png");
    setLastUrl(dataUrl);

    // Subir a Firebase
    try {
      const filename = `pets/${Date.now()}.png`;
      const storageRef = ref(storage, filename);
      await uploadString(storageRef, dataUrl, "data_url");
      const url = await getDownloadURL(storageRef);
      setLastUrl(url);
      if (onPhotoTaken) onPhotoTaken(url);
      alert("¡Foto tomada y subida con éxito!");
    } catch (err) {
      console.error("Error subiendo imagen:", err);
      alert("Error al subir la imagen: " + err.message);
    }
  };

  return (
    <div style={{ marginBottom: 12 }}>
      <h4>Cámara</h4>
      <video
        ref={videoRef}
        style={{ width: "100%", maxWidth: 400, border: "1px solid #ccc" }}
        playsInline
        autoPlay
      />
      {cameraError && <p style={{ color: "red" }}>{cameraError}</p>}
      <div style={{ marginTop: 8 }}>
        <button onClick={startCamera} disabled={streamStarted}>
          {streamStarted ? "Cámara activa" : "Iniciar cámara"}
        </button>
        <button
          onClick={takePhoto}
          style={{ marginLeft: 8, backgroundColor: streamStarted ? "#4caf50" : "#ccc" }}
          disabled={!streamStarted}
        >
          Tomar foto
        </button>
      </div>
      <canvas ref={canvasRef} style={{ display: "none" }} />
      {lastUrl && (
        <div style={{ marginTop: 10 }}>
          <p>Última foto:</p>
          <img src={lastUrl} alt="pet" style={{ maxWidth: 200, border: "1px solid #ddd" }} />
        </div>
      )}
    </div>
  );
}
