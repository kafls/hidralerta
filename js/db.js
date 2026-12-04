// Acesso ao Supabase. Se config.js estiver vazio, o site funciona em modo local.
var DB = (function(){
  var cfg = window.HIDRALERTA_CONFIG || {}, cliente = null;
  if(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase){
    try{ cliente = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY); }catch(e){ cliente = null; }
  }
  return {
    ativo: !!cliente,
    enviar: async function(alerta){
      if(!cliente) return false;
      try{ var r = await cliente.from("alertas").insert(alerta); return !r.error; }catch(e){ return false; }
    },
    recentes: async function(){
      if(!cliente) return [];
      try{
        var r = await cliente.from("alertas").select("*").order("criado_em", {ascending:false}).limit(10);
        return r.error ? [] : r.data;
      }catch(e){ return []; }
    },
    dicas: async function(){
      if(!cliente) return [];
      try{
        var r = await cliente.from("dicas").select("tipo,texto").order("ordem");
        return r.error ? [] : r.data;
      }catch(e){ return []; }
    },
    ouvir: function(aoReceber, aoMudarStatus){
      if(!cliente) return;
      cliente.channel("alertas-publicos")
        .on("postgres_changes", {event:"INSERT", schema:"public", table:"alertas"}, function(p){ aoReceber(p.new); })
        .subscribe(function(s){ if(aoMudarStatus) aoMudarStatus(s); });
    }
  };
})();
