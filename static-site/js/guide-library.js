(() => {
  const toolbar = document.querySelector(".guide-filter");
  const pager = document.querySelector(".guide-pages");
  const query = document.querySelector("#guide-query");
  const topic = document.querySelector("#guide-topic");
  const previous = document.querySelector("#guide-prev");
  const next = document.querySelector("#guide-next");
  const entries = [...document.querySelectorAll(".posts-grid .post-card")].map(card => ({
    card, text: card.textContent.toLowerCase(), topic: card.querySelector(".category-chip").textContent.trim()
  }));
  const pageSize = 12;
  let page = 0;
  function render() {
    const words = query.value.trim().toLowerCase().split(/\s+/);
    const matches = entries.filter(e => (!topic.value || e.topic === topic.value) && words.every(word => e.text.includes(word)));
    const visible = new Set(matches.slice(page * pageSize, (page + 1) * pageSize));
    entries.forEach(e => { e.card.hidden = !visible.has(e); });
    const pages = Math.ceil(matches.length / pageSize);
    document.querySelector("#guide-count").textContent = matches.length ? matches.length + " guides" : "No guides found. Try another search or topic.";
    document.querySelector("#guide-page").textContent = "Page " + (page + 1) + " of " + pages;
    pager.hidden = pages < 2;
    previous.disabled = page === 0;
    next.disabled = page + 1 >= pages;
  }
  function changePage(offset) {
    page += offset;
    render();
    toolbar.scrollIntoView({block:"start"});
    query.focus({preventScroll:true});
  }
  query.addEventListener("input", () => { page = 0; render(); });
  topic.addEventListener("change", () => { page = 0; render(); });
  previous.addEventListener("click", () => changePage(-1));
  next.addEventListener("click", () => changePage(1));
  toolbar.hidden = false;
  render();
})();
