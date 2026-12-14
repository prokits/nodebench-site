import type { Size } from "./estimate";

export class StlError extends Error {}

/** Reads binary or ASCII STL into a flat list of triangle vertices: x, y, z for 3 corners per triangle. */
export function parseStl(buffer: ArrayBuffer): Float32Array {
  const view = new DataView(buffer);

  // Check the binary layout first: some exporters write binary files whose header starts with "solid".
  if (buffer.byteLength >= 84) {
    const count = view.getUint32(80, true);
    if (count > 0 && 84 + count * 50 === buffer.byteLength) {
      const positions = new Float32Array(count * 9);
      for (let t = 0; t < count; t++) {
        const offset = 84 + t * 50 + 12; // skip the stored normal
        for (let i = 0; i < 9; i++) positions[t * 9 + i] = view.getFloat32(offset + i * 4, true);
      }
      return positions;
    }
  }

  const text = new TextDecoder().decode(buffer);
  if (/^\s*solid/.test(text)) {
    const values: number[] = [];
    const vertex = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g;
    for (let match = vertex.exec(text); match; match = vertex.exec(text)) {
      values.push(Number(match[1]), Number(match[2]), Number(match[3]));
    }
    if (values.length >= 9 && values.length % 9 === 0 && values.every(Number.isFinite)) {
      return Float32Array.from(values);
    }
  }

  throw new StlError("This file isn't a readable STL. Export it from your CAD app as STL and try again.");
}

export type Measurements = {
  triangleCount: number;
  volume: number;
  area: number;
  size: Size;
  // False when the mesh has holes or flipped faces, so the volume can't be trusted.
  solid: boolean;
};

/** Measures in the file's own units. Scale the results to convert. */
export function measureMesh(positions: Float32Array): Measurements {
  const triangleCount = positions.length / 9;
  // Measure relative to the first vertex, which keeps precision for models placed far from the origin.
  const [ox, oy, oz] = positions;
  let volume = 0;
  let area = 0;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];

  for (let i = 0; i < positions.length; i += 9) {
    const ax = positions[i] - ox, ay = positions[i + 1] - oy, az = positions[i + 2] - oz;
    const bx = positions[i + 3] - ox, by = positions[i + 4] - oy, bz = positions[i + 5] - oz;
    const cx = positions[i + 6] - ox, cy = positions[i + 7] - oy, cz = positions[i + 8] - oz;

    volume += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;

    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    area += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;

    for (let v = 0; v < 9; v += 3) {
      for (let axis = 0; axis < 3; axis++) {
        const value = positions[i + v + axis];
        if (value < min[axis]) min[axis] = value;
        if (value > max[axis]) max[axis] = value;
      }
    }
  }

  const size = { x: max[0] - min[0], y: max[1] - min[1], z: max[2] - min[2] };
  volume = Math.abs(volume);
  const boxVolume = size.x * size.y * size.z;

  return { triangleCount, volume, area, size, solid: volume > 0 && volume <= boxVolume * 1.001 };
}
