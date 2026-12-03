'use strict';
let modelPromise=null,lastPhoto=null;
async function getModel(){if(!modelPromise)modelPromise=(async()=>{
 importScripts('./vendor/tf-4.22.0.min.js','./vendor/deeplab-0.2.2.js','./fur-colors.js?v=92','./fur-lighting.js?v=92','./fur-registration.js?v=92','./fur-design.js?v=92','./photo-patterns.js?v=92');
 try{importScripts('./vendor/tf-backend-wasm-4.22.0.js');tf.wasm.setWasmPaths(new URL('./vendor/tf-wasm/',self.location.href).href,true);if(!await tf.setBackend('wasm'))await tf.setBackend('cpu');}catch(error){console.warn('Using CPU photo analysis:',error);await tf.setBackend('cpu');}await tf.ready();
 return deeplab.load({base:'pascal',quantizationBytes:4,modelUrl:new URL('./vendor/fur-model/model.json',self.location.href).href});
})();return modelPromise;}
self.onmessage=async function(event){const {id,width,height,pixels,action,regions,revision}=event.data;let input,prediction;
 if(action==='regions'){if(!lastPhoto||lastPhoto.id!==id)return;try{const a=lastPhoto,photoPattern=NyangPattern.build(a.rgba,a.width,a.height,a.segmentation,null,[],regions);self.postMessage({id,revision,type:'pattern',...NyangPattern.coating(photoPattern)});}catch(error){self.postMessage({id,revision,type:'pattern-error',code:error.message});}return;}
 try{
  self.postMessage({id,type:'status',stage:'loading'});const model=await getModel();
  self.postMessage({id,type:'status',stage:'detecting'});
  const rgba=new Uint8ClampedArray(pixels),rgb=new Int32Array(width*height*3);for(let p=0;p<width*height;p++){rgb[p*3]=rgba[p*4];rgb[p*3+1]=rgba[p*4+1];rgb[p*3+2]=rgba[p*4+2];}
  input=tf.tensor3d(rgb,[height,width,3],'int32');prediction=model.predict(input);const labels=await prediction.data(),[mh,mw]=prediction.shape;
  const segmentation=NyangFur.largestCatMask(labels,mw,mh,deeplab.getLabels('pascal').indexOf('cat'));
  self.postMessage({id,type:'status',stage:'colors'});
  self.postMessage({id,type:'status',stage:'patterns'});const photoPattern=NyangPattern.build(rgba,width,height,segmentation,null,[]),result=NyangPattern.coating(photoPattern);lastPhoto={id,rgba,width,height,segmentation};const mask=segmentation.mask.slice();self.postMessage({id,type:'result',...result,mask:mask.buffer,maskWidth:mw,maskHeight:mh,catPixels:segmentation.count},[mask.buffer]);
 }catch(error){console.warn('Photo coat analysis failed:',error);self.postMessage({id,type:'error',code:['NO_CAT','NO_FUR'].includes(error.message)?error.message:'MODEL_ERROR'});}
 finally{input?.dispose();prediction?.dispose();}
};
