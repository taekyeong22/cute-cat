import assert from 'node:assert/strict';
import fs from 'node:fs';

// v135: the cat's face stands for the game in the browser's site list, its tabs and on the home screen.
const dist=name=>new URL('../dist/'+name,import.meta.url),html=fs.readFileSync(dist('index.html'),'utf8'),head=html.slice(0,html.indexOf('</title>'));
for(const [rel,size]of [['apple-touch-icon',180],['icon',64]]){
 const href=head.match(new RegExp(`<link rel="${rel}"[^>]*href="([^"?]+)\\?v=\\d+"`))?.[1];assert(href,`index.html links a ${rel}`);
 const png=fs.readFileSync(dist(href));assert.equal(png.toString('ascii',1,4),'PNG');assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[size,size],href+' has the right size');
 assert.equal(png[25],2,href+' is opaque, so a phone never paints black behind it');assert(png.length<60000,href+' stays small');
}
assert.match(head,/<meta name="apple-mobile-web-app-title" content="냥이의 하루">/);
// An app-style launch would keep its own storage, and the home screen shortcut would look like a new game.
assert.doesNotMatch(html,/apple-mobile-web-app-capable|rel="manifest"/);
console.log('Icon checks passed');
