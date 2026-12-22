"use client";

import { MapContainer, GeoJSON, Circle, CircleMarker, useMap } from "react-leaflet";
import { geoJSON, type LatLngBounds } from "leaflet";
import type { FeatureCollection, Polygon } from "geojson";
import type { Field } from "@/types/fields";
import "leaflet/dist/leaflet.css";
import type { GPSPosition } from "@/hooks/useGeolocation";

interface FieldMapProps {
  fields: Field[];
  position: GPSPosition | null;
  selectedFieldId: number | null;
  onSelect: (id: number) => void;
}

function MapControls({ bounds, position }: { bounds: LatLngBounds; position: GPSPosition | null }) {
  const map = useMap();

  return (
    <div className="leaflet-bottom leaflet-right">
      <div className="leaflet-control flex gap-1 rounded-lg bg-white p-1">
        <button onClick={() => map.fitBounds(bounds, { padding: [16, 16] })}>Ver lotes</button>
        <button disabled={!position} onClick={() => {
          if (position) map.setView([position.latitude, position.longitude], 15);
        }}>Ver ubicación</button>
      </div>
    </div>
  );
}

export default function FieldMap({ fields, position, selectedFieldId, onSelect }: FieldMapProps) {
  const collection: FeatureCollection<Polygon, { id: number }> = {
    type: "FeatureCollection",
    features: fields.map(field => ({
      type: "Feature",
      properties: { id: field.id },
      geometry: field.geometry,
    })),
  };

  const bounds = geoJSON(collection).getBounds();

  return (
    <MapContainer bounds={bounds} boundsOptions={{ padding: [16, 16] }} className="map-frame">
      <GeoJSON
        data={collection}
        style={feature => ({
          color: feature?.properties.id === selectedFieldId ? "#0f515a" : "#27844f",
          weight: feature?.properties.id === selectedFieldId ? 4 : 2,
          fillOpacity: 0.26,
        })}
        onEachFeature={(feature, layer) => {
          layer.on("click", () => onSelect(feature.properties.id));
        }}
      />
      {position && (
        <>
          <Circle
            center={[position.latitude, position.longitude]}
            radius={position.accuracy}
            interactive={false}
          />
          <CircleMarker
            center={[position.latitude, position.longitude]}
            radius={7}
            interactive={false}
          />
        </>
      )}
      <MapControls bounds={bounds} position={position} />
    </MapContainer>
  );
}
