/* Colón en Tinta — generador de torneos */
(function (w) {
  'use strict';

  const decodificar = v => String(v ?? '').replace(/&(?:#[0-9]+|#x[0-9a-f]+|[a-z][a-z0-9]+);/gi, entidad => {
    const texto = document.createElement('textarea');
    texto.innerHTML = entidad;
    return texto.value;
  });

  const e = v => decodificar(v).replace(/[&<>"']/g, c => ({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  }[c]));

  const key = r => Array.isArray(r) ? r[0] : r;
  const colon = r => key(r) === 'Colón' || key(r) === 'colon';

  function club(r) {
    const k = key(r), db = w.rsClubes || {};
    const c = db[k] || (colon(r) ? db['Colón'] || db.colon : null);
    if (!c) throw new Error('Club no encontrado: ' + k);
    return {...c, nombre: (Array.isArray(r) && c['nombreAlternativo'+r[1]]) || c.nombre || (colon(r) ? 'Colón' : k)};
  }

  const name = r => e(club(r).nombre);

  function nombreFixture(r) {
  const nombre = club(r).nombre;
  const partes = nombre.match(/^(.*?)\s*(\([^()]+\))$/);

  return partes && decodificar(nombre).length > 24
    ? `${e(partes[1])}<span class="m-localidad">${e(partes[2])}</span>`
    : e(nombre);
}
  
  function esc(r, tipo) {
    const c = club(r);
    const url = e(c.escudo);
    if (!url) return '';

    const fixture = tipo === 'escudo';
    const placa = tipo === 'eq-esc';

    const attrs = fixture
      ? ' width="1.2em" height="1.2em" style="display:block; filter: grayscale(70%);"'
      : placa && !colon(r)
        ? ' preserveAspectRatio="xMidYMid slice"'
        : '';

    const filtro = c.sinFiltro
      ? ''
      : placa
        ? ' filter="url(#white-to-alpha)"'
        : ' filter="url(#white-to-alpha-hard)"';

    const image = fixture
      ? 'x="0" y="0" width="100" height="100"'
      : placa
        ? 'width="100" height="100"' + filtro
        : 'x="-0.5" y="-0.5" width="101" height="101"' + filtro +
          (tipo === 'tp-esc' ? ' clip-path="url(#crop-escudo)"' : '');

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

        return `<td${colon(r)?' class="eq-colon"':''}><div class="eq-card">${item.marca?`<span class="eq-badge ${e(item.marca)}"></span>`:''}${esc(r,'eq-esc')}<div class="eq-nom${decodificar(club(r).nombre).length > 20 ? ' nombre-largo' : ''}">${name(r)}</div><div class="eq-ciu">${e(c.ciudad)}</div><div class="eq-pro">${e(c.provincia || c.pais)}</div></div></td>`;
      });

      let rows = '';
      for(let i=0;i<cells.length;i+=4) {
        rows += '<tr>'+cells.slice(i,i+4).join('')+'</tr>';
      }

      return `<div class="rotulo">${e(rotulo)} (${cells.length})</div><table class="equipos-tabla"><tbody>${rows}</tbody></table>`;
    }).join('');

    return title('🎽','Equipos')+tablas+(d.referencias?.length?`<div class="ref" role="note"><div class="ref-list">${d.referencias.map(([cl,t])=>`<div class="ref-item"><span class="ref-ico ${e(cl)}"></span><span>${e(t)}</span></div>`).join('')}</div></div>`:'');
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

  const banderas = {
    "Argentina": "https://i.postimg.cc/x1g0Q5Tk/Argentina.png",
    "Uruguay": "https://i.postimg.cc/g0cfKPpW/Uruguay.png",
    "Colombia": "https://i.postimg.cc/HnsfGHtx/Colombia.png",
    "Paraguay": "https://i.postimg.cc/1XyTZPs2/Paraguay.png",
    "Siria": "https://i.postimg.cc/cLL003Z2/Siria.png",
    "Venezuela": "https://i.postimg.cc/Yqff1pf8/Venezuela.png",
    "Chile": "https://i.postimg.cc/TwJwT2Q2/Chile.png",
    "Peru": "https://i.postimg.cc/zfhP0cGF/Peru.png",
    "Italia": "https://i.postimg.cc/7hgT9sT9/Italia.webp",
    "Ecuador": "https://i.postimg.cc/nzrpk0Cg/Ecuador.png",
    "Estados-Unidos": "https://i.postimg.cc/8zTYVsNs/Estados-Unidos.jpg"
  };

  function formaciones(m) {
    if(!m.formaciones) return '';

    return '<div class="match-subtitulo">FORMACIONES</div><div class="formaciones-grid">'+m.formaciones.map((f,i)=>'<div class="formacion">'+f.map(r=>{
      if(r==='SUPLENTES')return '<div class="suplentes-titulo">SUPLENTES</div>';

      const [num,n,pais,tarjetas,cambios]=r;

      return `<div class="fila${num==='DT'?' dt':''}"><span class="num">${e(num)}</span><span class="band">${banderas[pais]?`<svg width="1.2em" height="1.2em" viewBox="0 0 100 100"><image href="${e(banderas[pais])}" width="100" height="100"/></svg>`:''}</span><span class="${colon(i?m.visitante:m.local)?'nom':'nom-rival'}">${e(n)}</span>${tarjetas.length?`<span class="tarj">${tarjetas.map(c=>`<span class="card ${e(c.join(' '))}"></span>`).join('')}</span>`:''}${cambios.map(([tipo,min])=>`<span class="flecha-${e(tipo)}"></span><span class="cambio-min">${e(min)}</span>`).join('')}</div>`;
    }).join('')+'</div>').join('')+'</div>';
  }

  function tanda(m) {
    return !m.tanda?'':'<div class="match-subtitulo">PENALES</div><div class="pen-grid">'+m.tanda.map((g,i)=>`<div class="${colon(i?m.visitante:m.local)?'pen-colon':'pen-rival'}">${g.map(([n,c])=>`<div class="${e(c)}"><span class="pen-mark"></span><span class="pen-name">${e(n)}</span></div>`).join('')}</div>`).join('')+'</div>';
  }

  function golesMin(gs,r) {
    return '<div class="goles">'+(gs||[]).map(([min,n])=>`<div class="${colon(r)?'gol-colon':'gol-rival'}"><span class="gol-icon">⚽</span><span class="gol-min">${e(min.replace(/\s+P$/,''))}${/\s+P$/.test(min)?'<span class="gol-tipo penal">P</span>':''}</span><span class="gol-name">${e(n)}</span></div>`).join('')+'</div>';
  }

  function cuadro(d) {
    return '<div class="cd">'+title('⚔','Cuadro de desarrollo')+
      '<div class="cd-wrap"><div class="cd-bracket">'+
      d.cuadro.map(c=>`
        <div class="cd-col ${e(c.clase)}">
          <div class="cd-head">
            <div class="cd-head-etapa">${e(c.etapa)}</div>
            <div class="cd-head-fecha">${e(c.fecha)}</div>
          </div>
          ${c.partidos.map(([cl,rows])=>`
            <div class="cd-match ${e(cl)}">
              <div class="cd-box${c.idaVuelta?' cd-ida-vuelta':''}">
                ${rows.map(([r,a,b,p])=>{
                  const global = c.idaVuelta ? Number(a)+Number(b) : a;
                  const pen = c.idaVuelta ? p : b;

                  return `
                    <div class="cd-row">
                      <div class="cd-team${c.clase==='final' && d.campeon && key(r)===key(d.campeon.equipo)?' colon':''}">
                        ${esc(r,'cd-esc')}
                        <span class="cd-name">${name(r)}</span>
                      </div>
                      <div class="cd-score">
                        ${c.idaVuelta?`
                          <span class="cd-ida">${e(a)}</span>
                          <span class="cd-vuelta">${e(b)}</span>
                          <span class="cd-global">${e(global)}</span>
                        `:e(global)}
                        ${pen!=null?`<span class="cd-pen">(${e(pen)})</span>`:''}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      `).join('')+'</div></div>'+
      (d.notaCuadro?`<div class="cd-nota">${e(d.notaCuadro)}</div>`:'')+
      '</div>';
  }

  function partido(m) {
    const fecha=m.etapa?`<div class="fe-etapa"><span class="fe-etapa-nom">${e(m.etapa)}</span><span class="fe-etapa-fecha">${e(m.dia)}</span><span class="fe-etapa-estadio"><span class="estadio-ico"></span><span class="estadio-nom">${e(m.estadio)}</span></span></div>`:`<div class="match-dato"><span class="match-dato-fecha">${e(m.fecha)}° Fecha - ${e(m.dia)}${m.aclaracion?' - '+e(m.aclaracion):''}</span>${m.estadio?`<span class="match-dato-estadio"><span class="estadio-ico"></span><span class="estadio-nom">${e(m.estadio)}</span></span>`:''}</div>`;

    if(!m.local) return `<div class="ct-box libre-box">${fecha}<div class="match-libre">LIBRE</div></div>`;

    return `<div class="${m.etapa?'fe':'ct-box'}">${fecha}<details class="match-item"><summary><span class="match-row"><span class="match-local"><span class="m-name">${nombreFixture(m.local)}</span>${esc(m.local,'escudo')}</span><span class="match-score-box"><b class="match-score">${e(m.resultado)}</b>${m.penales?`<span class="match-score-pen">${e(m.penales)}</span>`:''}</span><span class="match-visita">${esc(m.visitante,'escudo')}<span class="m-name">${nombreFixture(m.visitante)}</span></span><span class="match-plus"></span></span></summary><div class="match-extra"><div class="match-extra-line"></div>${(m.tituloGoles != null || String(m.resultado).split('-').some(n => Number(n) > 0)) ? `<div class="match-subtitulo">${e(m.tituloGoles ?? 'GOLES')}</div>` : ''}<div class="goles-grid">${m.golesMin?golesMin(m.golesMin[0],m.local)+golesMin(m.golesMin[1],m.visitante):goles(m.goles?.[0],m.local)+goles(m.goles?.[1],m.visitante)}</div>${tanda(m)}${formaciones(m)}${m.extraHTML||''}</div></details></div>`;
  }

  function resumen(d) {
    let rows='';
    const n=d.resumenPorRueda;

    for(let i=0;i<d.fixture.length;i+=n) {
      const ms=d.fixture.slice(i,i+n);

      if(i)rows+=`<tr class="sep"><td colspan="${n}"></td></tr>`;

      rows+='<tr>'+ms.map(m=>`<th>${e(m.fecha)}</th>`).join('')+'</tr><tr class="lv">'+ms.map(m=>m.local?`<td>${colon(m.local)?'L':'V'}</td>`:'<td class="libre">LIBRE</td>').join('')+'</tr><tr class="res">'+ms.map(m=>{
        if(!m.local)return '<td class="libre"></td>';
        const [a,b]=m.resultado.split('-').map(Number), diff=(a-b)*(colon(m.local)?1:-1);
        return diff>0?'<td class="ok">✓</td>':diff<0?'<td class="per">X</td>':'<td class="emp">–</td>';
      }).join('')+'</tr>';
    }

    return title('📜','Resumen PxP')+`<table class="pxp"><tbody>${rows}</tbody></table>`;
  }

  function posiciones(d) {
    const rows=d.posiciones.map(([p,r,pt,pj,g,em,pe,gf,gc,dif,...extras])=>{
      const marca=extras.find(x=>x && !/^\(\d+\)$/.test(x));
      const referencia=extras.find(x=>/^\(\d+\)$/.test(x));

      return `<tr class="${colon(r)?'colon':'rival'}${d.campeon && key(r)===key(d.campeon.equipo)?' tp-campeon':''}">
        <td class="tp-pos${marca?' '+e(marca):''}">${e(p)}</td>
        <td class="tp-equipo${decodificar(club(r).nombre).length > 24 ? ' nombre-largo' : ''}">${esc(r,'tp-esc')} ${name(r)}${referencia?` <span class="tp-referencia">${e(referencia)}</span>`:''}</td>
        ${[pt,pj,g,em,pe,gf,gc,dif].map((v,i)=>`<td class="tp-c${i===0?' tp-ptos':''}">${e(v)}</td>`).join('')}
      </tr>`;
    }).join('');

    return title('📊',d.tituloPosiciones || 'Tabla de Posiciones')+`<table class="tp"><colgroup>${['pos','eq','pt','pj','g','e','p','gf','gc','dif'].map(c=>`<col class="${c}">`).join('')}</colgroup><thead><tr>${['Pos.','Equipo','Ptos.','PJ','G','E','P','GF','GC','Dif.'].map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${rows}</tbody><tfoot>${(d.referenciasPosiciones||[]).map(t=>`<tr><td colspan="10">${e(t)}</td></tr>`).join('')}</tfoot></table>`;
  }
  function fotografia(f) {
    if (!f || !f.url) return '';

    const logo = "";

    return `
      <figure class="foto-historica">
        <div class="foto-marco">
          <div class="foto-marco-interior">
            <img class="foto-imagen" src="${e(f.url)}" alt="${e(f.epigrafe)}" loading="lazy">
            ${logo?`<img class="foto-logo" src="${e(logo)}" alt="Colón en Tinta">`:''}
          </div>
        </div>
        ${f.epigrafe?`<figcaption class="foto-epigrafe">${e(f.epigrafe)}</figcaption>`:''}
        ${f.credito?`<div class="foto-credito">Foto: ${e(f.credito)}</div>`:''}
      </figure>
    `;
  }

  function nota(n) {
    return `<div class="nota ${e(n.tipo)}">
      <div class="nota-tit">${e(n.titulo)}</div>
      ${n.texto?`<div class="nota-texto">${e(n.texto)}</div>`:''}
      ${(n.equipos||[]).map(x=>`
        <div class="nota-eq">
          <span class="nota-eq-main">
            ${esc(x.equipo,'nota-esc')}${name(x.equipo)}
          </span>
          <span class="nota-eq-motivo">${e(x.motivo)}</span>
        </div>
      `).join('')}
    </div>`;
  }

  function fase(d) {
    let html='';

    if(d.fixture)
      html+=title('📅',d.tituloFixture || 'Fixture')+
        d.fixture.map(partido).join('');

    if(d.notaFixture)
      html+=nota(d.notaFixture);

    if(d.fixture && d.resumenPorRueda>0)
      html+=resumen(d);

    if(d.posiciones)
      html+=posiciones(d);
    if(d.notaPosiciones)
      html+=nota(d.notaPosiciones);
    return html;

    return html;
  }

  function renderizar(id,d) {
    const root=typeof id==='string'?document.getElementById(id):id;

    if(!root) throw new Error('Contenedor de torneo no encontrado');

    try {
      let html='';

      if(d.fotoInicial)html+=fotografia(d.fotoInicial);

      if(d.formato)html+=`<div class="sec">${title('📘','Formato')}<div class="sec-item">${e(d.formato.cantidad).replace('🎽', '<span class="formato-camiseta">🎽</span>')}</div>${d.formato.parrafos.map(t=>`<div class="sec-p">${t}</div>`).join('')}</div>`;

      if(d.equipos)html+=equipos(d);

      if(d.notaEquipos)html+=`<div class="cd-nota">${e(d.notaEquipos)}</div>`;

      html+=fase(d);

      for(const f of d.fases||[])
        html+=fase(f);

      if(d.cuadro)html+=cuadro(d);

      if(d.eliminatorias)
      html+=title('⚔️',d.tituloEliminatorias || 'Fase Eliminatoria')+d.eliminatorias.map(partido).join('');

      for(const n of d.notas||[])
        html+=nota(n);

      if(d.campeon) {
        const c=d.campeon;
        html+=`<div class="campeon"><div class="tit"><span class="campeon-icono${c.categoria === 2 ? ' plata' : ''}">${c.categoria === 2 ? '🏆' : '🏆⭐'}</span><span class="club">${esc(c.equipo,'esc')} ${name(c.equipo)}</span><span class="detalle"><i>${e(c.detalle)}</i></span></div><div class="torneo"><i>${e(c.torneo)}</i></div></div>`;
      }

      if(d.fotoFinal)html+=fotografia(d.fotoFinal);

      root.innerHTML=html;

    }catch(err) {
      root.textContent='No se pudo cargar el torneo: '+err.message;
      throw err;
    }
  }

  w.rsTorneos={renderizar,club};
})(window);
