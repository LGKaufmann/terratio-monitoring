import { readFile } from "node:fs/promises";
import { Field } from "../models";

// Definir interfaces
interface GeoJSONFeature {
  type: "Feature";
  properties: {
    id: number;
    nombre: string;
    cultivo: string;
  };
  geometry: {
    type: "Polygon";
    coordinates: number[][][];
  };
}

interface FieldsGeoJSON {
  type: "FeatureCollection";
  features: GeoJSONFeature[];
}

export async function seedFields() {
  // 1. Leer el archivo GeoJSON
  const content = await readFile("data/lotes.geojson", "utf8");
  // 2. Convertir el contenido a un objeto JavaScript
  const geojson: FieldsGeoJSON = JSON.parse(content);
  // 3. Transformar los datos utilizando map()
  const fields = geojson.features.map(f => {
    return {
      id: f.properties.id,
      name: f.properties.nombre,
      crop: f.properties.cultivo,
      geometry: f.geometry,
      updatedAt: new Date(),
    };
  });
  // 4. Insertar los lotes con bulkCreate()
  await Field.bulkCreate(fields, {
    ignoreDuplicates: true,
    validate: true,
  });
  // 5. Mostrar un mensaje de éxito
  console.log("Datos cargados con exito!");
}
