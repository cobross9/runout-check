const tick=()=>{try{if(navigator.vibrate)navigator.vibrate(8)}catch(e){}};
/* Column layout for wide screens. Sections that show results go right; everything else stays left. On phones the original order is restored. */
const OUT_H2=['Pressure map, live','Where the pressure is going','Diagnosis','This run, live','What would fix it','Numbers','Manuals','Derived','Ranked causes','Communicating systems','Fault codes'];
const wideMQ=mqOnce('(min-width:760px)')||{matches:innerWidth>=760};
function layoutCols(){
  document.querySelectorAll('.screen').forEach(sc=>{
    if(sc.id==='scrBuild')return;
    if(!sc.__orig)sc.__orig=[...sc.children];
    const wide=wideMQ.matches;
    if(wide&&!sc.classList.contains('cols')){
      const cin=document.createElement('div'),cout=document.createElement('div');cin.className='col in';cout.className='col out';
      sc.__orig.forEach(el=>{const h=el.querySelector(':scope>h2');const out=el.classList.contains('readout')||el.id==='pdfView'||(h&&OUT_H2.includes(h.textContent.trim()));(out?cout:cin).appendChild(el)});
      sc.append(cin,cout);sc.classList.add('cols');
    } else if(!wide&&sc.classList.contains('cols')){
      sc.__orig.forEach(el=>sc.appendChild(el));sc.querySelectorAll(':scope>.col').forEach(c=>c.remove());sc.classList.remove('cols');
    }
  });
}
layoutCols();{const f=()=>{layoutCols();render()};wideMQ.addEventListener?wideMQ.addEventListener('change',f):wideMQ.addListener&&wideMQ.addListener(f)}
