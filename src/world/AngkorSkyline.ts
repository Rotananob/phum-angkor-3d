import * as THREE from 'three';
import { GameContext } from '../core/Context';

export function buildAngkorSkyline(ctx: GameContext): void {
  const group = new THREE.Group();
  group.name = 'AngkorSkyline';

  // Distance of the skyline
  const DISTANCE = 400;
  
  // Base silhouette color
  const silMat = new THREE.MeshLambertMaterial({ 
    color: 0x1c2b3e, 
    fog: true // ensure it fades into the distance
  });

  // Main central tower
  const t1Base = new THREE.Mesh(new THREE.CylinderGeometry(8, 12, 40, 8), silMat);
  t1Base.position.set(0, 20, 0);
  const t1Top = new THREE.Mesh(new THREE.ConeGeometry(8, 30, 8), silMat);
  t1Top.position.set(0, 55, 0);

  // Surrounding 4 towers (classic quincunx)
  const offsets = [
    [-30, -10], [30, -10],
    [-45, 10], [45, 10]
  ];

  offsets.forEach(([ox, oz], i) => {
    const scale = i < 2 ? 0.7 : 0.5; // Front towers larger than back towers, or vice versa
    
    const base = new THREE.Mesh(new THREE.CylinderGeometry(8 * scale, 12 * scale, 40 * scale, 8), silMat);
    base.position.set(ox, 20 * scale, oz);
    
    const top = new THREE.Mesh(new THREE.ConeGeometry(8 * scale, 30 * scale, 8), silMat);
    top.position.set(ox, 40 * scale + (15 * scale), oz);

    group.add(base, top);
  });

  // The long galleries
  const gallery = new THREE.Mesh(new THREE.BoxGeometry(160, 15, 10), silMat);
  gallery.position.set(0, 7.5, 0);
  
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 160, 3), silMat);
  roof.rotation.z = Math.PI / 2;
  roof.position.set(0, 17, 0);

  group.add(t1Base, t1Top, gallery, roof);

  // Position the whole temple complex far away to the North-West
  group.position.set(-DISTANCE * 0.7, -10, -DISTANCE * 0.7);
  group.rotation.y = Math.PI / 4; // Face roughly towards the player's town

  // Add to stage so it acts as background but is still affected by fog
  ctx.stage.add(group);

  // Dynamic silhouette coloring based on sun
  ctx.tick(() => {
    const time = ctx.env.timeOfDay;
    // Darker silhouette at night, lighter slightly during day due to atmospheric scattering
    const night = time >= 18.5 || time <= 5.5;
    silMat.color.lerp(new THREE.Color(night ? 0x0a1018 : 0x24364f), 0.05);
  });
}
