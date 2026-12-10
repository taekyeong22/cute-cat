import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createDog,applyDogPose,dogFootprint,dogFootprintClear} from '../dist/dogs3d.js';
import {T} from '../dist/models3d.js';

// v128: a still dog's whole body — nose to tail, flank to flank — stays off the furniture, not just its centre.
const src=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
const bed={key:'bed',minX:-.5,maxX:.5,minZ:-.4,maxZ:.4},walls={minX:-4,maxX:4,minZ:-3,maxZ:3};

// --- the footprint covers the real models in their still poses (ear and tail tips may brush past) ------------
for(const id of ['meru','jjujju','kong'])for(const pose of ['stand','sleep','lie','roll','sniff','drink','paw','greet','groomed','lick','tailWag','boop']){
 const dog=createDog(id),size=dog.userData.dog.size,fp=dogFootprint(pose,size),b=new T.Box3();applyDogPose(dog,pose,.7,{progress:.5});dog.updateMatrixWorld(true);
 dog.traverseVisible(o=>{if(o.isMesh&&o.name!=='soft-contact-shadow')b.union(new T.Box3().setFromObject(o,true));});
 assert.ok(b.max.z<=fp.front+.05*size,`${id} ${pose}: the nose stays within the footprint`);
 assert.ok(-b.min.z<=fp.back+.06*size,`${id} ${pose}: the tail stays within the footprint`);
 assert.ok(Math.max(b.max.x,-b.min.x)<=fp.half+.07*size,`${id} ${pose}: the flanks stay within the footprint`);
}

// --- the centre alone is not enough: a dog nosing into the bed is refused, one lying beside it is accepted ------
{
 const fp=dogFootprint('sleep',1);
 // centre .35 m in front of the bed — clear of the old .3 m centre radius — but facing it: the front half is inside.
 assert.equal(dogFootprintClear([0,0,.75],Math.PI,fp,[bed],walls),false,'a dog facing into the bed does not fit');
 // lying along the bed's front edge, flank just clear of it
 assert.equal(dogFootprintClear([0,0,.4+fp.half+.02],Math.PI/2,fp,[bed],walls),true,'a dog lying beside the bed fits');
 // nose to the bed, body clear
 assert.equal(dogFootprintClear([0,0,.4+fp.front+.02],Math.PI,fp,[bed],walls),true,'a dog with its nose at the bed edge fits');
 // the tail and the walls count too
 assert.equal(dogFootprintClear([0,0,.4+fp.back-.1],0,fp,[bed],walls),false,'the tail may not sit inside the bed');
 assert.equal(dogFootprintClear([4-fp.front+.1,0,0],Math.PI/2,fp,[],walls),false,'the nose may not go through the wall');
}

// --- only the muzzle may reach the bowl / toy it touches, and only that object -----------------------------
{
 const bowl={key:'water',minX:-.2,maxX:.2,minZ:-.2,maxZ:.2},fp=dogFootprint('drink',1),p=[0,0,.2+fp.front-.25];
 assert.equal(dogFootprintClear(p,Math.PI,fp,[bowl],walls),false,'without contact the muzzle in the bowl is a collision');
 assert.equal(dogFootprintClear(p,Math.PI,fp,[bowl],walls,{touch:'water',contact:.3}),true,'the muzzle may reach the bowl it drinks from');
 assert.equal(dogFootprintClear(p,Math.PI,fp,[{...bowl,key:'plant'}],walls,{touch:'water',contact:.3}),false,'but not another object');
 assert.equal(dogFootprintClear([0,0,.2+fp.front-.45],Math.PI,fp,[bowl],walls,{touch:'water',contact:.3}),false,'the chest stays out of the bowl');
}

// --- every still activity is placed with the whole-body check; the scene hands the dogs the furniture ----------
{
 const dogs=src('dogs3d.js'),scene=src('scene3d.js'),plan=dogs.slice(dogs.indexOf('function plan(a)'),dogs.indexOf('function catFrame('));
 assert.match(scene,/createDogGraphics\(\{[^)]*getObstacles:floorObstacles/,'scene3d passes the floor furniture to the dogs');
 assert.match(plan,/napJoin'\)\{const spot=besideSleeper\(/,'napJoin lies beside the sleeping cat with the whole-body check');
 assert.match(plan,/facing\(dogPose,a\.kind==='tailSwat'\)/,'face-to-face play checks the dog body');
 assert.match(plan,/flanks\(pt\)\.length>0/,'knead checks the lying dog');
 assert.match(plan,/fits\(pt,view,lying\)/,'roll/nap beside a cat checks the lying dog');
 assert.match(plan,/fits\(dg,[^;]*'paw',\{touch:t\.key/,'toyTogether checks the dog body');
 for(const [kind,key]of [['water',"'water'"],['sniffHouse',"'bed'"],['sniffTower',"'furniture'"]])assert.match(plan,new RegExp(kind+"'\\)\\{e\\.goal=pick\\([^,]+,"+key),`${kind} touches only its own object`);
 assert.match(plan,/fits\(pt,camYaw\(pt\),'roll'\)/,'rugRoll checks the rolling dog');
 assert.match(plan,/fits\(q,y,'sniff'\)/,'wander checks the dog body');
 assert.ok(Number(src('index.html').match(/name="nyang-build" content="(\d+)"/)[1])>=128);
 assert.match(scene,/dogs3d\.js\?v=128/);
}
console.log('dog furniture tests passed');
