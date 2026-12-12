/* Colón en Tinta — generador de torneos */
(function (w) {
  'use strict';
  const decodificar = v => String(v ?? '').replace(/&(?:#[0-9]+|#x[0-9a-f]+|[a-z][a-z0-9]+);/gi, entidad => {
  const texto = document.createElement('textarea');
  texto.innerHTML = entidad;
  return texto.value;
});
const e = v => decodificar(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const key = r => Array.isArray(r) ? r[0] : r;
  const colon = r => key(r) === 'Colón' || key(r) === 'colon';
  function club(r) {
    const k = key(r), db = w.rsClubes || {};
    const c = db[k] || (colon(r) ? db['Colón'] || db.colon : null);
    if (!c) throw new Error('Club no encontrado: ' + k);
    return {...c, nombre: (Array.isArray(r) && c['nombreAlternativo'+r[1]]) || c.nombre || (colon(r) ? 'Colón' : k)};
  }
  const name = r => e(club(r).nombre);
  function esc(r, tipo) {
    const url = e(club(r).escudo);
    if (!url) return '';
    const fixture = tipo === 'escudo', placa = tipo === 'eq-esc';
    const attrs = fixture ? ' width="1.2em" height="1.2em" style="display:block; filter: grayscale(70%);"' : placa && !colon(r) ? ' preserveAspectRatio="xMidYMid slice"' : '';
    const image = fixture ? 'x="0" y="0" width="100" height="100"' : placa ? 'width="100" height="100" filter="url(#white-to-alpha)"' : 'x="-0.5" y="-0.5" width="101" height="101" filter="url(#white-to-alpha-hard)"' + (tipo === 'tp-esc' ? ' clip-path="url(#crop-escudo)"' : '');
    return `<span class="${tipo}"><svg viewBox="0 0 100 100"${attrs}><image href="${url}" ${image}/></svg></span>`;
  }
  const title = (ico,t) => `<div class="sec-tit"><span class="ico">${ico}</span><span class="txt">${e(t)}</span></div>`;
  function equipos(d) {
    const grupos = Array.isArray(d.equipos)
      ? [["Participantes", d.equipos]]
      : Object.entries(d.equipos);

    const tablas = grupos.map(([rotulo, lista]) => {
      const cells = lista.map(item => {
        if (Array.isArray(item)) {
          const [id, segundo, tercero] = item;
          item = {
            equipo: typeof segundo === 'number' ? [id, segundo] : id,
            marca: typeof segundo === 'string' ? segundo : tercero
          };
        }

        const r = item.equipo ?? item, c = club(r);

        return `<td${colon(r)?' class="eq-colon"':''}><div class="eq-card">${item.marca?`<span class="eq-badge ${e(item.marca)}"></span>`:''}${esc(r,'eq-esc')}<div class="eq-nom">${name(r)}</div><div class="eq-ciu">${e(c.ciudad)}</div><div class="eq-pro">${e(c.provincia || c.pais)}</div></div></td>`;
      });

      let rows = '';
      for (let i = 0; i < cells.length; i += 4) {
        rows += '<tr>' + cells.slice(i, i + 4).join('') + '</tr>';
      }

      return `<div class="rotulo">${e(rotulo)} (${cells.length})</div><table class="equipos-tabla"><tbody>${rows}</tbody></table>`;
    }).join('');

    return title('🎽','Equipos') + tablas + (d.referencias?.length?`<div class="ref" role="note"><div class="ref-list">${d.referencias.map(([cl,t])=>`<div class="ref-item"><span class="ref-ico ${e(cl)}"></span><span>${e(t)}</span></div>`).join('')}</div></div>`:'');
  }
  function goles(gs,r) {
  const cl = colon(r) ? 'gol-colon' : 'gol-rival';

  return `<div class="goles">${(gs || []).map(g => {

    if (typeof g === 'string') {
      g = {nombre: g};
    } else if (Array.isArray(g)) {
      const [nombre, ...marcas] = g;

      g = {
        nombre,
        marcas: marcas.map(t => [
          /^\d*P$/i.test(t) ? 'penal' :
          t === 'EC' ? 'en-contra' : '',
          t
        ])
      };
    }

    const badges = (g.marcas || []).map(([c,t]) =>
      `<span class="gol-tipo${c ? ' ' + e(c) : ''}">${e(t)}</span>`
    ).join('');

    return `<div class="${cl}"><span class="gol-icon">⚽</span>${g.minuto != null ? `<span class="gol-min">${e(g.minuto)}</span>` : ''}<span class="gol-name${g.penalAntiguo ? ' penal' : ''}">${e(g.nombre)}${badges}</span></div>`;

  }).join('') || `<div class="${cl}"></div>`}</div>`;
}
  function partido(m) {
    const fecha=`<div class="match-dato"><span class="match-dato-fecha">${e(m.fecha)}° Fecha - ${e(m.dia)}</span>${m.estadio?`<span class="match-dato-estadio"><span class="estadio-ico"></span><span class="estadio-nom">${e(m.estadio)}</span></span>`:''}</div>`;
    if(!m.local) return `<div class="ct-box libre-box">${fecha}<div class="match-libre">LIBRE</div></div>`;
    return `<div class="ct-box">${fecha}<details class="match-item"><summary><span class="match-row"><span class="match-local"><span class="m-name">${name(m.local)}</span>${esc(m.local,'escudo')}</span><span class="match-score-box"><b class="match-score">${e(m.resultado)}</b>${m.penales?`<span class="match-score-pen">${e(m.penales)}</span>`:''}</span><span class="match-visita">${esc(m.visitante,'escudo')}<span class="m-name">${name(m.visitante)}</span></span><span class="match-plus"></span></span></summary><div class="match-extra"><div class="match-extra-line"></div>${String(m.resultado).split('-').some(n => Number(n) > 0) ? '<div class="match-subtitulo">GOLES</div>' : ''}<div class="goles-grid">${goles(m.goles?.[0],m.local)}${goles(m.goles?.[1],m.visitante)}</div>${m.extraHTML||''}</div></details></div>`;
  }
  function resumen(d) {
    let rows=''; const n=d.resumenPorRueda;
    for(let i=0;i<d.fixture.length;i+=n){const ms=d.fixture.slice(i,i+n); if(i)rows+=`<tr class="sep"><td colspan="${n}"></td></tr>`;
      rows+='<tr>'+ms.map(m=>`<th>${e(m.fecha)}</th>`).join('')+'</tr><tr class="lv">'+ms.map(m=>m.local?`<td>${colon(m.local)?'L':'V'}</td>`:'<td class="libre">LIBRE</td>').join('')+'</tr><tr class="res">'+ms.map(m=>{if(!m.local)return '<td class="libre"></td>'; const [a,b]=m.resultado.split('-').map(Number), diff=(a-b)*(colon(m.local)?1:-1); return diff>0?'<td class="ok">✓</td>':diff<0?'<td class="per">X</td>':'<td class="emp">–</td>';}).join('')+'</tr>';
    } return title('📜','Resumen PxP')+`<table class="pxp"><tbody>${rows}</tbody></table>`;
  }
  function posiciones(d) {
    const rows=d.posiciones.map(([p,r,pt,pj,g,em,pe,gf,gc,dif,marca])=>`<tr class="${colon(r)?'colon':'rival'}${d.campeon && (Array.isArray(r)?r[0]:r)===(Array.isArray(d.campeon.equipo)?d.campeon.equipo[0]:d.campeon.equipo)?' tp-campeon':''}"><td class="tp-pos${marca?' '+e(marca):''}">${e(p)}</td><td class="tp-equipo">${esc(r,'tp-esc')} ${name(r)}</td>${[pt,pj,g,em,pe,gf,gc,dif].map((v,i)=>`<td class="tp-c${i===0?' tp-ptos':''}">${e(v)}</td>`).join('')}</tr>`).join('');
    return title('📊','Tabla de Posiciones')+`<table class="tp"><colgroup>${['pos','eq','pt','pj','g','e','p','gf','gc','dif'].map(c=>`<col class="${c}">`).join('')}</colgroup><thead><tr>${['Pos.','Equipo','Ptos.','PJ','G','E','P','GF','GC','Dif.'].map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${rows}</tbody><tfoot>${(d.referenciasPosiciones||[]).map(t=>`<tr><td colspan="10">${e(t)}</td></tr>`).join('')}</tfoot></table>`;
  }
  function renderizar(id,d) {
    const root=typeof id==='string'?document.getElementById(id):id;
    if(!root) throw new Error('Contenedor de torneo no encontrado');
    try {let html=''; if(d.formato)html+=`<div class="sec">${title('📘','Formato')}<div class="sec-item">${e(d.formato.cantidad)}</div>${d.formato.parrafos.map(t=>`<div class="sec-p">${e(t)}</div>`).join('')}</div>`;
      if(d.equipos)html+=equipos(d); if(d.fixture)html+=title('📅',d.tituloFixture || 'Fixture')+d.fixture.map(partido).join(''); if(d.resumenPorRueda>0)html+=resumen(d); if(d.posiciones)html+=posiciones(d);
      for(const n of d.notas||[])html+=`<div class="nota ${e(n.tipo)}"><div class="nota-tit">${e(n.titulo)}</div>${(n.equipos||[]).map(x=>`<div class="nota-eq"><span class="nota-eq-main">${esc(x.equipo,'nota-esc')}${name(x.equipo)}</span><span class="nota-eq-motivo">${e(x.motivo)}</span></div>`).join('')}</div>`;
      if(d.campeon){const c=d.campeon;html+=`<div class="campeon"><div class="tit"><span>🏆⭐</span><span class="club">${esc(c.equipo,'esc')} ${name(c.equipo)}</span><span class="detalle"><i>${e(c.detalle)}</i></span></div><div class="torneo"><i>${e(c.torneo)}</i></div></div>`;} root.innerHTML=html;
    }catch(err){root.textContent='No se pudo cargar el torneo: '+err.message; throw err;}
  }
  w.rsTorneos={renderizar,club};
})(window);
