(() => {
  "use strict";
  document.querySelectorAll(".pub-archive,.pub-archive-inner").forEach(root=>{
    const search=root.querySelector("[data-library-search]"), category=root.querySelector("[data-library-category]"), count=root.querySelector("[data-library-count]"), cards=[...root.querySelectorAll(".pub-card")];
    if(!search||!category||!count||!cards.length)return;
    const home=root.classList.contains("pub-archive-inner");
    let limit=home?9:Infinity;
    const more=document.createElement("div");more.className="pub-more";
    const button=document.createElement("button");button.type="button";button.className="button button-outline";button.textContent="Show more articles";
    more.append(button);root.querySelector(".pub-grid").after(more);
    function filter(){
      const words=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean), kind=category.value;
      const matches=cards.filter(c=>words.every(w=>c.dataset.search.includes(w))&&(!kind||c.dataset.category===kind));
      const visible=new Set(matches.slice(0,limit));
      cards.forEach(c=>{c.hidden=!visible.has(c)});
      more.hidden=matches.length<=limit;
      count.textContent=matches.length+" article"+(matches.length===1?"":"s")+(matches.length>limit?" · Showing "+visible.size:"");
    }
    button.addEventListener("click",()=>{limit+=9;filter()});
    [search,category].forEach(el=>el.addEventListener(el===search?"input":"change",()=>{limit=home?9:Infinity;filter()}));
    filter();
  });
})();
