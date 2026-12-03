import {T,group,mesh,line} from './models3d.js?v=109';

// A small, movable pair of lips. The cat's existing coat and facial geometry
// remain intact; the squint is a temporary expression in the care close-up.
export function createKissLips(){
 const lips=group();lips.name='kiss-lips';
 const shape=new T.Shape();shape.moveTo(-.25,0);shape.bezierCurveTo(-.14,.14,-.07,.13,0,.065);shape.bezierCurveTo(.07,.13,.14,.14,.25,0);shape.bezierCurveTo(.13,-.15,-.13,-.15,-.25,0);
 mesh(lips,new T.ExtrudeGeometry(shape,{depth:.055,bevelEnabled:true,bevelThickness:.018,bevelSize:.018,bevelSegments:2,steps:1}),'#d88f93');
 line(lips,[[-.24,0,.076],[-.12,-.012,.085],[0,.022,.09],[.12,-.012,.085],[.24,0,.076]],'#a76c76',.009);
 line(lips,[[-.14,.065,.078],[-.10,.085,.083],[-.065,.07,.085]],'#f0b7b4',.012);
 return lips;
}

export function applyKissExpression(cat,active,time=0,reduced=false){
 const c=cat.userData.cat;
 if(!c.kissExpression){
  const expression=group(c.head);expression.name='kiss-squint';c.kissExpression=expression;
  for(const side of [-1,1]){const x=side*.27;line(expression,[[x+side*.065,.13,.50],[x-side*.035,.065,.515],[x+side*.065,0,.50]],'#70523e',.016);}
  line(expression,[[-.10,-.235,.585],[-.05,-.22,.60],[0,-.238,.61],[.05,-.22,.60],[.10,-.235,.585]],'#9d7055',.009);
 }
 c.kissExpression.visible=active;
 if(active){c.eyes.visible=false;c.closed.visible=false;c.sad.visible=false;c.smile.visible=false;c.head.rotation.x=-.045;c.head.rotation.z=reduced?0:Math.sin(time*9)*.025;}
}
