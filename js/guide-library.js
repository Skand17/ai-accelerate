(() => {
  const toolbar = document.querySelector(".guide-filter");
  const query = document.querySelector("#guide-query");
  const topic = document.querySelector("#guide-topic");
  const count = document.querySelector("#guide-count");
  const guides = [...document.querySelectorAll(".featured-post, .posts-grid .post-card")];
  function filterGuides() {
    const words = query.value.trim().toLowerCase().split(/\s+/);
    let matches = 0;
    for (const guide of guides) {
      const category = guide.querySelector(".category-chip").textContent.trim();
      const text = guide.textContent.toLowerCase();
      guide.hidden = Boolean(topic.value && category !== topic.value) || !words.every(word => text.includes(word));
      if (!guide.hidden) matches++;
    }
    count.textContent = matches ? matches + (matches === 1 ? " guide" : " guides") : "No guides found. Try another search or topic.";
  }
  query.addEventListener("input", filterGuides);
  topic.addEventListener("change", filterGuides);
  toolbar.hidden = false;
  filterGuides();
})();
