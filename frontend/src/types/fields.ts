export interface Field {
  id: number;
  name: string;
  crop: string;
  geometry: {
    type: "Polygon";
    coordinates: number[][][];
  };
  updatedAt: string;
}
