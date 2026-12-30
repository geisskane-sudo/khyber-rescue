// The eye of the man you are: his view, through the naked eye or a glass, and a second one for his own hands.
import { mat4, perspective, lookAt, multiply } from '../core/math';
export const FOV = 1.02;
export class Eye {
  ex = 0; ey = 0; ez = 0; yaw = 0; pitch = 0; fov = FOV; view = mat4(); proj = mat4(); vp = mat4(); handVP = mat4(); private hp = mat4();
  set(x: number, y: number, z: number, yaw: number, pitch: number, mag: number, aspect: number) {
    this.ex = x; this.ey = y; this.ez = z; this.yaw = yaw; this.pitch = pitch; this.fov = 2 * Math.atan(Math.tan(FOV / 2) / mag);
    const c = Math.cos(pitch); lookAt(this.view, x, y, z, x + Math.sin(yaw) * c, y + Math.sin(pitch), z + Math.cos(yaw) * c);
    perspective(this.proj, this.fov, aspect, mag > 3 ? 1 : 0.12, 5000); multiply(this.vp, this.proj, this.view);
    perspective(this.hp, 0.95, aspect, 0.02, 8); multiply(this.handVP, this.hp, this.view);
  }
}
