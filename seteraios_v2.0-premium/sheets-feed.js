// Google Sheets is the single source of published messages; reading does not require sign-in.
(function(){
  "use strict";
  const config={sheetId:"1lV1bMZZE5krlzLt-itsGmade-zqPZ2bCZGqyTUxagPQ",gid:"707534079"};
  const text=v=>typeof v==="string"?v.trim():(v==null?"":String(v).trim());
  const header=v=>text(v).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  function dateMillis(value,formatted){
    let y,m,d;
    if(value instanceof Date && Number.isFinite(value.valueOf())){
      y=value.getFullYear();m=value.getMonth()+1;d=value.getDate();
    }else{
      const s=text(value);const google=s.match(/^Date\((\d{4}),(\d{1,2}),(\d{1,2})(?:,.*?)?\)$/);
      const iso=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      const br=(text(formatted)||s).match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
      if(google){y=+google[1];m=+google[2]+1;d=+google[3];}
      else if(iso){y=+iso[1];m=+iso[2];d=+iso[3];}
      else if(br){y=+br[3];m=+br[2];d=+br[1];}
    }
    if(!y||m<1||m>12||d<1||d>31)return null;
    const result=Date.UTC(y,m-1,d,15);
    const check=new Date(result);if(check.getUTCFullYear()!==y||check.getUTCMonth()!==m-1||check.getUTCDate()!==d)return null;
    return result;
  }
  function convert(response){
    if(!response||response.status!=="ok"||!Array.isArray(response.table?.rows))throw new Error("Planilha indisponível.");
    const cols=response.table.cols||[];
    const expected=["titulo","ser de luz","mensagem","data"];
    if(cols.length<4||expected.some((v,i)=>header(cols[i]?.label)!==v))throw new Error("Colunas inválidas na planilha.");
    return response.table.rows.map((r,i)=>{
      const c=r.c||[];
      const title=text(c[0]?.v);const source=text(c[1]?.v);const body=text(c[2]?.v);
      const created=dateMillis(c[3]?.v,c[3]?.f);
      if(!title||!body||created===null)return null;
      return {id:"sheet-"+i,title,source,body,created_at:created,updated_at:created,archived:0,order:i};
    }).filter(Boolean).sort((a,b)=>b.created_at-a.created_at||b.order-a.order);
  }
  function querySheet(){
    if(!/^[A-Za-z0-9_-]{20,150}$/.test(config.sheetId)||!/^\d+$/.test(config.gid))return Promise.reject(new Error("Planilha não configurada."));
    return new Promise((resolve,reject)=>{
      // JSONP follows Google's documented Visualization datasource protocol.
      const callback="seteraiosSheet_"+Math.random().toString(36).slice(2);
      const script=document.createElement("script");
      let finished=false;let timer;
      function finish(err,value){
        if(finished)return;finished=true;clearTimeout(timer);script.remove();
        delete window[callback];err?reject(err):resolve(value);
      }
      window[callback]=response=>{try{finish(null,convert(response));}catch(e){finish(e);}};
      script.onerror=()=>finish(new Error("Não foi possível consultar a planilha."));
      const url=new URL("https://docs.google.com/spreadsheets/d/"+config.sheetId+"/gviz/tq");
      url.searchParams.set("gid",config.gid);
      url.searchParams.set("headers","1");
      url.searchParams.set("range","A:D");
      url.searchParams.set("tqx","out:json;responseHandler:"+callback);
      url.searchParams.set("cachebust",String(Date.now()));
      script.src=url.href;script.referrerPolicy="no-referrer";script.async=true;
      timer=setTimeout(()=>finish(new Error("Tempo limite excedido.")),7000);
      document.head.append(script);
    });
  }
  window.SeteRaiosSheet=Object.freeze({querySheet,convert,dateMillis});
})();
