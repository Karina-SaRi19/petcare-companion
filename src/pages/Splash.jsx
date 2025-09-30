// src/pages/Splash.jsx
import React, { useEffect, useState } from "react";

export default function Splash() {
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [showTip, setShowTip] = useState(false);
  const [currentTip, setCurrentTip] = useState(0);
  
  const tips = [
    "¿Sabías que los perros pueden entender hasta 250 palabras?",
    "Los gatos pasan el 70% de sus vidas durmiendo",
    "Recuerda programar las vacunas de tu mascota cada 6 meses",
    "Un paseo diario mejora la salud física y mental de tu mascota"
  ];
  
  useEffect(() => {
    // Progreso de carga más lento
    const interval = setInterval(() => {
      setLoadingProgress(prev => {
        const newProgress = prev + 2;
        return newProgress > 100 ? 100 : newProgress;
      });
    }, 70);
    
    // Mostrar tips después de un segundo
    setTimeout(() => {
      setShowTip(true);
    }, 1000);
    
    // Cambiar tip cada 2 segundos
    const tipInterval = setInterval(() => {
      setCurrentTip(prev => (prev + 1) % tips.length);
    }, 2000);
    
    return () => {
      clearInterval(interval);
      clearInterval(tipInterval);
    };
  }, []);
  
  return (
    <div className="splash-container">
      <div className="splash-pet-container">
        <div className="splash-logo">🐾</div>
        <div className="pet-icons">
          <span className="pet-icon dog">🐶</span>
          <span className="pet-icon cat">🐱</span>
          <span className="pet-icon bird">🦜</span>
        </div>
      </div>
      
      <h1>PetCare Companion</h1>
      <p className="splash-tagline">Cuidando de tus mascotas, siempre contigo</p>
      
      <div className="loading-container">
        <div 
          className="loading-bar" 
          style={{ width: `${loadingProgress}%` }}
        ></div>
      </div>
      
      <p className="loading-text">Cargando... {loadingProgress}%</p>
      
      {showTip && (
        <div className="tip-container">
          <p className="tip-text">{tips[currentTip]}</p>
        </div>
      )}
    </div>
  );
}
