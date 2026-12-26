import * as THREE from '../../hum/vendor/three-used.module.min.js';
import { pixels, course, poseIndex } from './model.mjs';
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#b79bff');
  const camera = new THREE.PerspectiveCamera(43, 1, .1, 250);
  scene.add(new THREE.HemisphereLight('#ffeecb', '#33488f', 2.2));
  const light = new THREE.DirectionalLight('#ffeecb', 2); light.position.set(-20, 40, 25); scene.add(light);
  const cube = new THREE.BoxGeometry(1, 1, 1), materials = new Map();
  function box(x,y,z,w,h,d,color) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshLambertMaterial({color}));
    const mesh = new THREE.Mesh(cube, materials.get(color)); mesh.position.set(x,y,z); mesh.scale.set(w,h,d); scene.add(mesh); return mesh;
  }
  box(0,-1.3,0,68,2,47,'#ffeecb'); box(0,-2,-55,190,.5,120,'#33488f');
  for(let i=0;i<8;i++) box(-55+i*16,-1.7,-38-i%3*8,9,.08,.3,'#79d3bd');
  const sun = new THREE.Mesh(new THREE.CircleGeometry(7,32),new THREE.MeshBasicMaterial({color:'#ffb81f',side:THREE.DoubleSide})); sun.position.set(-30,5,-65); scene.add(sun);
  // Flat printed oval strips; no shiny surfaces or expensive shadows.
  for(let lane=0;lane<9;lane++) {
    const points=[]; for(let k=0;k<=160;k++) {const p=course(k/160*400+5,lane-.5);points.push(new THREE.Vector3(p.x,.015,p.z));}
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:lane===0||lane===8?'#ffeecb':'#13204d'})); scene.add(line);
  }
  box(0,-.18,0,62,.3,39,'#79d3bd');
  for(let lane=0;lane<8;lane++) box(0,.02,11+lane*.73,.3,.06,.73,lane%2?'#13204d':'#ffeecb');
  box(0,2.1,17.4,.15,4.2,.15,'#13204d'); box(0,4.1,16.4,.1,1,2,'#ff5f3f');
  for(let row=0;row<3;row++) box(0,.5+row*.7,-20-row*1.7,30,1+row*1.4,1.8,'#33488f');
  for(let x=-15;x<=15;x+=5) box(x,4.6,-23,.15,6,.15,'#13204d');
  for(let x=-15;x<15;x+=2.5) box(x+1.25,7.5,-22,2.5,.18,6,x%5===0?'#ff5f3f':'#ffeecb');
  // One atlas, requested only when the stage is near. Each tile is the entire 32×32 Noun.
  const atlas = new THREE.TextureLoader().load('../nouns.png'); atlas.colorSpace=THREE.SRGBColorSpace; atlas.magFilter=THREE.NearestFilter; atlas.minFilter=THREE.NearestFilter;
  const nounMaterials=new Map();
  function noun(id, size) {
    if(!nounMaterials.has(id)) {
      const map=atlas.clone(); map.repeat.set(1/16,1/4); map.offset.set(id%16/16,1-(Math.floor(id/16)+1)/4);
      // Atlas clones share the image source and receive its upload when loading completes.
      const material=new THREE.SpriteMaterial({map,alphaTest:.5}); nounMaterials.set(id,material);
    }
    const sprite=new THREE.Sprite(nounMaterials.get(id)); sprite.scale.set(size,size,1); return sprite;
  }
  for(let row=0;row<3;row++) for(let col=0;col<12;col++) {const person=noun(12+(row*12+col)%36,1.6);person.position.set(-13.5+col*2.45,2+row*.7,-20-row*1.7);scene.add(person);}
  const voxel=new THREE.BoxGeometry(.065,.065,.13), white=new THREE.MeshLambertMaterial({color:'#ffffff'}), matrix=new THREE.Matrix4(), color=new THREE.Color();
  const horses=[], cache=new Map(); let field='';
  function rebuild(s) {
    for(const h of horses){scene.remove(h.group);h.mesh.dispose();}horses.length=0;
    for(const id of s.runs){const group=new THREE.Group(),mesh=new THREE.InstancedMesh(voxel,white,1600),rider=noun(window.HORSES[id].rider??id,2.08);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;group.add(mesh,rider);scene.add(group);horses.push({group,mesh,rider,id,key:''});}
    field=s.runs.join(',');
  }
  return { draw(s, view, still) {
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(canvas.width!==Math.floor(width*renderer.getPixelRatio())||canvas.height!==Math.floor(height*renderer.getPixelRatio())) renderer.setSize(width,height,false);
    camera.aspect=width/height;
    if(field!==s.runs.join(',')) rebuild(s);
    s.horses.forEach((h,i)=>{
      const horse=horses[i],kind=still?'stand':h.kind,f=poseIndex(kind,still?0:h.gait,window.HORSE_MAPS),key=`${h.id}:${kind}:${f}`;
      if(horse.key!==key){
        if(!cache.has(key)) cache.set(key,pixels(window.HORSE_MAPS[kind][f],window.HORSES[h.id]));
        const data=cache.get(key);horse.mesh.count=data.length;
        data.forEach((p,k)=>{matrix.makeTranslation(p.x,p.y,0);horse.mesh.setMatrixAt(k,matrix);horse.mesh.setColorAt(k,color.set(p.color));});
        horse.mesh.instanceMatrix.needsUpdate=true;horse.mesh.instanceColor.needsUpdate=true;
        const back=window.HORSE_MAPS[kind][f].back;horse.rider.position.set((back[0]-28)*.065,(33-back[1])* .065+1.04,0);horse.key=key;
      }
      const nose=(kind==='run'?27:24)*.065;
      horse.group.position.set(h.point.x-Math.cos(h.point.yaw)*nose,.1,h.point.z+Math.sin(h.point.yaw)*nose);horse.group.rotation.y=h.point.yaw;
    });
    const p=course(s.mean,3.5), narrow=width<600;
    if(view==='side'){camera.position.set(p.x+10,12,p.z+25);camera.lookAt(p.x,1.5,p.z);}
    else if(view==='chase'){const behind=course(s.mean-23,3.5);camera.position.set(behind.x,9,behind.z);camera.lookAt(p.x,1.4,p.z);}
    else {camera.position.set(14,narrow?24:17,43);camera.lookAt(0,1,13);}
    // Portrait gets more breathing room for all eight complete riders.
    camera.fov=narrow?60:43;camera.updateProjectionMatrix();renderer.render(scene,camera);
  }};
}
