import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { NO_CHOICE_STATE, type StateMaloiOrNone } from '../../types';
import { makeIcon, makeStarIcon, pinColor } from '../map/markerIcons';
import { MapWrap } from './MiniMap.styled';

/** Fixes grey tiles when the map mounts inside a freshly-opened modal. */
function InvalidateOnMount() {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 0);
    return () => clearTimeout(t);
  }, [map]);
  return null;
}

interface MiniMapProps {
  latitude: number;
  longitude: number;
  followed?: boolean;
  stateMaloi?: StateMaloiOrNone;
  height?: number;
  zoom?: number;
}

export default function MiniMap({
  latitude,
  longitude,
  followed = false,
  stateMaloi,
  height = 220,
  zoom = 15,
}: MiniMapProps) {
  const icon = followed ? makeStarIcon() : makeIcon(pinColor(stateMaloi ?? NO_CHOICE_STATE));
  return (
    <MapWrap $height={height}>
      <MapContainer
        key={`${latitude},${longitude}`}
        center={[latitude, longitude]}
        zoom={zoom}
        scrollWheelZoom={false}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <InvalidateOnMount />
        <Marker position={[latitude, longitude]} icon={icon} />
      </MapContainer>
    </MapWrap>
  );
}
