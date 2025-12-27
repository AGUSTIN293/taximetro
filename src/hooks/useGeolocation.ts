import { useState, useEffect, useCallback } from 'react'
import { Position } from '../types'

export function useGeolocation() {
  const [position, setPosition] = useState<Position | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [watching, setWatching] = useState(false)
  const [watchId, setWatchId] = useState<number | null>(null)
  const [speed, setSpeed] = useState(0)

  const startWatching = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocalización no soportada')
      return
    }

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        setPosition({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        })
        // Velocidad en km/h (viene en m/s)
        setSpeed(pos.coords.speed ? pos.coords.speed * 3.6 : 0)
        setError(null)
      },
      (err) => {
        setError(err.message)
      },
      {
        enableHighAccuracy: true,
        maximumAge: 1000,
        timeout: 5000,
      }
    )

    setWatchId(id)
    setWatching(true)
  }, [])

  const stopWatching = useCallback(() => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId)
      setWatchId(null)
      setWatching(false)
    }
  }, [watchId])

  useEffect(() => {
    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId)
      }
    }
  }, [watchId])

  return { position, error, watching, startWatching, stopWatching, speed }
}
