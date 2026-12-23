// show a post once its time has come, for a page that was built before then.
(() => {
  const show = () => {
    for (const post of document.querySelectorAll("article[hidden]")) if (Date.parse(post.dataset.at) <= Date.now()) post.hidden = false;
  };
  show();
  setInterval(show, 30000);
})();
