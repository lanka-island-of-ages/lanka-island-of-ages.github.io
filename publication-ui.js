(() => {
  "use strict";
  const D=window.LANKA_PUBLICATION,dialog=document.querySelector("#publication-dialog"),content=document.querySelector("#publication-content");
  if(!D||!dialog||!content)return;
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const image=n=>window.INLINE_ERA_IMAGES?.[n]||"era-"+String(n).padStart(2,"0")+".webp";
  document.querySelectorAll("[data-era-image]").forEach(el=>{if(window.INLINE_ERA_IMAGES)el.style.backgroundImage="url("+image(Number(el.dataset.eraImage))+")"});
  if(window.INLINE_ERA_IMAGES)document.querySelectorAll("[data-publication-archive]").forEach(a=>{a.hidden=true});
  else document.querySelectorAll("[data-publication-archive]").forEach(a=>{a.target="_blank";a.rel="noopener";a.textContent="Open standalone article index ↗"});
  const links=(refs)=>'<ul class="pub-references">'+refs.map(k=>{const r=D.sources[k];return '<li><a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">'+esc(r.title)+'</a><span>'+esc(r.org)+' — '+esc(r.note)+'</span></li>'}).join("")+'</ul>';
  const para=p=>esc(p).replaceAll(esc(D.contactEmail),'<a href="mailto:'+esc(D.contactEmail)+'">'+esc(D.contactEmail)+'</a>').replaceAll("https://policies.google.com/technologies/partner-sites",'<a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">Google partner-site privacy information</a>');
  const sections=items=>items.map(s=>'<section class="pub-text-section"><h2>'+esc(s.heading)+'</h2>'+s.paragraphs.map(p=>'<p>'+para(p)+'</p>').join("")+(s.sources?.length?'<p class="pub-section-refs">Read the evidence: '+s.sources.map(k=>'<a href="'+esc(D.sources[k].url)+'" target="_blank" rel="noopener noreferrer">'+esc(D.sources[k].title)+'</a>').join(" · ")+'</p>':"")+'</section>').join("");
  const standalone=path=>window.INLINE_ERA_IMAGES?"":'<a class="button button-outline" href="'+esc(path)+'" target="_blank" rel="noopener">Open standalone page ↗</a>';
  function open(html){
    document.querySelectorAll("dialog[open]").forEach(d=>{if(d!==dialog)d.close()});
    content.innerHTML='<article class="pub-article">'+html+'</article>';
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;document.body.style.overflow="hidden";
  }
  function article(slug){
    const a=D.articles.find(x=>x.slug===slug);if(!a)return;
    open('<div class="pub-kicker">'+esc(a.kind)+' · '+esc(a.era)+'</div><h1>'+esc(a.title)+'</h1><p class="pub-lead">'+esc(a.description)+'</p><p class="pub-byline">Island of Ages · AI-assisted editorial draft</p><div class="pub-modal-art" role="img" aria-label="Interpretive illustration for '+esc(a.title)+'" style="background-image:url(\''+image(a.art)+'\')"></div><p class="pub-byline">AI-generated interpretation, not an archival photograph.</p>'+sections(a.sections)+(a.events.length?'<section class="pub-text-section"><h2>Key milestones</h2><ul class="pub-milestones">'+a.events.map(x=>'<li><b>'+esc(x[0])+' — '+esc(x[1])+'</b><p>'+esc(x[2])+'</p></li>').join("")+'</ul></section>':"")+'<section class="pub-text-section"><h2>References and further reading</h2>'+links(a.sources)+'</section><aside class="pub-listen"><h2>Hear the original chapter</h2><p>The original interactive chapter includes its full recorded narration. The expanded article is a separate reading resource.</p><div class="pub-modal-actions"><button class="button button-primary" data-publication-listen="'+esc(a.chapter)+'">Open narrated chapter →</button>'+standalone(""+a.slug+".html")+'</div></aside><p class="pub-review-note"><a href="editorial.html" data-publication-page="editorial">Editorial standards</a> · <a href="contact.html" data-publication-page="contact">Suggest a correction</a></p>');
  }
  function page(slug){
    const p=D.pages[slug];if(!p)return;
    open('<div class="pub-kicker">ISLAND OF AGES</div><h1>'+esc(p.title)+'</h1><p class="pub-lead">'+esc(p.description)+'</p>'+sections(p.sections)+(p.source_list?links(p.source_list):"")+'<div class="pub-modal-actions">'+standalone(slug+".html")+'</div>');
  }
  document.addEventListener("click",event=>{
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const el=event.target.closest("[data-publication-article],[data-publication-page],[data-publication-listen]");if(!el)return;
    if(el.dataset.publicationArticle){event.preventDefault();article(el.dataset.publicationArticle)}
    else if(el.dataset.publicationPage){event.preventDefault();page(el.dataset.publicationPage)}
    else if(el.dataset.publicationListen){event.preventDefault();if(dialog.open)dialog.close();window.LANKA_CHRONICLE?.openChapter(el.dataset.publicationListen)}
  });
})();
