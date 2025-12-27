import { useState, useEffect } from 'react'
import { useGeolocation } from './hooks/useGeolocation'
import { useTaximeter } from './hooks/useTaximeter'
import { formatCurrency, formatDuration } from './utils'
import { TaxiConfig, TarifaConfig, Trip } from './types'

function App() {
  const { position, error: geoError, watching, startWatching, stopWatching, speed } = useGeolocation()
  const { isRunning, distance, duration, fichas, fare, config, setConfig, trips, startTrip, endTrip, resetTrip, tarifaActiva } = useTaximeter(position)
  const [showConfig, setShowConfig] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [status, setStatus] = useState<'libre' | 'ocupado' | 'finalizado'>('libre')

  useEffect(() => {
    startWatching()
    return () => stopWatching()
  }, [])

  const handleStart = () => {
    if (!position) {
      alert('Esperando ubicación GPS...')
      return
    }
    startTrip()
    setStatus('ocupado')
  }

  const handleEnd = () => {
    endTrip()
    setStatus('finalizado')
  }

  const handleReset = () => {
    resetTrip()
    setStatus('libre')
  }

  const toggleTarifa = () => {
    if (!isRunning && status === 'libre') {
      setConfig({
        ...config,
        tarifaActiva: config.tarifaActiva === 1 ? 2 : 1,
        tarifaAutomatica: false,
      })
    }
  }

  const getStatusText = () => {
    switch (status) {
      case 'libre': return 'LIBRE'
      case 'ocupado': return 'EN VIAJE'
      case 'finalizado': return 'VIAJE FINALIZADO'
    }
  }

  return (
    <div className="app">
      {/* Header con info */}
      <header>
        <div className="header-left">
          <span className="tarifa-num" onClick={toggleTarifa}>{config.tarifaActiva}</span>
          <span className={`gps-status ${watching ? 'active' : ''}`}>GPS</span>
        </div>
        <div className="header-right">
          <span className="tarifa-name">{tarifaActiva.nombre}</span>
          <span className={`status ${status}`}>{getStatusText()}</span>
        </div>
      </header>

      {/* Display principal - el precio grande */}
      <main>
        <div className="price-display">
          <span className="currency">{config.currency}</span>
          <span className="price">{fare.toFixed(2)}</span>
        </div>

        {/* Stats en grid */}
        <div className="stats-grid">
          <div className="stat">
            <span className="stat-value yellow">{speed.toFixed(1)}</span>
            <span className="stat-label">Km/h</span>
          </div>
          <div className="stat">
            <span className="stat-value yellow">{formatDuration(duration)}</span>
            <span className="stat-label">Tiempo</span>
          </div>
          <div className="stat">
            <span className="stat-value green">{fichas}</span>
            <span className="stat-label">Fichas</span>
          </div>
          <div className="stat">
            <span className="stat-value green">{distance.toFixed(2)}</span>
            <span className="stat-label">Km</span>
          </div>
        </div>

        {/* Controles */}
        <div className="controls">
          {status === 'libre' && (
            <button className="btn-main start" onClick={handleStart} disabled={!watching}>
              ▶ INICIAR
            </button>
          )}
          {status === 'ocupado' && (
            <button className="btn-main stop" onClick={handleEnd}>
              ■ FINALIZAR
            </button>
          )}
          {status === 'finalizado' && (
            <button className="btn-main reset" onClick={handleReset}>
              ↺ NUEVO VIAJE
            </button>
          )}
        </div>

        {/* Botones secundarios */}
        <div className="secondary-buttons">
          <button className="btn-secondary" onClick={() => setShowHistory(true)}>
            📋 Historial
          </button>
          <button className="btn-secondary" onClick={() => setShowConfig(true)}>
            ⚙️ Config
          </button>
        </div>
      </main>

      {geoError && <div className="error-toast">⚠️ {geoError}</div>}

      {showConfig && (
        <ConfigModal config={config} setConfig={setConfig} onClose={() => setShowConfig(false)} />
      )}

      {showHistory && (
        <HistoryModal trips={trips} config={config} onClose={() => setShowHistory(false)} />
      )}
    </div>
  )
}

