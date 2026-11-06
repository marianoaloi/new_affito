import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { NO_CHOICE_STATE, type MapListingDTO } from '../../types';
import ListingPopup from './ListingPopup';
import { makeIcon, makeStarIcon, pinColor } from './markerIcons';

const myLocationIcon = L.divIcon({
  html: '🫵',
  className: 'my-location-icon',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

/**
 * Applies a commanded view, but only when it actually differs from what the
 * user is currently looking at. Primitive deps (not a [lat, lng] array, which
 * is a new identity on every parent render) plus this guard are what keep the
 * map from snapping back to the province center while working on a listing.
 */
function MapCenterController({ lat, lng, zoom }: { lat: number; lng: number; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    const current = map.getCenter();
    const samePosition =
      Math.abs(current.lat - lat) < 1e-6 && Math.abs(current.lng - lng) < 1e-6;
    if (samePosition && map.getZoom() === zoom) return;
    map.setView([lat, lng], zoom);
  }, [lat, lng, zoom, map]);
  return null;
}

/** Reports the viewport after every pan/zoom so it can be persisted. */
function MapViewTracker({ onViewChange }: { onViewChange: MapViewProps['onViewChange'] }) {
  const report = (e: L.LeafletEvent) => {
    const map = e.target as L.Map;
    const center = map.getCenter();
    onViewChange?.(center.lat, center.lng, map.getZoom());
  };
  useMapEvents({ moveend: report, zoomend: report });
  return null;
}

interface MapViewProps {
  listings: MapListingDTO[];
  center: [number, number];
  zoom: number;
  myLocation: GeolocationCoordinates | null;
  onOpenDetail: (id: number) => void;
  onEditDescription: (id: number, description: string) => void;
  /** Called on pan/zoom end with the live viewport. */
  onViewChange?: (lat: number, lng: number, zoom: number) => void;
}

export default function MapView({
  listings,
  center,
  zoom,
  myLocation,
  onOpenDetail,
  onEditDescription,
  onViewChange,
}: MapViewProps) {
  return (
    <MapContainer center={center} zoom={zoom} className="map-container">
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <MapCenterController lat={center[0]} lng={center[1]} zoom={zoom} />
      <MapViewTracker onViewChange={onViewChange} />
      {listings.map((listing) => {
        const { latitude, longitude } = listing.location;
        if (latitude == null || longitude == null) return null;
        return (
          <Marker
            key={listing.id}
            icon={
              listing.followed === true
                ? makeStarIcon()
                : makeIcon(pinColor(listing.stateMaloi ?? NO_CHOICE_STATE))
            }
            position={[latitude, longitude]}
          >
            <Popup maxWidth={400}>
              <ListingPopup
                listing={listing}
                onClose={() => {}}
                onOpenDetail={onOpenDetail}
                onEditDescription={onEditDescription}
              />
            </Popup>
          </Marker>
        );
      })}
      {myLocation && (
        <Marker position={[myLocation.latitude, myLocation.longitude]} icon={myLocationIcon} />
      )}
    </MapContainer>
  );
}
