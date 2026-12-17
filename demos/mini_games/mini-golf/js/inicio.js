/* ===== arranque ===== */
{let u=0;while(u<RUTA.length-1&&abiertoRuta(u+1))u++;nodoSel=u}
cargar(0);modo='titulo';['bReiniciar','bDeshacer','bPista','bPelotas','bAjustes','bMenu','bBorrar'].forEach(x=>$(x).hidden=true);
$('hNivel').innerHTML='<b>Mini Golf</b> Salta Islas';$('hCh2').innerHTML='';$('hGemas').textContent='';$('hViento').style.display='none';$('pista').textContent='';
ajustar();solicitarBucle();
document.fonts&&document.fonts.ready.then(ajustar);

