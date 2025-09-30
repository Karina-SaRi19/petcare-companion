// src/pages/Home.jsx
import React, { useEffect, useState, useRef } from "react";
import { collection, onSnapshot, query, addDoc, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { db } from "../firebase";
import CameraCapture from "../components/CameraCapture";
import Location from "../components/Location";
import Accelerometer from "../components/Acelerador";

export default function Home({ initialData }) {
  const [pets, setPets] = useState(initialData?.pets || []);
  const [showCamera, setShowCamera] = useState(false);
  const [showLocation, setShowLocation] = useState(false);
  const [showAccel, setShowAccel] = useState(false);
  const [newPet, setNewPet] = useState({ 
    name: "", 
    especie: "perro", 
    edad: "", 
    propietario: "", 
    ultimaVacuna: "", 
    notes: "" 
  });
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingActions, setPendingActions] = useState([]);
  const [showOfflineIndicator, setShowOfflineIndicator] = useState(false);
  const notificationIntervalRef = useRef(null);


  useEffect(() => {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isAndroid = /Android/.test(navigator.userAgent);

  if (isIOS) {
    alert(
      "Algunas funcionalidades (notificaciones, cámara y ubicación) pueden no estar disponibles en iOS si la PWA está instalada desde el home screen."
    );
  }

  if (isAndroid) {
    console.log("Estás en Android, algunas funciones funcionan solo en Chrome.");
  }
}, []);


  // Verificar estado de conexión
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // Mostrar notificación de reconexión
      if (Notification.permission === "granted") {
        new Notification("PetCare Companion", {
          body: "¡Conexión restablecida! Sincronizando datos...",
          icon: "/icons/icon-192x192.png"
        });
      }
    };
    
    const handleOffline = () => {
      setIsOnline(false);
      setShowOfflineIndicator(true);
      setTimeout(() => setShowOfflineIndicator(false), 3000);
    };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    // Cargar acciones pendientes del localStorage
    const storedActions = localStorage.getItem('pendingActions');
    if (storedActions) {
      setPendingActions(JSON.parse(storedActions));
    }
    
    // Registrar para sincronización en segundo plano
    if ('serviceWorker' in navigator && 'SyncManager' in window) {
      navigator.serviceWorker.ready.then(registration => {
        registration.sync.register('sync-pets').catch(err => {
          console.error('Error al registrar sync:', err);
        });
      });
    }
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      // Limpiar intervalo de notificaciones al desmontar
      if (notificationIntervalRef.current) {
        clearInterval(notificationIntervalRef.current);
      }
    };
  }, []);

  // Sincronizar cuando vuelve a estar online
  useEffect(() => {
    if (isOnline && pendingActions.length > 0) {
      syncPendingActions();
    }
  }, [isOnline, pendingActions]);

  // Sincronizar acciones pendientes con Firebase
  const syncPendingActions = async () => {
    const actions = [...pendingActions];
    const completedActions = [];

    for (const action of actions) {
      try {
        if (action.type === 'add') {
          await addDoc(collection(db, "pets"), action.data);
        } else if (action.type === 'update') {
          await updateDoc(doc(db, "pets", action.id), action.data);
        } else if (action.type === 'delete') {
          await deleteDoc(doc(db, "pets", action.id));
        }
        completedActions.push(action);
      } catch (error) {
        console.error("Error al sincronizar:", error);
      }
    }

    // Eliminar acciones completadas
    const remainingActions = pendingActions.filter(
      action => !completedActions.some(completed => 
        completed.id === action.id && completed.type === action.type
      )
    );
    
    setPendingActions(remainingActions);
    localStorage.setItem('pendingActions', JSON.stringify(remainingActions));
    
    // Notificar sincronización completada
    if (completedActions.length > 0 && Notification.permission === "granted") {
      new Notification("PetCare Companion", {
        body: `¡Sincronización completada! ${completedActions.length} cambios aplicados.`,
        icon: "/icons/icon-192x192.png"
      });
    }
  };

  useEffect(() => {
    const q = query(collection(db, "pets"));
    const unsub = onSnapshot(q, (snap) => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setPets(items);
      
      // Guardar en localStorage para acceso offline
      localStorage.setItem('pets', JSON.stringify(items));
    }, (err) => {
      console.error("Error snapshot:", err);
      // Si hay error de conexión, cargar datos del localStorage
      const storedPets = localStorage.getItem('pets');
      if (storedPets) {
        setPets(JSON.parse(storedPets));
      }
    });

    return () => unsub();
  }, []);

  // Notificaciones locales (Notification API)
  const askNotificationPermission = async () => {
    if (!("Notification" in window)) {
      alert("Este navegador no soporta notificaciones");
      return;
    }
  
    try {
      // Verificar si ya tenemos permiso
      if (Notification.permission === "granted") {
        // Ya tenemos permiso, enviar notificación de prueba
        sendTestNotification();
      } else if (Notification.permission !== "denied") {
        // Solicitar permiso
        const permission = await Notification.requestPermission();
        
        if (permission === "granted") {
          alert("¡Permiso concedido! Enviando notificación de prueba.");
          sendTestNotification();
        } else {
          alert("Permiso de notificaciones denegado. Por favor, habilítalas en la configuración del navegador.");
        }
      } else {
        alert("Las notificaciones están bloqueadas. Por favor, habilítalas en la configuración del navegador.");
      }
    } catch (error) {
      console.error("Error al solicitar permisos:", error);
      alert("Ocurrió un error al solicitar permisos de notificación: " + error.message);
    }
  };
  
  // Función para enviar una notificación de prueba
  const sendTestNotification = () => {
    try {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then(registration => {
          registration.showNotification("PetCare Companion", {
            body: "¡Las notificaciones están funcionando correctamente!",
            icon: "/icons/icon-192x192.png",
            badge: "/icons/badge-72x72.png",
            vibrate: [200, 100, 200],
            actions: [
              { action: 'explore', title: 'Ver mascotas' },
              { action: 'close', title: 'Cerrar' }
            ]
          }).then(() => {
            console.log("Notificación enviada con éxito");
            // Programar notificaciones periódicas
            startPeriodicNotifications(registration);
          }).catch(err => {
            console.error("Error al mostrar notificación:", err);
            // Fallback a notificación directa
            new Notification("PetCare Companion", {
              body: "¡Las notificaciones están funcionando correctamente!",
              icon: "/icons/icon-192x192.png"
            });
          });
        }).catch(err => {
          console.error("Error al obtener registro de SW:", err);
          // Fallback si no hay SW disponible
          new Notification("PetCare Companion", {
            body: "¡Las notificaciones están funcionando correctamente!",
            icon: "/icons/icon-192x192.png"
          });
        });
      } else {
        // Fallback para navegadores sin soporte de SW
        new Notification("PetCare Companion", {
          body: "¡Las notificaciones están funcionando correctamente!",
          icon: "/icons/icon-192x192.png"
        });
      }
    } catch (error) {
      console.error("Error al enviar notificación:", error);
      alert("Error al enviar notificación: " + error.message);
    }
  };
  
  // Función para iniciar notificaciones periódicas
  const startPeriodicNotifications = (registration) => {
    // Limpiar intervalo existente
    if (notificationIntervalRef.current) {
      clearInterval(notificationIntervalRef.current);
    }
    
    // Crear nuevo intervalo
    const interval = setInterval(() => {
      if (Notification.permission === "granted") {
        const messages = [
          "¿Ya alimentaste a tu mascota hoy?",
          "Recuerda revisar el agua de tu mascota",
          "¿Has sacado a pasear a tu mascota?",
          "Es hora de revisar la salud de tu mascota",
          "¡No olvides jugar con tu mascota!"
        ];
        const randomMessage = messages[Math.floor(Math.random() * messages.length)];
        
        try {
          // Intentar con el Service Worker
          registration.showNotification("PetCare Companion", {
            body: randomMessage,
            icon: "/icons/icon-192x192.png",
            badge: "/icons/badge-72x72.png",
            vibrate: [100, 50, 100]
          }).catch(error => {
            console.error("Error con SW notification:", error);
            // Fallback a notificación directa
            new Notification("PetCare Companion", {
              body: randomMessage,
              icon: "/icons/icon-192x192.png"
            });
          });
        } catch (error) {
          console.error("Error general con notificaciones:", error);
        }
      }
    }, 10000); // Cada 10 segundos
    
    notificationIntervalRef.current = interval;
  };

  // Agregar nueva mascota
  const handleAddPet = async (e) => {
    e.preventDefault();
    
    const petData = {
      ...newPet,
      createdAt: new Date().toISOString(),
    };
    
    if (isOnline) {
      try {
        await addDoc(collection(db, "pets"), petData);
        setNewPet({ 
          name: "", 
          especie: "perro", 
          edad: "", 
          propietario: "", 
          ultimaVacuna: "", 
          notes: "" 
        });
      } catch (error) {
        console.error("Error al agregar mascota:", error);
        alert("Error al guardar: " + error.message);
      }
    } else {
      // Guardar acción para sincronizar después
      const newAction = {
        type: 'add',
        data: petData,
        id: `temp-${Date.now()}`
      };
      
      const updatedActions = [...pendingActions, newAction];
      setPendingActions(updatedActions);
      localStorage.setItem('pendingActions', JSON.stringify(updatedActions));
      
      // Actualizar UI inmediatamente
      setPets([...pets, {...petData, id: newAction.id}]);
      setNewPet({ 
        name: "", 
        especie: "perro", 
        edad: "", 
        propietario: "", 
        ultimaVacuna: "", 
        notes: "" 
      });
      
      // Mostrar notificación de guardado offline
      alert("Mascota guardada en modo offline. Se sincronizará cuando vuelva la conexión.");
    }
  };

  // Eliminar mascota
  const handleDeletePet = async (id) => {
    if (isOnline) {
      try {
        await deleteDoc(doc(db, "pets", id));
      } catch (error) {
        console.error("Error al eliminar:", error);
      }
    } else {
      // Guardar acción para sincronizar después
      const newAction = {
        type: 'delete',
        id: id
      };
      
      const updatedActions = [...pendingActions, newAction];
      setPendingActions(updatedActions);
      localStorage.setItem('pendingActions', JSON.stringify(updatedActions));
      
      // Actualizar UI inmediatamente
      setPets(pets.filter(pet => pet.id !== id));
      
      // Mostrar notificación de eliminación offline
      alert("Mascota eliminada en modo offline. Se sincronizará cuando vuelva la conexión.");
    }
  };

  // Modificar solo la parte del renderizado para usar los nuevos estilos
  // Mantén toda la lógica existente y solo actualiza la parte del return
  return (
    <div className="home-container fade-in">
      <h2>Bienvenido a PetCare</h2>
      
      <div className={`connection-status ${isOnline ? 'online' : 'offline'}`}>
        {isOnline ? 
          <span className="online-status">✅ Conectado</span> : 
          <span className="offline-status">⚠️ Sin conexión - Modo offline</span>
        }
      </div>
  
      <div className="action-buttons slide-up">
        <button onClick={askNotificationPermission}>
          Notificaciones
        </button>
        <button onClick={() => setShowCamera(v => !v)}>
          {showCamera ? "Cerrar cámara" : "Abrir cámara"}
        </button>
        <button onClick={() => setShowLocation(v => !v)}>
          {showLocation ? "Ocultar ubicación" : "Mostrar ubicación"}
        </button>
        <button onClick={() => setShowAccel(v => !v)}>
          {showAccel ? "Ocultar acelerómetro" : "Mostrar acelerómetro"}
        </button>
      </div>
  
      {showCamera && <CameraCapture />}
      {showLocation && <Location />}
      {showAccel && <Accelerometer />}
  
      <div className="add-pet-form slide-up">
        <h3>Agregar nueva mascota</h3>
        <form onSubmit={handleAddPet}>
          <div className="form-group">
            <label>Nombre:</label>
            <input 
              type="text" 
              value={newPet.name} 
              onChange={(e) => setNewPet({...newPet, name: e.target.value})}
              required
              placeholder="Nombre de la mascota"
            />
          </div>
          
          <div className="form-group">
            <label>Especie:</label>
            <select 
              value={newPet.especie} 
              onChange={(e) => setNewPet({...newPet, especie: e.target.value})}
            >
              <option value="perro">Perro</option>
              <option value="gato">Gato</option>
              <option value="ave">Ave</option>
              <option value="otro">Otro</option>
            </select>
          </div>
          
          <div className="form-group">
            <label>Edad:</label>
            <input 
              type="text" 
              value={newPet.edad} 
              onChange={(e) => setNewPet({...newPet, edad: e.target.value})}
              required
              placeholder="Edad de la mascota"
            />
          </div>
          
          <div className="form-group">
            <label>Propietario:</label>
            <input 
              type="text" 
              value={newPet.propietario} 
              onChange={(e) => setNewPet({...newPet, propietario: e.target.value})}
              required
              placeholder="Nombre del propietario"
            />
          </div>
          
          <div className="form-group">
            <label>Última Vacuna:</label>
            <input 
              type="date" 
              value={newPet.ultimaVacuna} 
              onChange={(e) => setNewPet({...newPet, ultimaVacuna: e.target.value})}
            />
          </div>
          
          <div className="form-group">
            <label>Notas:</label>
            <textarea 
              value={newPet.notes} 
              onChange={(e) => setNewPet({...newPet, notes: e.target.value})}
              placeholder="Información adicional, alergias, etc."
            />
          </div>
          
          <button type="submit">Guardar mascota</button>
        </form>
      </div>
  
      <div className="pets-list slide-up">
        <h3>Mis mascotas</h3>
        {pendingActions.length > 0 && !isOnline && (
          <div className="pending-notice">
            Hay {pendingActions.length} cambios pendientes de sincronizar
          </div>
        )}
        
        {pets.length === 0 ? (
          <p>No hay mascotas registradas. ¡Agrega una!</p>
        ) : (
          <ul>
            {pets.map(pet => (
              <li key={pet.id} className="pet-item">
                <div className="pet-info">
                  <h4 data-species={pet.especie || "otro"}>{pet.name}</h4>
                  <p>Especie: {pet.especie}</p>
                  <p>Edad: {pet.edad}</p>
                  <p>Propietario: {pet.propietario}</p>
                  {pet.ultimaVacuna && <p>Última vacuna: {new Date(pet.ultimaVacuna).toLocaleDateString()}</p>}
                  {pet.notes && <p>Notas: {pet.notes}</p>}
                </div>
                <button 
                  onClick={() => handleDeletePet(pet.id)}
                  className="delete-btn"
                >
                  Eliminar
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      
      {showOfflineIndicator && (
        <div className="offline-indicator">
          ⚠️ Modo sin conexión activado
        </div>
      )}
    </div>
  );
}