function ConfigModal({ config, setConfig, onClose }: { 
  config: TaxiConfig
  setConfig: (c: TaxiConfig) => void
  onClose: () => void 
}) {
  const [activeTab, setActiveTab] = useState<1 | 2>(1)
  const [localConfig, setLocalConfig] = useState(config)

  const updateTarifa = (field: keyof TarifaConfig, value: string) => {
    const tarifa = activeTab === 1 ? 'tarifa1' : 'tarifa2'
    const numValue = field === 'nombre' ? value : (parseFloat(value) || 0)
    setLocalConfig({
      ...localConfig,
      [tarifa]: {
        ...localConfig[tarifa],
        [field]: numValue,
      },
    })
  }

  const handleSave = () => {
    setConfig(localConfig)
    onClose()
  }

  const tarifa = activeTab === 1 ? localConfig.tarifa1 : localConfig.tarifa2

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal config-modal" onClick={(e) => e.stopPropagation()}>
        <h2>⚙️ Configuración</h2>
        
        <div className="config-tabs">
          <button className={activeTab === 1 ? 'active' : ''} onClick={() => setActiveTab(1)}>Tarifa 1</button>
          <button className={activeTab === 2 ? 'active' : ''} onClick={() => setActiveTab(2)}>Tarifa 2</button>
        </div>

        <div className="form-group">
          <label>Nombre</label>
          <input value={tarifa.nombre} onChange={(e) => updateTarifa('nombre', e.target.value)} />
        </div>

        <h3>📏 Distancia</h3>
        <div className="form-row">
          <div className="form-group">
            <label>Inicial (m)</label>
            <input type="number" value={tarifa.distanciaInicial} onChange={(e) => updateTarifa('distanciaInicial', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Importe</label>
            <input type="number" value={tarifa.importeInicial} onChange={(e) => updateTarifa('importeInicial', e.target.value)} />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Siguiente (m)</label>
            <input type="number" value={tarifa.distanciaSiguiente} onChange={(e) => updateTarifa('distanciaSiguiente', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Importe</label>
            <input type="number" value={tarifa.importeSiguiente} onChange={(e) => updateTarifa('importeSiguiente', e.target.value)} />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Restante (m)</label>
            <input type="number" value={tarifa.distanciaRestante} onChange={(e) => updateTarifa('distanciaRestante', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Importe</label>
            <input type="number" value={tarifa.importeRestante} onChange={(e) => updateTarifa('importeRestante', e.target.value)} />
          </div>
        </div>

        <h3>⏱️ Tiempo</h3>
        <div className="form-row">
          <div className="form-group">
            <label>Segundos</label>
            <input type="number" value={tarifa.tiempoRestante} onChange={(e) => updateTarifa('tiempoRestante', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Importe</label>
            <input type="number" value={tarifa.importeTiempoRestante} onChange={(e) => updateTarifa('importeTiempoRestante', e.target.value)} />
          </div>
        </div>

        <h3>⚡ Opciones</h3>
        <div className="form-group">
          <label>Modo tiempo</label>
          <select 
            value={localConfig.modoTiempo} 
            onChange={(e) => setLocalConfig({...localConfig, modoTiempo: e.target.value as 'detenido' | 'viaje'})}
          >
            <option value="detenido">Solo detenido</option>
            <option value="viaje">Todo el viaje</option>
          </select>
        </div>

        <div className="form-group checkbox">
          <label>
            <input 
              type="checkbox" 
              checked={localConfig.tarifaAutomatica}
              onChange={(e) => setLocalConfig({...localConfig, tarifaAutomatica: e.target.checked})}
            />
            Cambio automático día/noche
          </label>
        </div>

        <div className="modal-buttons">
          <button onClick={onClose}>Cancelar</button>
          <button className="primary" onClick={handleSave}>Guardar</button>
        </div>
      </div>
    </div>
  )
}

function HistoryModal({ trips, config, onClose }: { 
  trips: Trip[]
  config: TaxiConfig
  onClose: () => void 
}) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>📋 Historial</h2>
        {trips.length === 0 ? (
          <p className="empty">Sin viajes registrados</p>
        ) : (
          <ul className="trip-list">
            {trips.map((trip) => (
              <li key={trip.id} className="trip-item">
                <div className="trip-header">
                  <span className="trip-date">
                    {new Date(trip.startTime).toLocaleDateString('es', { 
                      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' 
                    })}
                  </span>
                  <span className="trip-tarifa">T{trip.tarifa}</span>
                </div>
                <div className="trip-body">
                  <span>{trip.distance.toFixed(2)} km • {trip.fichas} fichas</span>
                  <span className="trip-fare">{formatCurrency(trip.fare, config.currency)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="modal-buttons">
          <button className="primary" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  )
}

export default App
