// Browser-safe read-only view adapter. Selection is server-projected, never rerolled here.
const validPoint=p=>p&&Number.isFinite(p.x)&&p.x>=0&&p.x<=100&&Number.isFinite(p.y)&&p.y>=0&&p.y<=1;
const validGeometry=g=>g?.coordinateType==='SCHEMATIC'&&[g.start,g.control,g.end].every(validPoint);
export function reconstructionView(projection,mode='LIVE'){
  if(!['LIVE','ANALYSIS'].includes(mode)||projection?.version!=='GC-NCG-RECONSTRUCTION-1')throw new Error('BLOCKED_RECONSTRUCTION_VIEW');
  const {confirmed:c,annotation:a,source}=projection;
  if(!c||typeof c.description!=='string'||!source||!a||!Array.isArray(a.alternatives)||!['ILLUSTRATIVE','CONFIRMED_ONLY'].includes(a.status))throw new Error('BLOCKED_RECONSTRUCTION_VIEW');
  let paths=[],selectedLabel=null;
  if(a.status==='ILLUSTRATIVE'){
    const s=a.selected;
    if(!s||s.classification!=='ILLUSTRATIVE_NOT_OBSERVED'||!validGeometry(s.geometry))throw new Error('BLOCKED_RECONSTRUCTION_SELECTION');
    const family=a.alternatives.find(f=>f.familyId===s.familyId),variant=family?.variants?.find(v=>v.variantId===s.variantId);
    if(!variant||JSON.stringify(variant.geometry)!==JSON.stringify(s.geometry))throw new Error('BLOCKED_RECONSTRUCTION_SELECTION');
    selectedLabel=s.narration;
    if(mode==='LIVE')paths=[{familyId:s.familyId,variantId:s.variantId,depth:s.depth,lane:s.lane,geometry:s.geometry,selected:true}];
    else for(const f of a.alternatives){
      if(f.classification!=='SCHEMATIC_NOT_OBSERVED'||!Array.isArray(f.variants)||!f.variants.length)throw new Error('BLOCKED_RECONSTRUCTION_ALTERNATIVE');
      for(const v of f.variants){if(!validGeometry(v.geometry))throw new Error('BLOCKED_RECONSTRUCTION_ALTERNATIVE');paths.push({familyId:f.familyId,variantId:v.variantId,depth:f.depth??null,lane:f.lane,geometry:v.geometry,selected:v.variantId===s.variantId});}
    }
  }else if(a.selected!==null||a.alternatives.length!==0)throw new Error('BLOCKED_RECONSTRUCTION_SELECTION');
  return structuredClone({mode,source,confirmed:c,notice:a.notice,selectedLabel,paths,familyCount:a.alternatives.length,variantCount:a.alternatives.reduce((n,f)=>n+f.variants.length,0),
    alternatives:mode==='ANALYSIS'?a.alternatives:[]});
}
