// src/components/Accelerometer.jsx
import React, { useEffect, useState } from "react";

export default function Accelerador(){
  const [acc, setAcc] = useState({ x:0,y:0,z:0 });

  useEffect(() => {
    function handler(e){
      const a = e.acceleration || e.accelerationIncludingGravity;
      if (a) setAcc({ x: a.x || 0, y: a.y || 0, z: a.z || 0 });
    }
    window.addEventListener("devicemotion", handler);
    return () => window.removeEventListener("devicemotion", handler);
  }, []);

  return (
    <div style={{ marginBottom: 12 }}>
      <h4>Acelerómetro</h4>
      <p>x: {acc.x.toFixed(2)} y: {acc.y.toFixed(2)} z: {acc.z.toFixed(2)}</p>
    </div>
  );
}
