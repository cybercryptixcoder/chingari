// Player car physics: a simple bicycle model with tyre grip, a four-speed
// column-shift gearbox for the engine note, soft Ambassador suspension
// (body roll and pitch you can feel), and collisions with kerbs,
// buildings, poles and traffic.
import * as THREE from 'three';
import { clamp, lerp } from './util.js';
import { CAR_DIMS, WHEEL_R } from './ambassador.js';
import { FOOT } from './street.js';

const GEARS = [0, 3.6, 2.1, 1.4, 1.0];   // ratios; top speed about 130 km/h
export class Drive {
  constructor(car) {
    this.car = car; this.pos = car.position; this.heading = 0; // 0 = facing -z
    this.v = 0; this.vy = 0; this.steer = 0; this.yawRate = 0; this.lat = 0;
    this.gear = 1; this.rpm = 800; this.roll = 0; this.pitch = 0; this.rollV = 0; this.pitchV = 0;
    this.bump = 0; this.wheelSpin = 0; this.brakeOn = false; this.reverse = false; this.hit = 0;
  }
  update(dt, input, world) {
    const maxV = 36; // m/s
    // steering: slower at speed, self-centring
    const target = input.steer * (0.55 / (1 + Math.abs(this.v) * 0.06));
    this.steer = lerp(this.steer, target, 1 - Math.exp(-dt * 7));
    // engine / brakes
    let acc = 0;
    if (input.throttle > 0) {
      if (this.v < -0.3) acc = 9 * input.throttle; // braking out of reverse
      else { const g = GEARS[this.gear]; acc = 3.4 * input.throttle * (g / 3.6) ** 0.55 * (1 - this.v / maxV); }
    }
    if (input.brake > 0) {
      if (this.v > 0.4) acc -= 9 * input.brake; else acc -= 3.0 * input.brake * (1 + this.v / 8); // reverse
    }
    if (input.handbrake) acc -= Math.sign(this.v) * 6;
    acc -= this.v * 0.012 + Math.sign(this.v) * 0.12 + this.v * Math.abs(this.v) * 0.0009; // rolling + air drag
    const vPrev = this.v; this.v += acc * dt;
    if (input.throttle === 0 && input.brake === 0 && Math.abs(this.v) < 0.15) this.v = 0;
    if (vPrev > 0.4 && this.v < 0 && input.brake > 0 && input.throttle === 0) this.v = 0;
    this.v = clamp(this.v, -6, maxV);
    // gearbox for sound + gentle shifts
    const wheelRpm = Math.abs(this.v) / (2 * Math.PI * WHEEL_R) * 60 * 4.1;
    this.rpm = Math.max(800, wheelRpm * GEARS[this.gear]);
    if (this.rpm > 4300 && this.gear < 4) this.gear++;
    if (this.rpm < 1600 && this.gear > 1) this.gear--;
    // yaw from the bicycle model, with grip loss under the handbrake
    const wb = CAR_DIMS.rearAxle - CAR_DIMS.frontAxle;
    const grip = input.handbrake ? 0.45 : 1;
    const targetYaw = this.v * Math.tan(this.steer) / wb;
    this.yawRate = lerp(this.yawRate, targetYaw, 1 - Math.exp(-dt * 8 * grip));
    this.heading += this.yawRate * dt;
    // lateral slip that decays (a touch of drift)
    this.lat += (targetYaw - this.yawRate) * this.v * dt * 0.6;
    this.lat *= Math.exp(-dt * (input.handbrake ? 1.2 : 6));
    const fx = -Math.sin(this.heading), fz = -Math.cos(this.heading);
    this.pos.x += (fx * this.v + fz * this.lat * -1 * 0) * dt + Math.cos(this.heading) * this.lat * dt;
    this.pos.z += fz * this.v * dt - Math.sin(this.heading) * this.lat * dt;
    // collisions: kerbs bump you up, buildings stop you
    this.collide(world, dt);
    // suspension: springs driven by acceleration and cornering
    const latAcc = this.v * this.yawRate;
    const rollT = clamp(-latAcc * 0.012, -0.07, 0.07), pitchT = clamp((this.v - vPrev) / dt * 0.006, -0.05, 0.05);
    this.rollV += ((rollT - this.roll) * 60 - this.rollV * 7) * dt; this.roll += this.rollV * dt;
    this.pitchV += ((pitchT - this.pitch) * 70 - this.pitchV * 8) * dt; this.pitch += this.pitchV * dt;
    // road texture: tiny vibration that grows with speed
    this.bump = (Math.sin(this.pos.z * 3.1) * 0.4 + Math.sin(this.pos.z * 7.7 + 1) * 0.3) * Math.min(1, Math.abs(this.v) / 15) * 0.004;
    this.apply(dt);
  }
  collide(world, dt) {
    const p = this.pos, half = 0.82, len = CAR_DIMS.length / 2;
    if (world.walls) { this.collideWalls(world.walls); }
    // footpath: allowed but you climb the kerb
    const onFoot = !world.walls && Math.abs(p.x) > FOOT.inner - 0.2;
    const ty = onFoot ? FOOT.h : 0; this.vy = lerp(this.vy, ty, 1 - Math.exp(-dt * 14)); p.y = this.vy;
    if (onFoot && Math.abs(this.v) > 12) this.v *= Math.exp(-dt * 0.4);
    // building line
    const lim = world.walls ? 1e9 : FOOT.outer - half - 0.1, J = world.junction;
    if (J && Math.abs(p.x) > lim - 0.5 && p.z < J.zA - 0.3 && p.z > J.zB + 0.3) {
      // turning into a cross street: its walls are the junction's edges, a building closes the far end
      const zMax = J.zA - half - 0.05, zMin = J.zB + half + 0.05, xMax = FOOT.outer + J.depth - 0.6 - len;
      if (Math.abs(p.x) > lim + 0.3 && (p.z > zMax || p.z < zMin)) { p.z = clamp(p.z, zMin, zMax); this.v *= 0.6; this.hit = 1; }
      if (Math.abs(p.x) > xMax) { p.x = Math.sign(p.x) * xMax; this.v *= 0.5; this.hit = 1; }
    } else if (Math.abs(p.x) > lim) { p.x = Math.sign(p.x) * lim; this.v *= 0.6; this.hit = 1; }
    this.lastX = p.x;
    // poles and vehicles: circles along the car's length
    const fx = -Math.sin(this.heading), fz = -Math.cos(this.heading);
    for (const c of world.obstacles) {
      for (const o of [-1.4, 0, 1.4]) {
        const cx = p.x + fx * o, cz = p.z + fz * o, dx = cx - c.x, dz = cz - c.z, rr = c.r + half;
        const d2 = dx * dx + dz * dz;
        if (d2 < rr * rr && d2 > 1e-6) {
          const d = Math.sqrt(d2), push = (rr - d);
          p.x += dx / d * push; p.z += dz / d * push;
          const dot = (fx * dx + fz * dz) / d; // hitting it head-on?
          if (dot * this.v < 0) { this.v *= 0.55; this.hit = 1; if (c.onHit) c.onHit(this.v); }
        }
      }
    }
    this.hit *= Math.exp(-dt * 4);
  }
  // real-city buildings: push the car's three body circles out of every wall segment
  collideWalls(walls) {
    const p = this.pos, half = 0.82, fx = -Math.sin(this.heading), fz = -Math.cos(this.heading);
    for (const o of [-1.45, 0, 1.45]) for (const w of walls) {
      const cx = p.x + fx * o, cz = p.z + fz * o, dx = w[2] - w[0], dz = w[3] - w[1], L2 = dx * dx + dz * dz || 1e-9;
      const t = clamp(((cx - w[0]) * dx + (cz - w[1]) * dz) / L2, 0, 1), qx = w[0] + dx * t, qz = w[1] + dz * t;
      const ex = cx - qx, ez = cz - qz, d = Math.hypot(ex, ez);
      if (d < half && d > 1e-6) {
        p.x += ex / d * (half - d); p.z += ez / d * (half - d);
        if ((fx * ex + fz * ez) / d * this.v < -0.3) { this.v *= 0.55; this.hit = 1; }
      }
    }
  }
  apply(dt) {
    const { body, wheels } = this.car.userData;
    this.car.rotation.y = this.heading;
    body.rotation.z = this.roll; body.rotation.x = -this.pitch; body.position.y = this.bump;
    this.wheelSpin += this.v / WHEEL_R * dt;
    for (const w of wheels) {
      w.wheel.rotation.x = -this.wheelSpin * (w.side < 0 ? -1 : 1) * (w.side < 0 ? -1 : 1);
      if (w.front) w.pivot.rotation.y = this.steer;
    }
  }
  get speedKmh() { return Math.abs(this.v) * 3.6; }
}

