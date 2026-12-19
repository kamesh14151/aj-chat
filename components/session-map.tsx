'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface SessionMapProps {
  city?: string;
  region?: string;
  country?: string;
  ipAddress?: string;
}

export function SessionMap({ city, region, country, ipAddress }: SessionMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    // Initialize map
    if (!mapInstanceRef.current) {
      const map = L.map(mapRef.current, {
        zoomControl: false,
        dragging: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        touchZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    // Geocode the location
    const geocodeLocation = async () => {
      try {
        const query = city || region || country || 'World';
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`
        );
        const data = await response.json();

        if (data && data[0]) {
          const { lat, lon } = data[0];
          const latitude = parseFloat(lat);
          const longitude = parseFloat(lon);

          // Set view, then recalculate size: the map often mounts while
          // its dialog is still animating, which offsets the tiles.
          mapInstanceRef.current?.setView([latitude, longitude], city ? 10 : 6);
          requestAnimationFrame(() => mapInstanceRef.current?.invalidateSize());
          setTimeout(() => mapInstanceRef.current?.invalidateSize(), 350);

          // Add marker
          const customIcon = L.divIcon({
            className: 'custom-marker',
            html: `<div style="
              width: 24px;
              height: 24px;
              background: #3b82f6;
              border: 3px solid white;
              border-radius: 50%;
              box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            "></div>`,
            iconSize: [24, 24],
            iconAnchor: [12, 12],
          });

          L.marker([latitude, longitude], { icon: customIcon }).addTo(mapInstanceRef.current!);
        }
      } catch (error) {
        console.error('Geocoding error:', error);
        // Default to world view
        mapInstanceRef.current?.setView([0, 0], 2);
      }
    };

    geocodeLocation();

    return () => {
      // Cleanup on unmount
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [city, region, country]);

  return (
    <div 
      ref={mapRef} 
      className="relative isolate z-0 w-full h-full rounded-lg overflow-hidden [&_.leaflet-pane]:!z-[1] [&_.leaflet-top]:!z-[2] [&_.leaflet-bottom]:!z-[2]"
      style={{ minHeight: '200px' }}
    />
  );
}
