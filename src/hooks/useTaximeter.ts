import { useState, useEffect, useCallback, useRef } from 'react'
import { Position, Trip, TaxiConfig, TarifaConfig, DEFAULT_CONFIG } from '../types'
import { calculateDistance, generateId } from '../utils'

export function useTaximeter(currentPosition: Position | null) {
  const [isRunning, setIsRunning] = useState(false)
  const [distance, setDistance] = useState(0)
  const [duration, setDuration] = useState(0)
  const [fare, setFare] = useState(0)
  const [fichas, setFichas] = useState(0)
  const [config, setConfig] = useState<TaxiConfig>(() => {
    const saved = localStorage.getItem('taxi-config-v2')
    return saved ? JSON.parse(saved) : DEFAULT_CONFIG
  })
  const [trips, setTrips] = useState<Trip[]>(() => {
    const saved = localStorage.getItem('taxi-trips')
    return saved ? JSON.parse(saved) : []
  })

  const lastPosition = useRef<Position | null>(null)
  const startTime = useRef<Date | null>(null)
  const timerRef = useRef<number | null>(null)
  
  // Acumuladores
  const metrosRecorridos = useRef(0)
  const segundosAcumulados = useRef(0)
  const lastSpeed = useRef(0)
  const fichasDistancia = useRef(0)
  const fichasTiempo = useRef(0)
  const fareRef = useRef(0)

  // Obtener tarifa activa
  const getTarifaActiva = useCallback((): TarifaConfig => {
    if (config.tarifaAutomatica) {
      const hora = new Date().getHours()
      if (hora >= config.horaInicioDiurna && hora < config.horaInicioNocturna) {
        return config.tarifa1
      }
      return config.tarifa2
    }
    return config.tarifaActiva === 1 ? config.tarifa1 : config.tarifa2
  }, [config])

  // Calcular importe por distancia según tramo
  const calcularFichaDistancia = useCallback((metrosTotales: number, tarifa: TarifaConfig): number => {
    if (metrosTotales <= tarifa.distanciaFinInicial) {
      return tarifa.importeInicial
    } else if (metrosTotales <= tarifa.distanciaFinSiguiente) {
      return tarifa.importeSiguiente
    }
    return tarifa.importeRestante
  }, [])

  // Obtener metros necesarios para siguiente ficha
  const getMetrosPorFicha = useCallback((metrosTotales: number, tarifa: TarifaConfig): number => {
    if (metrosTotales <= tarifa.distanciaFinInicial) {
      return tarifa.distanciaInicial
    } else if (metrosTotales <= tarifa.distanciaFinSiguiente) {
      return tarifa.distanciaSiguiente
    }
    return tarifa.distanciaRestante
  }, [])

  const startTrip = useCallback(() => {
    const tarifa = getTarifaActiva()
    
    setIsRunning(true)
    setDistance(0)
    setDuration(0)
    setFichas(0)
    setFare(tarifa.importeInicial) // Bajada de bandera = primera ficha
    
    metrosRecorridos.current = 0
    segundosAcumulados.current = 0
    fichasDistancia.current = 1 // Primera ficha (bajada de bandera)
    fichasTiempo.current = 0
    fareRef.current = tarifa.importeInicial
    lastPosition.current = currentPosition
    startTime.current = new Date()

    timerRef.current = window.setInterval(() => {
      setDuration((d) => d + 1)
      
      const tarifaActual = getTarifaActiva()
      const debeContarTiempo = config.modoTiempo === 'viaje' || lastSpeed.current < 10
      
      if (debeContarTiempo) {
        segundosAcumulados.current += 1
        
        const segundosPorFicha = fichasTiempo.current === 0 
          ? tarifaActual.tiempoInicial 
          : tarifaActual.tiempoRestante
        
        if (segundosAcumulados.current >= segundosPorFicha) {
          const importeTiempo = fichasTiempo.current === 0
            ? tarifaActual.importeTiempoInicial
            : tarifaActual.importeTiempoRestante
          
          fareRef.current += importeTiempo
          fichasTiempo.current += 1
          segundosAcumulados.current = 0
          
          setFare(fareRef.current)
          setFichas(fichasDistancia.current + fichasTiempo.current)
        }
      }
    }, 1000)
  }, [currentPosition, config.modoTiempo, getTarifaActiva])

  const endTrip = useCallback(() => {
    setIsRunning(false)
    
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }

    if (startTime.current) {
      const trip: Trip = {
        id: generateId(),
        startTime: startTime.current,
        endTime: new Date(),
        distance,
        fichas: fichasDistancia.current + fichasTiempo.current,
        fare: fareRef.current,
        tarifa: config.tarifaActiva,
      }
      
      const newTrips = [trip, ...trips].slice(0, 50)
      setTrips(newTrips)
      localStorage.setItem('taxi-trips', JSON.stringify(newTrips))
    }
  }, [distance, config.tarifaActiva, trips])

  const resetTrip = useCallback(() => {
    setDistance(0)
    setDuration(0)
    setFichas(0)
    setFare(0)
    metrosRecorridos.current = 0
    segundosAcumulados.current = 0
    fichasDistancia.current = 0
    fichasTiempo.current = 0
    fareRef.current = 0
    lastPosition.current = null
    startTime.current = null
  }, [])

  const updateConfig = useCallback((newConfig: TaxiConfig) => {
    setConfig(newConfig)
    localStorage.setItem('taxi-config-v2', JSON.stringify(newConfig))
  }, [])

  // Actualizar distancia y fichas
  useEffect(() => {
    if (isRunning && currentPosition && lastPosition.current) {
      const deltaKm = calculateDistance(lastPosition.current, currentPosition)
      const deltaMetros = deltaKm * 1000
      
      if (deltaMetros > 3) {
        lastSpeed.current = deltaKm * 3600
        
        if (lastSpeed.current >= 10) {
          segundosAcumulados.current = 0
        }
        
        setDistance((d) => d + deltaKm)
        metrosRecorridos.current += deltaMetros
        
        const tarifa = getTarifaActiva()
        const metrosPorFicha = getMetrosPorFicha(metrosRecorridos.current, tarifa)
        
        // Calcular si cayó una ficha por distancia
        const metrosDesdeUltimaFicha = metrosRecorridos.current % metrosPorFicha
        const fichasNuevas = Math.floor(deltaMetros / metrosPorFicha)
        
        if (fichasNuevas > 0 || metrosDesdeUltimaFicha < deltaMetros) {
          const fichasAAgregar = Math.max(1, fichasNuevas)
          for (let i = 0; i < fichasAAgregar; i++) {
            const importeFicha = calcularFichaDistancia(metrosRecorridos.current, tarifa)
            fareRef.current += importeFicha
            fichasDistancia.current += 1
          }
          setFare(fareRef.current)
          setFichas(fichasDistancia.current + fichasTiempo.current)
        }
        
        lastPosition.current = currentPosition
      }
    }
  }, [currentPosition, isRunning, getTarifaActiva, getMetrosPorFicha, calcularFichaDistancia])

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [])

  return {
    isRunning,
    distance,
    duration,
    fichas,
    fare,
    config,
    setConfig: updateConfig,
    trips,
    startTrip,
    endTrip,
    resetTrip,
    tarifaActiva: getTarifaActiva(),
  }
}
