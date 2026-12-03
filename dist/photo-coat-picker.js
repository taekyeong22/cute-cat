'use strict';
let photoCoatStyle='photo',photoCoatSource=null,photoCoatRoleCache={},photoCoatPhotoAvailable=true,photoCoatSavedSource=false;
let photoCoatPart='head',photoCoatBodyStyle='photo',photoCoatBodyRoles={},photoCoatBodyLinked=true;
function resetPhotoCoatPicker(){photoCoatStyle='photo';photoCoatSource=null;photoCoatRoleCache={};photoCoatPhotoAvailable=true;photoCoatSavedSource=false;photoCoatPart='head';photoCoatBodyStyle='photo';photoCoatBodyRoles={};photoCoatBodyLinked=true;$('#photoCoatPicker').hidden=true;$('#photoCoatRoles').replaceChildren();}
function photoCoatCurrentStyle(){return photoCoatPart==='head'||photoCoatBodyLinked?photoCoatStyle:photoCoatBodyStyle;}
function photoCoatNeedsPhoto(){return photoCoatStyle==='photo'||(!photoCoatBodyLinked&&photoCoatBodyStyle==='photo');}
function photoCoatPhotoPalette(value=photoCoatSource){const map=NyangCoatTemplates.sourceMap(value);if(!map)return value?.coatTemplate?null:NyangFur.sanitizePalette(value);const palette={...value,...NyangPattern.coating(map).palette};delete palette.coatTemplate;return NyangFur.sanitizePalette(palette);}
function photoCoatPartColors(){const map=NyangCoatTemplates.sourceMap(photoCoatSource);if(!map)return null;const cache=photoCoatPart==='head'||photoCoatBodyLinked?photoCoatRoleCache:photoCoatBodyRoles;return cache.photo?.colors||map.colors;}
function photoCoatSharedColorEdit(){return photoCoatPart==='head'&&photoCoatBodyLinked&&!photoCoatRoleCache.photo?.colors;}
function photoCoatEditablePalette(){const raw=photoCoatPhotoPalette(),colors=photoCoatPartColors();return raw&&colors?NyangPattern.recolor(raw,colors):raw;}
function editPhotoCoatPartPalette(palette){if(photoCoatSharedColorEdit()){updatePhotoCoatSourcePalette(palette);return;}if(photoCoatPart==='body')photoCoatBodyIndependent();const cache=photoCoatPart==='body'?photoCoatBodyRoles:photoCoatRoleCache;cache.photo={colors:palette.photoPattern.colors.slice()};refreshPhotoCoat();}
function resetPhotoCoatPartColors(){if(photoCoatSharedColorEdit())return false;if(photoCoatPart==='body')photoCoatBodyIndependent();const cache=photoCoatPart==='body'?photoCoatBodyRoles:photoCoatRoleCache;delete cache.photo;refreshPhotoCoat();return true;}
function photoCoatBodyIndependent(){if(!photoCoatBodyLinked)return;photoCoatBodyLinked=false;photoCoatBodyStyle=photoCoatStyle;if(photoCoatStyle!=='photo')photoCoatBodyRoles[photoCoatStyle]={...photoCoatRoleCache[photoCoatStyle]};}
function composeCurrentPhotoCoat(swatches=photoFurDraft?.swatches||[]){
 if(!photoCoatSource)return null;if(photoCoatStyle==='photo'&&photoCoatBodyLinked&&!photoCoatRoleCache.photo?.colors)return photoCoatPhotoPalette();
 const colors=NyangCoatTemplates.sourceColors(photoCoatSource,swatches),bodyId=photoCoatBodyLinked?photoCoatStyle:photoCoatBodyStyle;
 if(photoCoatStyle!=='photo')photoCoatRoleCache[photoCoatStyle]??=NyangCoatTemplates.defaults(photoCoatStyle,colors);
 if(bodyId!=='photo'&&!photoCoatBodyLinked)photoCoatBodyRoles[bodyId]??=NyangCoatTemplates.defaults(bodyId,colors);
 return NyangCoatTemplates.compose(photoCoatPhotoPalette()||photoCoatSource,{version:2,layout:2,id:photoCoatStyle,roles:photoCoatRoleCache[photoCoatStyle]||{},body:{id:bodyId,roles:photoCoatBodyLinked?photoCoatRoleCache[photoCoatStyle]||{}:photoCoatBodyRoles[bodyId]||{},linked:photoCoatBodyLinked},sourceColors:colors,sourceMap:NyangCoatTemplates.sourceMap(photoCoatSource)});
}
function useSavedPhotoCoat(){
 const saved=state.customFur,palette=NyangFur.sanitizePalette(saved?.palette);if(!palette)return;
 stopPhotoAnalysis();resetPhotoPatternEditor();photoFurPixels=null;photoFurApplied=false;photoCoatSavedSource=true;
 $('#photoImagePanel').hidden=true;$('#furPhotoInput').value='';const canvas=$('#furPhotoCanvas');canvas.getContext('2d')?.clearRect(0,0,canvas.width,canvas.height);
 showPhotoDraft({palette,swatches:saved.swatches||[]});setPhotoStatus('저장한 털색을 불러왔어요. 얼굴과 몸통을 따로 꾸며보세요.');
}
function resolvePhotoCoatSource(palette,swatches){
 const previous=NyangCoatTemplates.sourceMap(photoCoatSource),next=NyangCoatTemplates.sourceMap(palette);if(previous&&next&&!palette.coatTemplate)for(const cache of [photoCoatRoleCache,photoCoatBodyRoles])if(cache.photo?.colors){const old=cache.photo.colors;cache.photo={colors:next.colors.map(c=>{const i=previous.colors.indexOf(c);return i>=0?old[i]||c:c;})};}
 photoCoatSource=NyangFur.sanitizePalette(palette);photoCoatPhotoAvailable=!!NyangCoatTemplates.sourceMap(palette);
 if(palette.coatTemplate){const m=palette.coatTemplate;photoCoatStyle=m.id;photoCoatRoleCache[m.id]={...m.roles};photoCoatBodyLinked=m.body.linked;photoCoatBodyStyle=m.body.id;photoCoatBodyRoles[m.body.id]={...m.body.roles};}
 return composeCurrentPhotoCoat(swatches)||palette;
}
function photoCoatTypeLabel(palette){if(palette.coatTemplate){const m=palette.coatTemplate,name=id=>NyangCoatTemplates.get(id)?.name||'사진';return m.body.linked?`${name(m.id)} · 사진 털색`:`${name(m.id)} 얼굴 · ${name(m.body.id)} 몸통`;}return palette.photoPattern?'사진 무늬 도안':({solid:'단색',tabby:'줄무늬',bicolor:'하양 배색',calico:'삼색',tuxedo:'턱시도'})[palette.pattern];}
function renderPhotoCoatPicker(palette){
 const picker=$('#photoCoatPicker');picker.hidden=!photoCoatSource;if(!photoCoatSource)return;
 const colors=NyangCoatTemplates.sourceColors(photoCoatSource,photoFurDraft.swatches),style=photoCoatCurrentStyle(),type=NyangCoatTemplates.get(style),cache=photoCoatPart==='head'||photoCoatBodyLinked?photoCoatRoleCache:photoCoatBodyRoles,partName=photoCoatPart==='head'?'얼굴':'몸통';
 document.querySelectorAll('[data-coat-part]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.coatPart===photoCoatPart)));
 $('#matchBodyToHead').hidden=photoCoatPart!=='body';$('#matchBodyToHead').setAttribute('aria-pressed',String(photoCoatBodyLinked));$('#matchBodyToHead').textContent=photoCoatBodyLinked?'얼굴과 같은 무늬·색 적용 중':'얼굴 무늬·색에 맞추기';
 $('#photoCoatStyles').setAttribute('aria-label',`${partName} 무늬 유형`);
 $('#photoCoatStyles').innerHTML=`<button type="button" data-coat-style="photo" aria-pressed="${style==='photo'}" ${photoCoatPhotoAvailable?'':'disabled'}><span class="coat-photo-icon">⌁</span><b>사진 무늬</b><small>사진에서 추출한 ${partName} 위치</small></button>`+NyangCoatTemplates.types.map(t=>{const roles=cache[t.id]||NyangCoatTemplates.defaults(t.id,colors);return `<button type="button" data-coat-style="${t.id}" aria-pressed="${style===t.id}" title="${t.description}">${NyangCoatTemplates.icon(t.id,roles,photoCoatPart)}<b>${t.name}</b><small>${t.description}</small></button>`;}).join('');
 $('#photoCoatRoleSection').hidden=!type;$('#photoCoatStyleNote').textContent=type?`${partName}에 기본 도안과 사진 털색을 입혀요. 도안의 얼룩 위치는 사진과 다를 수 있어요. 사진 위치를 반영하려면 ‘사진 무늬’를 골라주세요.`:'사진의 털색과 무늬 위치를 모델 비율에 맞춰 반영해요. 사진에 가려진 면은 추정하며, 사진 영역을 맞추면 더 정확해져요.';
 $('#photoCoatRoleSection h3').textContent=`${partName} 색 고르기`;
 if(!type){$('#photoCoatRoles').replaceChildren();return;}
 const roles=cache[type.id]||NyangCoatTemplates.defaults(type.id,colors);
 $('#photoCoatRoles').innerHTML=type.roles.map(([key,label])=>`<fieldset class="coat-role"><legend>${partName} ${label} <small>${colors.includes(roles[key])?'사진에서 추출한 색':'직접·보조색'}</small></legend><div class="coat-role-options" role="group" aria-label="${partName} ${label} 색 고르기">${colors.map((color,i)=>`<button type="button" data-coat-role="${key}" data-coat-color="${color}" style="--coat-chip:${color}" aria-pressed="${roles[key]===color}" aria-label="${partName} ${label}에 사진 털색 ${i+1} 사용" title="사진 털색 ${i+1} · ${color}"><i></i><span>사진 ${i+1}</span></button>`).join('')}<label class="coat-custom-color">직접 선택<input type="color" value="${roles[key]}" data-coat-custom="${key}" aria-label="${partName} ${label} 직접 색 선택"></label></div></fieldset>`).join('');
 $('#photoCoatRoleNote').textContent=photoCoatPart==='body'?'몸통의 무늬와 색은 얼굴과 별도로 고를 수 있어요. 단색을 고르면 몸 전체 색도 바꿀 수 있어요.':'입 주변의 밝은 털은 실제 모델의 입 위치에 맞춰요. 사진에 없는 색은 직접·보조색으로 표시해요.';
}
function refreshPhotoCoat(){
 if(!photoCoatSource||!photoFurDraft)return;const palette=composeCurrentPhotoCoat();if(!palette)return;renderPhotoPatternControls(palette);previewPhotoPalette(palette);renderPhotoCost();
}
function updatePhotoCoatSourcePalette(palette){photoCoatSource=NyangFur.sanitizePalette(palette);photoCoatPhotoAvailable=!!NyangCoatTemplates.sourceMap(photoCoatSource);refreshPhotoCoat();}
function initPhotoCoatPicker(){
 $('#useSavedFurColors').addEventListener('click',useSavedPhotoCoat);
 document.querySelectorAll('[data-coat-part]').forEach(b=>b.addEventListener('click',()=>{photoCoatPart=b.dataset.coatPart;renderPhotoCoatPicker(photoFurDraft.palette);renderPhotoPatternControls(photoFurDraft.palette);if(photoCoatCurrentStyle()==='photo')selectPhotoRegion(photoCoatPart);}));
 $('#matchBodyToHead').addEventListener('click',()=>{photoCoatBodyLinked=true;refreshPhotoCoat();});
 $('#photoCoatStyles').addEventListener('click',e=>{const b=e.target.closest('[data-coat-style]');if(!b||b.disabled||!photoCoatSource)return;const id=b.dataset.coatStyle;if(id!=='photo'&&!NyangCoatTemplates.get(id))return;if(id===photoCoatCurrentStyle()&&(photoCoatPart==='head'||!photoCoatBodyLinked))return;const colors=NyangCoatTemplates.sourceColors(photoCoatSource,photoFurDraft.swatches);if(photoCoatPart==='body'){photoCoatBodyIndependent();photoCoatBodyStyle=id;if(id!=='photo')photoCoatBodyRoles[id]??=NyangCoatTemplates.defaults(id,colors);}else{photoCoatStyle=id;if(id!=='photo')photoCoatRoleCache[id]??=NyangCoatTemplates.defaults(id,colors);}refreshPhotoCoat();$(`[data-coat-style="${id}"]`)?.focus({preventScroll:true});setPhotoStatus(`${photoCoatPart==='head'?'얼굴':'몸통'} 무늬를 바꿨어요. 색도 따로 골라보세요.`);});
 const setRole=(role,color)=>{if(!NyangCoatTemplates.get(photoCoatCurrentStyle()))return;if(photoCoatPart==='body')photoCoatBodyIndependent();const cache=photoCoatPart==='body'?photoCoatBodyRoles:photoCoatRoleCache;cache[photoCoatCurrentStyle()][role]=color;refreshPhotoCoat();};
 $('#photoCoatRoles').addEventListener('click',e=>{const b=e.target.closest('[data-coat-role]');if(!b)return;setRole(b.dataset.coatRole,b.dataset.coatColor);$(`[data-coat-role="${b.dataset.coatRole}"][data-coat-color="${b.dataset.coatColor}"]`)?.focus({preventScroll:true});});
 $('#photoCoatRoles').addEventListener('change',e=>{const input=e.target.closest('[data-coat-custom]');if(input&&/^#[0-9a-f]{6}$/i.test(input.value))setRole(input.dataset.coatCustom,input.value);});
}
