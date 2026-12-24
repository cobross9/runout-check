$('bCopy').addEventListener('click',async()=>{const t=buildSheet();try{await navigator.clipboard.writeText(t);$('bCopyStatus').textContent='Copied.'}catch(e){$('bCopyStatus').textContent=t}});