// Chase camera on a spring, plus a driver's-seat view (right-hand drive)
export class ChaseCam {
  constructor(cam) { this.cam = cam; this.mode = 0; this.pos = new THREE.Vector3(); this.look = new THREE.Vector3(); this.init = false; }
  update(dt, d) {
    const h = d.heading, fx = -Math.sin(h), fz = -Math.cos(h), p = d.pos;
    let want, look;
    const speedK = Math.min(1, Math.abs(d.v) / 30);
    if (this.mode === 0) {
      const back = 5.9 + speedK * 1.4, up = 1.95 + speedK * 0.25; // low and close, the way driving games frame the road
      want = new THREE.Vector3(p.x - fx * back, p.y + up, p.z - fz * back);
      look = new THREE.Vector3(p.x + fx * 10, p.y + 1.25, p.z + fz * 10);
    } else if (this.mode === 1) { // driver's seat: right-hand drive
      const rx = Math.cos(h), rz = -Math.sin(h);
      want = new THREE.Vector3(p.x + rx * 0.36 + fx * 0.3, p.y + 1.32, p.z + rz * 0.36 + fz * 0.3);
      look = new THREE.Vector3(want.x + fx * 10, want.y - 0.15, want.z + fz * 10);
    } else if (this.mode === 3) { // high view for screenshots (?cam=3)
      want = new THREE.Vector3(p.x - fx * 45, p.y + 38, p.z - fz * 45);
      look = new THREE.Vector3(p.x + fx * 25, p.y, p.z + fz * 25);
    } else if (this.mode === 4) { // looking up at the sky from the road (?cam=4, for checking clouds)
      want = new THREE.Vector3(p.x - fx * 6, p.y + 2, p.z - fz * 6);
      look = new THREE.Vector3(p.x + fx * 30, p.y + 22, p.z + fz * 30);
    } else { // low bonnet view
      want = new THREE.Vector3(p.x + fx * 0.6, p.y + 1.18, p.z + fz * 0.6);
      look = new THREE.Vector3(p.x + fx * 12, p.y + 1.0, p.z + fz * 12);
    }
    if (this.mode === 0 && this.walls) { // keep the chase camera out of the buildings: pull it in front of any wall between it and the car
      let best = 1;
      for (const w of this.walls) {
        const ax = w[0], az = w[1], bx = w[2], bz = w[3], rx = want.x - p.x, rz = want.z - p.z, sx = bx - ax, sz = bz - az;
        const den = rx * sz - rz * sx; if (Math.abs(den) < 1e-6) continue;
        const t = ((ax - p.x) * sz - (az - p.z) * sx) / den, u = ((ax - p.x) * rz - (az - p.z) * rx) / den;
        if (t > 0 && t < best && u >= 0 && u <= 1) best = t;
      }
      if (best < 1) { const len = Math.hypot(want.x - p.x, want.z - p.z), f = Math.max(0.15, (best * len - 0.6) / len); want.x = p.x + (want.x - p.x) * f; want.z = p.z + (want.z - p.z) * f; want.y += (1 - f) * 1.5; }
    }
    const k = this.mode === 0 ? 1 - Math.exp(-dt * 5) : 1;
    if (!this.init) { this.pos.copy(want); this.look.copy(look); this.init = true; }
    this.pos.lerp(want, k); this.look.lerp(look, this.mode === 0 ? 1 - Math.exp(-dt * 8) : 1);
    this.cam.position.copy(this.pos);
    if (d.hit > 0.05) this.cam.position.y += (Math.random() - 0.5) * d.hit * 0.08;
    this.cam.lookAt(this.look);
    this.cam.fov = lerp(this.cam.fov, (this.mode === 0 ? 52 : 62) + speedK * 12, 1 - Math.exp(-dt * 2)); this.cam.updateProjectionMatrix();
  }
}
