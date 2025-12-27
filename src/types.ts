export interface Trip {
  id: string
  startTime: Date
  endTime: Date
  distance: number
  fichas: number
  fare: number
  tarifa: 1 | 2
}

export interface TarifaConfig {
  nombre: string                    // "Diurna" o "Nocturna"
  distanciaInicial: number          // Metros para primera ficha (ej: 200)
  importeInicial: number            // Precio primera ficha (ej: 1920)
  distanciaFinInicial: number       // Hasta qué distancia aplica tarifa inicial (ej: 200)
  distanciaSiguiente: number        // Metros por ficha después (ej: 200)
  importeSiguiente: number          // Precio ficha siguiente (ej: 192)
  distanciaFinSiguiente: number     // Hasta dónde aplica (ej: 400, luego "restantes")
  distanciaRestante: number         // Metros por ficha resto del viaje
  importeRestante: number           // Precio ficha resto
  tiempoInicial: number             // Segundos para primera ficha tiempo (ej: 60)
  importeTiempoInicial: number      // Precio primera ficha tiempo
  tiempoRestante: number            // Segundos por ficha resto
  importeTiempoRestante: number     // Precio ficha tiempo resto
}

export interface TaxiConfig {
  tarifa1: TarifaConfig
  tarifa2: TarifaConfig
  tarifaActiva: 1 | 2
  tarifaAutomatica: boolean         // Cambio automático día/noche
  horaInicioDiurna: number          // Hora inicio tarifa 1 (ej: 6)
  horaInicioNocturna: number        // Hora inicio tarifa 2 (ej: 22)
  modoTiempo: 'detenido' | 'viaje'  // Cobrar tiempo solo parado o siempre
  currency: string
}

export interface Position {
  lat: number
  lng: number
}

// Config por defecto basada en la imagen
export const DEFAULT_TARIFA_1: TarifaConfig = {
  nombre: 'Diurna',
  distanciaInicial: 200,
  importeInicial: 1920,
  distanciaFinInicial: 200,
  distanciaSiguiente: 200,
  importeSiguiente: 192,
  distanciaFinSiguiente: 400,
  distanciaRestante: 200,
  importeRestante: 192,
  tiempoInicial: 60,
  importeTiempoInicial: 192,
  tiempoRestante: 60,
  importeTiempoRestante: 192,
}

export const DEFAULT_TARIFA_2: TarifaConfig = {
  nombre: 'Nocturna',
  distanciaInicial: 200,
  importeInicial: 2304,
  distanciaFinInicial: 200,
  distanciaSiguiente: 200,
  importeSiguiente: 230,
  distanciaFinSiguiente: 400,
  distanciaRestante: 200,
  importeRestante: 230,
  tiempoInicial: 60,
  importeTiempoInicial: 230,
  tiempoRestante: 60,
  importeTiempoRestante: 230,
}

export const DEFAULT_CONFIG: TaxiConfig = {
  tarifa1: DEFAULT_TARIFA_1,
  tarifa2: DEFAULT_TARIFA_2,
  tarifaActiva: 1,
  tarifaAutomatica: false,
  horaInicioDiurna: 6,
  horaInicioNocturna: 22,
  modoTiempo: 'detenido',
  currency: '$',
}
