// at start: the manuals already on this iPad, and any still being read pick up where they left off
(async()=>{try{await lmDb();LM.ok=true;LM.list=(await lmTx(['meta'],'readonly',s=>s('meta').getAll()))||[];lmSync();
  LM.list.filter(m=>m.status!=='ready'&&m.status!=='failed').forEach(m=>lmQueue(m.id))}catch(e){LM.ok=false;lmRender()}})();

