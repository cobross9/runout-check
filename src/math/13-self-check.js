/* the reference cases: pure inputs only (nothing read off the drawing), so the same numbers come out on every device */
function formulaCases(){const F=FORMULAS,withKeys=(o,fn)=>{const keep={};for(const k in o){keep[k]=S[k];S[k]=o[k]}try{return fn()}finally{Object.assign(S,keep)}},
    RUNKEYS0=['cfm','mat','dia','rw','rh','len','stretch','sag','cut','kinks','collar','path','wyes','wyeLeg','tdia','tlen','tcfm','tcond','zdamp','down','damper','bend1','bend2','bend45','boot','fr','avail','kink','boardf','reg'],
    run0={};RUNKEYS0.forEach(k=>{run0[k]=S_INIT[k]});
  return {
    'friction 100 CFM 6"':F.airflow.frictionRate.fn(100,6),'friction 900 CFM 16"':F.airflow.frictionRate.fn(900,16),
    'airflow 0.08 6"':F.airflow.cfmAtFriction.fn(0.08,6),'airflow 0.10 8"':F.airflow.cfmAtFriction.fn(0.1,8),
    'compression 20%':F.pressure.flexCompression.fn(20,false),'compression 20% with sag':F.pressure.flexCompression.fn(20,true),'compression 50% with sag':F.pressure.flexCompression.fn(50,true),
    'sag slight 6"':F.pressure.flexSag.fn(6,1),'sag heavy 6"':F.pressure.flexSag.fn(6,2),'sag heavy 18"':F.pressure.flexSag.fn(18,2),
    'fitting column 640 fpm':F.velocity.fittingColumn.fn(640),'flex capacity 6"':F.dimensions.flexCapacity.fn(6),'flex capacity 14"':F.dimensions.flexCapacity.fn(14),
    'rect equivalent 8×8':F.dimensions.rectEquivalent.fn(8,8),'rect equivalent 10×20':F.dimensions.rectEquivalent.fn(10,20),'round area 7"':F.dimensions.roundArea.fn(7),
    'wye for 150 + 120':F.dimensions.wyeSizing.fn([150,120]).join('/'),
    'supply run 6" 20 ft at 0.10':withKeys({kink:40},()=>F.airflow.supplyRun.fn(0.10,{dia:6,len:20,comp:0,sag:0,kinks:0,bends:1})),
    'supply run 7" 30 ft, 15%, kinked':withKeys({kink:40},()=>F.airflow.supplyRun.fn(0.08,{dia:7,len:30,comp:15,sag:1,kinks:1,bends:2})),
    'supply branch off a 10" wye':withKeys({kink:40},()=>F.airflow.supplyRun.fn(0.12,{dia:6,len:14,comp:0,sag:0,kinks:0,bends:1,wye:{tdia:10,tlen:8,tcond:1,tQ:300}})),
    'return 14" 15 ft at 0.05':withKeys({kink:40},()=>F.airflow.returnRun.fn(0.05,{dia:14,len:15,comp:0,sag:0,kinks:0,k:1.76})),
    'return 16" 25 ft, sagging, at 0.08':withKeys({kink:40},()=>F.airflow.returnRun.fn(0.08,{dia:16,len:25,comp:0,sag:3,kinks:1,k:1.76})),
    'closet return box at 0.04':withKeys({tons:3,cfmTon:400},()=>F.airflow.returnRun.fn(0.04,{grille:1})),
    'chase 10×24, butted, at 0.06':withKeys({kink:40},()=>F.airflow.returnChase.fn(0.06,{ch:[10,24],hook:'butt',flex:{dia:16,len:10,comp:0,sag:0,kinks:0,k:1.76}})),
    'runout screen 15% squeezed, sagging, one kink':withKeys({...run0,stretch:2,sag:1,kinks:1},()=>F.airflow.runoutScreen.fn(true).Q),'runout screen hung right':withKeys(run0,()=>F.airflow.runoutScreen.fn(false).Q),
    'runout screen off a wye':withKeys({...run0,path:'wye',wyes:2,wyeLeg:'branch'},()=>F.airflow.runoutScreen.fn(false).Q),
    'pressure drop 300 CFM 8" 50 ft flex':F.pressure.drop.fn(300,8,1.76,50)}}
/* what this engine computes for those cases (v105's math, captured when the formulas were frozen) */
const FORMULA_REF=Object.freeze({"friction 100 CFM 6\"":0.08244378369998723,"friction 900 CFM 16\"":0.038256236000361016,"airflow 0.08 6\"":98.50676023356488,"airflow 0.10 8\"":234.80491928491134,"compression 20%":2.466666666666667,"compression 20% with sag":2.7,"compression 50% with sag":5.7,"sag slight 6\"":1.05,"sag heavy 6\"":1.33,"sag heavy 18\"":1.6,"fitting column 640 fpm":600,"flex capacity 6\"":85,"flex capacity 14\"":775,"rect equivalent 8×8":8.745322718638631,"rect equivalent 10×20":15.233748659260966,"round area 7\"":0.26725354171163174,"wye for 150 + 120":"10/8/8","supply run 6\" 20 ft at 0.10":53.86825428109006,"supply run 7\" 30 ft, 15%, kinked":40.841247237839916,"supply branch off a 10\" wye":38.94746071008925,"return 14\" 15 ft at 0.05":415.45912026910037,"return 16\" 25 ft, sagging, at 0.08":633.7524169168458,"closet return box at 0.04":1200,"chase 10×24, butted, at 0.06":881.9314914181264,"runout screen 15% squeezed, sagging, one kink":64.62830061118933,"runout screen hung right":85.17318855268037,"runout screen off a wye":70.15652185542947,"pressure drop 300 CFM 8\" 50 ft flex":0.1436517095860352});
function checkFormulas(){const got=formulaCases(),bad=[];if(!FORMULA_REF)return {ok:true,bad,got};
  for(const k of Object.keys(FORMULA_REF)){const a=got[k],b=FORMULA_REF[k];const same=typeof b==='number'?typeof a==='number'&&Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(b)):a===b;if(!same)bad.push(k)}
  if(bad.length)console.warn('Runout Check: the duct math no longer matches its reference values:',bad);return {ok:!bad.length,bad,got}}

