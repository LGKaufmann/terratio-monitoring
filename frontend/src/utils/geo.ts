import {
  point,
  booleanPointInPolygon,
  lineString,
  pointToLineDistance,
  centerOfMass,
  distance,
  bearing,
  destination,
} from "@turf/turf";
import type { Field } from "@/types/fields";
import type { GPSPosition } from "@/hooks/useGeolocation";

export interface FieldDetection {
  status: "no-position" | "inside" | "outside" | "ambiguous";
  field: Field | null;
  candidates: Field[];
}

export function getFieldAtPosition(
  fields: Field[],
  position: GPSPosition | null
): Field | null {
  if (!position) return null;

  const gpsPoint = point([position.longitude, position.latitude]);

  const field = fields.find(f => booleanPointInPolygon(gpsPoint, f.geometry));

  return field ?? null;
}

export function getDistanceToBoundary(
  field: Field,
  position: GPSPosition
): number {
  const gpsPoint = point([position.longitude, position.latitude]);

  const distances = field.geometry.coordinates.map(ring => {
    const boundary = lineString(ring);
    return pointToLineDistance(gpsPoint, boundary, {
      units: "meters",
    });
  });
  return Math.min(...distances);
}

export function getPossibleFields(
  fields: Field[],
  position: GPSPosition
): Field[] {
  const gpsPoint = point([position.longitude, position.latitude]);

  return fields.filter(field => {
    const isInside = booleanPointInPolygon(gpsPoint, field.geometry);

    const distance = getDistanceToBoundary(field, position);

    return isInside || distance <= position.accuracy;
  });
}

export function detectField(
  fields: Field[],
  position: GPSPosition | null
): FieldDetection {
  if (!position) {
    return {
      status: "no-position",
      field: null,
      candidates: [],
    };
  }

  const possibleFields = getPossibleFields(fields, position);

  if (possibleFields.length === 0) {
    return {
      status: "outside",
      field: null,
      candidates: [],
    };
  }

  if (possibleFields.length > 1) {
    return {
      status: "ambiguous",
      field: null,
      candidates: possibleFields,
    };
  }

  const field = getFieldAtPosition(possibleFields, position);

  if (field && getDistanceToBoundary(field, position) > position.accuracy) {
    return {
      status: "inside",
      field,
      candidates: possibleFields,
    };
  }

  return {
    status: "ambiguous",
    field: null,
    candidates: possibleFields,
  };
}

export function relocateFields(
  fields: Field[],
  position: GPSPosition
): Field[] {
  const firstField = fields[0];

  if (!firstField) return [];

  const origin = centerOfMass(firstField.geometry);

  const target = point([position.longitude, position.latitude]);

  return fields.map(field => ({
    ...field,
    geometry: {
      ...field.geometry,
      coordinates: field.geometry.coordinates.map(ring =>
        ring.map(coordinates => {
          const vertex = point(coordinates);

          const meters = distance(origin, vertex, {
            units: "meters",
          });

          const direction = bearing(origin, vertex);

          const movedVertex = destination(target, meters, direction, {
            units: "meters",
          });

          return movedVertex.geometry.coordinates;
        })
      ),
    },
  }));
}
