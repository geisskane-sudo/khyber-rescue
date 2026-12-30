/** compass bearing in degrees from a facing (yaw 0 is south, the map's north is −z) */
export const bearing = (yaw: number) => ((180 - yaw * 180 / Math.PI) % 360 + 360) % 360;
export const three = (d: number) => String(Math.round(d) % 360).padStart(3, '0');
