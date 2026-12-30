/* FRANCITEC — secção CONSULTAR CURSOS E PREÇOS (v2.0) */
(function(){
  var SD=window.CURSOS_DADOS, ENG=window.SPI_PROMO;
  var filtroModalidade='todos', filtroEstado='todos', busca='';
  function carregar(){
    fetch('https://spi-francitec.onrender.com/api/public/cursos',{cache:'no-store'})
      .then(function(r){return r.json();})
      .then(function(j){
        if(j&&j.dados){
          var srv=j.dados, sd=window.CURSOS_DADOS;
          window.CURSOS_DADOS_SEED=window.CURSOS_DADOS_SEED||JSON.parse(JSON.stringify(sd));
          var tem=(srv.cursos&&srv.cursos.length)||(srv.galeria&&srv.galeria.length);
          if(tem){
            sd.galeria=(srv.galeria&&srv.galeria.length)?srv.galeria:(sd.galeria||[]);
            if(srv.cursos&&srv.cursos.length){
              var sementes=(window.CURSOS_DADOS_SEED||sd).cursos||[];
              sd.cursos=srv.cursos.map(function(sc){
                var base=sementes.find(function(x){return x.id===sc.id;});
                var variantes=(sc.variantes||[]).slice();
                (base&&base.variantes||[]).forEach(function(v){
                  if(!variantes.some(function(x){return x.modalidade===v.modalidade;}))variantes.push(v);
                });
                sc.variantes=variantes;
                return sc;
              });
              sd.promocoes=srv.promocoes||[];
            }
            sd.historico=srv.historico&&srv.historico.length?srv.historico:(sd.historico||[]);
            if(srv.contactos&&srv.contactos.whatsapp)sd.contactos=srv.contactos;
            try{document.dispatchEvent(new Event('cursos-dados-carregados'));}catch(e){}
            render();
          }
        }
      })
      .catch(function(){ render(); });
  }
  function passamFiltro(){
    var cursos=window.CURSOS_DADOS.cursos||[], lista=[], vistos={};
    cursos.forEach(function(c){
      if(!c.disponivel)return;
      var modalidades=[{nome:c.modalidade,duracao:c.duracao,base:true}].concat((c.variantes||[]).map(function(v){
        return {nome:v.modalidade,duracao:v.duracao||c.duracao,base:false};
      }));
      modalidades.forEach(function(m){
        var isSabado=String(m.nome||'').toLowerCase().indexOf('sábado')>=0;
        var isSemana=String(m.nome||'').toLowerCase().indexOf('segunda')>=0;
        if(filtroModalidade==='semana'&&!isSemana)return;
        if(filtroModalidade==='sabado'&&!isSabado)return;
        if(filtroModalidade==='todos'&&!isSemana&&!isSabado)return;
        var chave=(c.nome+'|'+m.nome).toLowerCase();
        if(vistos[chave])return;
        var info=ENG.preco(window.CURSOS_DADOS,c.id,m.base?undefined:m.nome);
        var pr=info&&info.promocao, estado=pr?ENG.estado(pr):'NORMAL';
        if(filtroEstado==='promocao'&&estado!=='ACTIVA')return;
        if(filtroEstado==='normal'&&estado==='ACTIVA')return;
        if(filtroEstado==='futuras'&&estado!=='AGENDADA')return;
        if(filtroEstado==='terminadas'&&estado!=='TERMINADA')return;
        if(busca&&(c.nome+' '+(c.categoria||'')+' '+(c.descricao||'')).toLowerCase().indexOf(busca)<0)return;
        vistos[chave]=true;
        lista.push({curso:c,modalidade:m.nome,duracao:m.duracao,base:m.base});
      });
    });
    return lista;
  }
  function ficha(item){
    var c=item.curso, modalidade=item.modalidade;
    var info=ENG.preco(window.CURSOS_DADOS,c.id,item.base?undefined:modalidade);
    var h='<div class="cz-card" data-id="'+c.id+'">'
      +(c.imagem?'<img class="cz-img" src="'+c.imagem+'" alt="'+c.nome+'" style="width:100%;height:120px;object-fit:cover;border-radius:10px;margin-bottom:10px">':'')
      +'<div class="cz-nome">'+c.nome+'</div>'
      + '<div class="cz-meta">'+(c.categoria||'')+' · '+item.duracao+' · '+modalidade+'</div>';
    if(info.estado==='PROMOCAO'){
      h+='<div class="cz-precos"><span class="cz-normal-riscado">'+ENG.fmt(info.normalMensalidade)+'</span>'
        +'<span class="cz-promo">'+ENG.fmt(info.mensalidade)+'/mês</span></div>'
        +'<div class="cz-poupanca">Poupa '+ENG.fmt(info.poupanca)+' · válido até '+ENG.dataBR(info.fim)+'</div>'
        +'<span class="cz-badge cz-ativa">PROMOÇÃO ACTIVA</span>';
    }else{
      h+='<div class="cz-precos"><span class="cz-promo">'+ENG.fmt(info.mensalidade)+'/mês</span></div>';
      var prF=(window.CURSOS_DADOS.promocoes||[]).filter(function(p){return (p.cursoId===c.id||p.cursoId==='*')&&ENG.estado(p)!=='ACTIVA';});
      if(prF.length)h+='<span class="cz-badge">'+ENG.estado(prF[0])+(prF[0].inicio&&ENG.estado(prF[0])==='AGENDADA'?' desde '+ENG.dataBR(prF[0].inicio):'')+'</span>';
    }
    h+='<div class="cz-insc">Inscrição: '+ENG.fmt(info.inscricao)+(c.taxaCertificado?' · Certificado: '+ENG.fmt(c.taxaCertificado):'')+'</div>';
    if(c.horarios)h+='<div class="cz-cond">🕒 '+(modalidade==='Aos sábados'?'Aulas aos sábados':c.horarios)+'</div>';
    if(c.descricao)h+='<div class="cz-desc">'+c.descricao+'</div>';
    if(modalidade==='Aos sábados'){
      h+='<div class="cz-cond">Inscrição: '+ENG.fmt(info.inscricao)+' · Mensalidade: '+ENG.fmt(info.mensalidade)+'/mês · Duração: '+item.duracao+'</div>';
      if(c.taxaCertificado)h+='<div class="cz-cond">Certificado: '+ENG.fmt(c.taxaCertificado)+' (em duas prestações)</div>';
    }else if(c.condicoes){
      h+='<div class="cz-cond">'+c.condicoes+'</div>';
    }
    h+='<a class="cz-btn" target="_blank" rel="noopener" href="'+ENG.whatsapp(c,info,modalidade)+'">Inscrever-me — '+modalidade+'</a>'
      +'<div class="cz-nota">Ao clicar, o WhatsApp abre com os dados do curso. Não precisa de copiar o número; a secretaria confirma a inscrição.</div></div>';
    return h;
  }
  function tabelaNormais(){
    var box=document.getElementById('cz-tabela-normais');if(!box)return;
    var linhas=(window.CURSOS_DADOS.cursos||[]).filter(function(c){return c.disponivel!==false;}).map(function(c){
      var info=ENG.preco(window.CURSOS_DADOS,c.id);
      var est=info.estado==='PROMOCAO'?'<span class="cz-badge cz-ativa">PROMOÇÃO '+ENG.dataBR(info.fim)+'</span>':'<span class="cz-badge">Preço normal</span>';
      return '<tr><td class="cz-tnome">'+c.nome+'</td><td>'+c.duracao+'</td><td>'+c.modalidade+'</td>'
        +'<td class="cz-tnum">'+ENG.fmt(info.normalMensalidade)+'</td>'
        +'<td class="cz-tnum">'+ENG.fmt(info.normalInscricao)+'</td>'
        +'<td class="cz-tnum">'+(c.taxaCertificado?ENG.fmt(c.taxaCertificado):'—')+'</td>'
        +'<td>'+(info.estado==='PROMOCAO'?'<b style="color:#1a7a3f">'+ENG.fmt(info.mensalidade)+'</b>':'<b>'+ENG.fmt(info.mensalidade)+'</b>')+'</td>'
        +'<td>'+est+'</td></tr>';
    }).join('');
    box.innerHTML='<div class="cz-twrap"><table><tr><th>Curso</th><th>Duração</th><th>Modalidade</th><th>Mensalidade normal</th><th>Inscrição normal</th><th>Certificado</th><th>Agora</th><th>Estado</th></tr>'+linhas+'</table></div>'
      +'<p class="cz-nota">Tabela completa de preços normais. Durante a campanha, a coluna «Agora» mostra o valor promocional — terminada a promoção, o normal volta a valer automaticamente.</p>';
  }
  function render(){
    tabelaNormais();
    var box=document.getElementById('cz-resultados');if(!box)return;
    var lista=passamFiltro();
    box.innerHTML=lista.length?lista.map(ficha).join(''):'<p class="cz-vazio">Nenhum curso encontrado. Tente outro termo ou filtro.</p>';
    var cont=document.getElementById('cz-contagem');
    if(cont)cont.textContent=lista.length+' curso(s) · dados actualizados automaticamente';
  }
  document.addEventListener('input',function(e){
    if(e.target&&e.target.id==='cz-busca'){busca=e.target.value.toLowerCase().trim();render();}
  });
  document.addEventListener('click',function(e){
    var m=e.target.closest('[data-cz-filtro]');
    var st=e.target.closest('[data-cz-estado]');
    if(!m&&!st)return;
    if(m){
      filtroModalidade=m.dataset.czFiltro;
      document.querySelectorAll('[data-cz-filtro]').forEach(function(x){
        var ativo=x===m;
        x.style.background=ativo?'var(--navy, #0a2540)':'';
        x.style.color=ativo?'var(--gold, #f5b800)':'';
        x.style.borderColor=ativo?'var(--gold, #f5b800)':'';
      });
    }
    if(st){
      filtroEstado=st.dataset.czEstado;
      document.querySelectorAll('[data-cz-estado]').forEach(function(x){
        var ativo=x===st;
        x.style.background=ativo?'var(--navy, #0a2540)':'';
        x.style.color=ativo?'var(--gold, #f5b800)':'';
        x.style.borderColor=ativo?'var(--gold, #f5b800)':'';
      });
    }
    render();
  });
  /* O catálogo e os preços oficiais são carregados do ficheiro local js/cursos-dados.js. */
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render);else render();
})();
