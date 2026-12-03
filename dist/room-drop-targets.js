// Match the visible furniture plus a finger-sized margin around it.
export function chooseRoomDropTarget(point,candidates,{direct=null,margin=40,catId=null}={}){
 const owner=action=>action==='bowl'||action==='toilet'?'first':action.startsWith('family-bowl:')?action.slice(12):action.startsWith('family-toilet:')?action.slice(14):null;
 const available=candidates.filter(c=>!catId||!owner(c.action)||owner(c.action)===catId);
 if(direct&&direct!=='rug'){const hit=available.find(c=>c.action===direct);if(hit)return hit;}
 let nearest=null,score=Infinity;
 for(const c of available){const r=c.rect,right=r.right??r.left+r.width,bottom=r.bottom??r.top+r.height,dx=Math.max(r.left-point.x,0,point.x-right),dy=Math.max(r.top-point.y,0,point.y-bottom),distance=Math.hypot(dx,dy);if(distance>margin)continue;const center=Math.hypot(point.x-(r.left+right)/2,point.y-(r.top+bottom)/2),value=distance+Math.min(center,400)*.025+(c.action==='rug'?margin*.85:0);if(value<score){nearest=c;score=value;}}
 return nearest;
}
