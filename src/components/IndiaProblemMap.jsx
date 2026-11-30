'use client'

import { useEffect, useRef } from 'react'
import 'leaflet/dist/leaflet.css'
import { useUi } from '@/lib/ui'

const MAP_CENTER = [22.5, 82]
const MAP_ZOOM = 5

export default function IndiaProblemMap({ userLocation }) {
  const { u } = useUi()
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const dotLayerRef = useRef(null)
  const userMarkerRef = useRef(null)
  const userLocationRef = useRef(userLocation)
  userLocationRef.current = userLocation

  const addUserPin = async (L, map, loc) => {
    if (userMarkerRef.current) {
      userMarkerRef.current.remove()
      userMarkerRef.current = null
    }
    if (!loc || loc.lat == null || loc.lng == null) return
    const lat = parseFloat(loc.lat)
    const lng = parseFloat(loc.lng)
    if (isNaN(lat) || isNaN(lng)) return
    // The pin is deliberately placed at an approximate position: we never show
    // the citizen's exact coordinates (privacy) — only a place label.
    const jitter = () => (Math.random() - 0.5) * 0.08
    const shownLat = lat + jitter()
    const shownLng = lng + jitter()
    userMarkerRef.current = L.circleMarker([shownLat, shownLng], {
      radius: 9,
      color: '#1d4ed8',
      weight: 3,
      fillColor: '#3b82f6',
      fillOpacity: 0.95,
    })
      .bindPopup(
        `<strong>${u('mapYou') || 'Your location'}</strong>` +
          `${loc.district ? `<br/>${loc.district}` : ''}${loc.state ? `, ${loc.state}` : ''}`
      )
      .addTo(map)
    map.setView([shownLat, shownLng], 7)
  }

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const L = (await import('leaflet')).default
      if (cancelled || !containerRef.current || mapRef.current) return
      const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView(MAP_CENTER, MAP_ZOOM)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map)
      // Give Leaflet a tick to measure the (possibly just-mounted) container,
      // otherwise tiles can render blank/offset.
      setTimeout(() => { try { map.invalidateSize() } catch {} }, 150)
      mapRef.current = map
      dotLayerRef.current = L.layerGroup().addTo(map)

      try {
        const res = await fetch('/api/grievances')
        const data = await res.json()
        ;(data.grievances || [])
          .filter((g) => g.lat && g.lng)
          .forEach((g) => {
            const lat = parseFloat(g.lat)
            const lng = parseFloat(g.lng)
            if (isNaN(lat) || isNaN(lng)) return
            // Privacy: never pin an exact complaint location. Add a bounded
            // random offset (~±4.5 km) so the dot shows the *area*, not the
            // precise spot, and never reveal coordinates.
            const jitter = () => (Math.random() - 0.5) * 0.08
            L.circleMarker([lat + jitter(), lng + jitter()], {
              radius: 6,
              color: '#dc2626',
              weight: 1,
              fillColor: '#ef4444',
              fillOpacity: 0.75,
            })
              .bindPopup(
                `<strong>${g.category || 'Issue'}</strong><br/>${g.district || ''}${
                  g.state ? ', ' + g.state : ''
                }`
              )
              .addTo(dotLayerRef.current)
          })
      } catch {
        // map data is non-critical
      }

      if (userLocationRef.current) await addUserPin(L, map, userLocationRef.current)
    })()
    return () => {
      cancelled = true
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    let active = true
    ;(async () => {
      const L = (await import('leaflet')).default
      if (!active) return
      const map = mapRef.current
      if (!map) return
      await addUserPin(L, map, userLocation)
    })()
    return () => {
      active = false
    }
  }, [userLocation])

  return (
    <div>
      <div
        ref={containerRef}
        className="h-[420px] w-full overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 dark:border-white/10 dark:bg-neutral-900"
        role="img"
        aria-label={u('mapAria') || 'Map of India showing grievance hotspots'}
      />
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-neutral-500 dark:text-neutral-400">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-full bg-red-500" /> {u('mapDot') || 'Reported issue'}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-full border-2 border-blue-700 bg-blue-500" /> {u('mapYou') || 'Your location'}
        </span>
        <span className="ml-auto">{u('mapCaption')}</span>
      </div>
    </div>
  )
}
