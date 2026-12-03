import {T,group,mesh,box,ball,poop} from './models3d.js?v=111';

export function litterDigState(waste){
 const steps=waste?.digSteps===3||waste?.digSteps===4?waste.digSteps:3+(Math.abs(waste?.id||1)%2===0?1:0);
 const dug=Math.max(0,Math.min(steps,Number.isInteger(waste?.dug)?waste.dug:0));
 return {steps,dug,progress:dug/steps};
}
export function createBuriedWaste(parent,waste,size=.29){
 const root=group(parent),initial=litterDigState(waste);root.name='buried-litter-'+waste.id;
 const wasteModel=poop(root,size);wasteModel.name='litter-poop';
 const cover=mesh(root,new T.SphereGeometry(1,12,5,0,Math.PI*2,0,Math.PI/2),'#d1c5a9',0,0,0,size*1.38,size*1.24,size*1.20);cover.name='litter-sand-cover';
 const coverGroup=group(root);coverGroup.add(cover);
 for(let i=0;i<11;i++){
  const a=i*2.4,r=.20+(i%3)*.19,x=Math.cos(a)*r,z=Math.sin(a)*r;
  ball(coverGroup,i%3?'#c3b698':'#e4d9bd',x*size*1.38,Math.sqrt(1-r*r)*size*1.24+.003,z*size*1.2,size*.065,size*.035,size*.06);
 }
 const hit=box(root,'#d1c5a9',0,size*.62,0,size*2.8,size*1.3,size*2.45);hit.visible=false;
 const grains=group(root);grains.visible=false;for(let i=0;i<9;i++)ball(grains,i%2?'#c7b99b':'#e1d4b5',0,0,0,size*.055,size*.038,size*.055);
 root.userData={wasteId:waste.id,wasteModel,cover:coverGroup,hit,grains,size,reveal:initial.progress,target:initial.progress,burst:1};
 updateBuriedWaste(root,waste,0,true);return root;
}
export function updateBuriedWaste(root,waste,dt=1/30,reduced=false,coverProgress=null){
 const covering=coverProgress!==null,data=root.userData,target=covering?1-coverProgress:litterDigState(waste).progress,step=Math.min(.1,Math.max(0,dt));
 if(covering&&!data.covering){data.reveal=1;data.target=1;}
 if(!covering&&target>data.target){data.burst=0;data.burstHeight=data.size*1.24*(1-data.reveal);}
 data.covering=covering;
 data.target=target;data.reveal=reduced?target:data.reveal+(target-data.reveal)*(1-Math.exp(-step*16));
 if(Math.abs(data.reveal-target)<.0005)data.reveal=target;
 data.cover.visible=data.reveal<.999;data.cover.scale.y=Math.max(.001,1-data.reveal);data.cover.position.y=-.008*data.reveal;
 data.wasteModel.visible=data.reveal>.001;
 data.burst=Math.min(1,data.burst+step/.38);data.grains.visible=!reduced&&data.burst<1;
 if(data.grains.visible)for(const [i,grain] of data.grains.children.entries()){
  const p=data.burst,a=i*Math.PI*2/9+waste.spot*.6,r=data.size*(.4+p*(1.0+(i%3)*.15));
  grain.position.set(Math.cos(a)*r,Math.max(.008,data.burstHeight*(1-p)+Math.sin(p*Math.PI)*data.size*.65),Math.sin(a)*r*.8);grain.scale.set(data.size*.055*(1-p*.8),data.size*.038*(1-p*.8),data.size*.055*(1-p*.8));
 }
 if(covering&&!reduced){const phase=(coverProgress*4)%1;data.grains.visible=phase>.12&&phase<.82;for(const [i,grain]of data.grains.children.entries()){const p=(phase+i*.025)%1,a=i*2.4;grain.position.set(Math.cos(a)*data.size*(1-p),Math.sin(p*Math.PI)*data.size*.6+.02,Math.sin(a)*data.size*(1-p));grain.scale.set(data.size*.055,data.size*.038,data.size*.055);}}
 return data.reveal;
}
