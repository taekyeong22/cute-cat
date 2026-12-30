// v130 room light (v131: bright while awake at night): day/night looks, sleep dimming, the window beam (v134), slow-phone steps and how scene3d.js drives them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../dist/vendor/three.module.js';
import {LOOKS,QUALITY,roomLook,addLights,updateRoomLight,unlit,createFrameWatch,lightQuality,lowerQuality,lampShine,softRenderer,shaftLook} from '../dist/room-light3d.js';
const src=name=>fs.readFileSync(new URL('../dist/'+name,import.meta.url),'utf8');
// --- looks -------------------------------------------------------------------------------------------
{
 const day=roomLook({clear:true}),rain=roomLook(),night=roomLook({night:true,clear:true}),nap=roomLook({clear:true,dim:.55}),asleep=roomLook({night:true,clear:true,dim:.55});
 assert(day.beamI>0,'A clear day has a sunbeam');assert.equal(rain.beamI,0,'Rain has no sunbeam');assert(rain.hemi+rain.sunI>.8*(day.hemi+day.sunI),'A rainy day stays bright');
 const light=l=>(l.hemi+l.sunI)*l.exposure;assert(light(night)<.9*light(day),'Night is a little darker than day');assert(light(night)>.7*light(day),'An awake night is bright enough to see the cat');assert.equal(day.warmI,0);assert(night.warmI>0,'Warm lights belong to the night');
 assert(nap.hemi<.7*day.hemi,'The room dims while every cat sleeps');assert(light(asleep)<.55*light(night),'Falling asleep at night clearly dims the room');assert(asleep.hemi>.9&&asleep.beamI>night.beamI,'A sleeping night stays readable by moonlight');assert(asleep.warmI<.3,'Moonlight is not drowned by the lamps');
 const cloudyNap=roomLook({night:true,dim:.55});assert.equal(cloudyNap.beamI,0);assert(cloudyNap.warmI>.5,'Without a moon the lamps still light the sleeping room');
 assert.equal(LOOKS.day.hemi,1.95,'Asking for a look leaves the originals alone');
}
// --- lights in the room and in the other scenes ------------------------------------------------------
{
 const scene=new T.Scene();addLights(scene,true,true);const L=scene.userData.light,dirs=scene.children.filter(o=>o.isDirectionalLight),count=scene.children.length;
 // The window mask in the shader is tied to "third light, second shadow": sun, beam, fill.
 assert.equal(dirs.length,3);assert(L.d.castShadow&&L.beam.castShadow&&!L.fill.castShadow);assert(dirs.indexOf(L.d)<dirs.indexOf(L.beam));
 const fire=new T.Vector3(-3,1,-1),tree=new T.Vector3(1,1.7,0);
 updateRoomLight(scene,{night:false,clear:true,dim:1});assert(L.beam.intensity>0&&L.warm.every(p=>p.intensity===0),'By day only the sun works');
 updateRoomLight(scene,{night:true,clear:false,dim:1,fire,tree});assert.equal(L.beam.intensity,0);assert(L.warm.every(p=>p.intensity>0));assert.deepEqual(L.warm[1].position.toArray(),fire.toArray());assert.deepEqual(L.warm[2].position.toArray(),tree.toArray());
 const shared=L.warm[0].intensity;updateRoomLight(scene,{night:true,clear:false,dim:1});assert.deepEqual(L.warm.slice(1).map(p=>p.intensity),[0,0]);assert(L.warm[0].intensity>shared,'A room without a fire or tree gets a brighter lamp glow');
 const awake=[L.a.intensity,L.warm[0].intensity,L.warm[0].color.getHexString()];updateRoomLight(scene,{night:true,clear:false,dim:.55});assert(L.a.intensity<awake[0]&&L.warm[0].intensity<awake[1]);updateRoomLight(scene,{night:true,clear:false,dim:1});assert.deepEqual([L.a.intensity,L.warm[0].intensity,L.warm[0].color.getHexString()],awake,'Waking up brings the lamps back');
 assert.equal(scene.children.length,count,'Dusk adds and removes no lights, so materials are not rebuilt');
 const small=new T.Scene();addLights(small,true);assert.equal(small.children.filter(o=>o.isDirectionalLight).length,2,'Close-ups have no window beam');updateRoomLight(small,{night:true});assert.equal(small.userData.light.look.warmI,0,'Close-ups keep daylight');
}
// --- the beam seen in the air (v134) -----------------------------------------------------------------
{
 const sun=shaftLook({clear:true}),moon=shaftLook({night:true,clear:true,dim:.55});
 assert(sun&&moon,'Sunlight by day, moonlight on a sleeping night');assert(shaftLook({clear:true,dim:.55}),'A daytime nap keeps the sunlight');
 assert.equal(shaftLook({night:true,clear:true,dim:1}),null,'Lamps are on while a cat is awake at night');assert.equal(shaftLook({}),null,'No beam without a clear sky');assert.equal(shaftLook({night:true,dim:.55}),null);
 const rgb=c=>new T.Color(c).convertLinearToSRGB(),day=rgb(sun.color),dark=rgb(moon.color);assert(day.b>.45&&day.g>.85,'Daylight is pale cream, not orange');assert(dark.b>dark.r,'Moonlight is blue');
 const scene=new T.Scene();addLights(scene,true,true);const beam=scene.getObjectByName('window-light'),mesh=beam.children[0],hits=[];
 assert.equal(beam.children.length,1,'One soft beam and no floating specks');mesh.raycast(new T.Raycaster(),hits);assert.equal(hits.length,0,'The beam never takes a tap');assert(!mesh.material.depthWrite&&!mesh.castShadow);
 updateRoomLight(scene,{night:false,clear:true,dim:1});assert(beam.visible);const over=mesh.material.blendDst;
 updateRoomLight(scene,{night:true,clear:true,dim:.55});assert(beam.visible);assert.notEqual(mesh.material.blendDst,over,'Moonlight is added to the dark, sunlight is laid over the bright wall');
 updateRoomLight(scene,{night:true,clear:true,dim:.55,window:false});assert(!beam.visible,'The beam goes with the window wall when the room is turned');
 updateRoomLight(scene,{night:false,clear:false,dim:1});assert(!beam.visible);
 // It slants down to the left on screen, away from the sun and moon in the upper right of the window, and
 // the beam in the air, the floor patch and its shadow all use the same direction.
 const L=scene.userData.light,ray=L.beam.target.position.clone().sub(L.beam.position),view=new T.PerspectiveCamera();view.position.set(8,7.5,11);view.lookAt(0,1.25,0);view.updateMatrixWorld();
 assert(ray.clone().setY(0).dot(new T.Vector3().setFromMatrixColumn(view.matrixWorld,0))<-.5*Math.hypot(ray.x,ray.z),'The light comes in from the right');
 const p=mesh.geometry.attributes.position,points=[...Array(p.count)].map((_,i)=>new T.Vector3().fromBufferAttribute(p,i)),floor=points.filter(v=>v.y<.1),rim=points.filter(v=>v.z<-3.3);
 assert(floor.length&&rim.length);for(const v of floor)assert(rim.some(w=>new T.Vector3().subVectors(v,w).normalize().distanceTo(ray.clone().normalize())<1e-4),'The beam follows the light');
}
// --- the view outside the window ---------------------------------------------------------------------
{
 const shared=new T.MeshStandardMaterial({color:'#b7d6dd'}),g=new T.Group(),a=new T.Mesh(new T.BoxGeometry(),shared);a.castShadow=true;g.add(a);unlit(g);assert(a.material.isMeshBasicMaterial&&!a.castShadow);assert.equal(shared.color.getHexString(),'b7d6dd','The shared room material is untouched');
}
// --- slow phones -------------------------------------------------------------------------------------
{
 const run=(ms,n)=>{const w=createFrameWatch();let sum=0;for(let i=0;i<n;i++)sum+=w(typeof ms==='function'?ms(i):ms);return sum;};
 assert.equal(run(33,1000),0,'30 frames a second is fine');assert.equal(run(66,44),1,'15 frames a second steps down once');assert.equal(run(120,44),2,'A very slow phone steps down twice');
 assert.equal(run(i=>i%6?33:700,1000),0,'Single hitches do not lower the picture');
 const w=createFrameWatch();for(let i=0;i<43;i++)w(66);assert.equal(w(5000),0);assert.equal(w(66),0,'Coming back from a hidden tab starts over');
}
// --- the renderer wrapper: plain drawing, painted contact shadows and glowing parts --------------------
{
 assert.equal(lightQuality(),QUALITY.length-1);
 const shown=[],r={shadowMap:{},extensions:{has:()=>false},ratio:2,getPixelRatio(){return this.ratio;},setPixelRatio(v){this.ratio=v;},getRenderTarget:()=>null,render(scene){shown.push(scene.getObjectByName('soft-contact-shadow').visible);}};
 softRenderer(r);const scene=new T.Scene();addLights(scene);const spot=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial());spot.name='soft-contact-shadow';
 const bulb=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:'#ffffff',emissive:'#ffffff',emissiveIntensity:.7})),wall=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:'#ffffff'}));scene.add(spot,bulb,wall);
 r.render(scene,new T.OrthographicCamera());r.render(scene,new T.OrthographicCamera());
 assert.equal(lightQuality(),0,'Without float buffers the game draws plainly instead of failing');assert.deepEqual(shown,[true,true],'Plain drawing keeps the painted contact shadow');assert.equal(r.ratio,QUALITY[0].ratio);
 assert(Math.abs(bulb.material.color.r-.3)<1e-6,'A glowing part is toned down exactly once');assert.equal(wall.material.color.r,1);assert.equal(lowerQuality(),0,'Quality never goes below plain drawing');
}
// --- wiring --------------------------------------------------------------------------------------------
{
 const scene=src('scene3d.js'),html=src('index.html'),version=scene.match(/room-light3d\.js\?v=(\d+)/)?.[1];
 assert(version,'scene3d.js loads the light module');assert(Number(html.match(/name="nyang-build" content="(\d+)"/)[1])>=130);
 assert.match(scene,/return softRenderer\(r\);/);assert.match(scene,/registerCompanion\(\);lightRoom\(\);/,'The light follows the room every frame');assert.match(scene,/unlit\(sky\);/);assert.match(scene,/window:cutaway\.back\[0\]\?\.visible!==false/);
 assert.match(scene,/if\(roomSky\.night\)globalThis\.nyangRoomDim=/,'Fairy lights and the fire glow at night');
 // The mask in the shader must match the window built in the room.
 assert.match(scene,/group\(world,-2\.65,2\.07,-3\.37\)/);assert.match(src('room-light3d.js'),/WINDOW=\{x:-2\.65,y:2\.1,z:-3\.37/);
}
// --- v137: the chosen lamp shines while the cats sleep ---------------------------------------------------
{
 const models=src('models3d.js');assert((models.match(/name='lamp-glow'/g)||[]).length>=9,'every lamp marks the part that shines');
 const scene=src('scene3d.js');assert.match(scene,/lampShine\(decorTargets\.lamp\?\.\[0\],lampLight\.intensity>0\)/);
 const fake={getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})},before=globalThis.document;globalThis.document={createElement:()=>fake};
 const lamp=new T.Group(),shared=new T.MeshStandardMaterial({color:'#dba49a'}),shade=new T.Mesh(new T.BoxGeometry(),shared),other=new T.Mesh(new T.BoxGeometry(),shared);shade.name='lamp-glow';shade.position.y=1;lamp.add(shade,other);
 lampShine(lamp,true);const halo=lamp.children.find(o=>o.isSprite);assert(halo&&halo.visible&&Math.abs(halo.position.y-1)<1e-6,'a halo sits on the shade');
 assert(shade.material.emissiveIntensity>=1&&shade.material.emissive.getHex()>0,'the shade shines');assert.equal(other.material,shared);assert.equal(shared.emissive.getHex(),0,'furniture of the same colour stays unlit');
 lampShine(lamp,false);assert(!halo.visible);assert.equal(shade.material.emissive.getHex(),0);assert.equal(shade.material.color.getHex(),shared.color.getHex(),'waking restores the colour');
 lampShine(lamp,true);lampShine(lamp,true);assert.equal(lamp.children.filter(o=>o.isSprite).length,1,'only one halo');lampShine(null,true);
 // A material the room or a shop picture already toned down must not be toned a second time.
 const toned=new T.MeshStandardMaterial({color:'#c0a080',emissive:'#c0a080',emissiveIntensity:.18}),raw=toned.color.clone();
 toned.userData={glowReady:true,base:{color:raw.getHex(),emissive:raw.getHex()}};toned.color.multiplyScalar(.3);toned.emissive.multiplyScalar(.62);const expected=toned.color.getHex();
 const again=new T.Group(),cap=new T.Mesh(new T.BoxGeometry(),toned);cap.name='lamp-glow';again.add(cap);lampShine(again,true);lampShine(again,false);
 assert.equal(cap.material.color.getHex(),expected,'waking after a shop picture keeps the lamp colour');
 assert.match(src('room-light3d.js'),/m\.userData\.base=\{color:m\.color\.getHex\(\)/,'the original is stored before toning');globalThis.document=before;
}
console.log('Room light checks passed');
