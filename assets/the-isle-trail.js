/* The Isle depth trail: one shared mechanism for every frame page.
   Each frame page declares its standing place in the data-trail
   attribute of its hh-trail nav: the crumbs in order as
   [name, href] pairs, an ancestor carrying the address it stands
   at today, the page's own name last with no href, standing as
   the current page. This script builds the trail into the nav in
   the master sheet's standing construction: a separator span
   before each crumb and one at the end, ancestors as links, the
   current page as a span carrying aria-current. Where the full
   trail is wider than its measure, the middle crumbs stand as
   one ellipsis crumb, the first crumb and the page's own name
   standing full; the fit is measured on a hidden copy of the
   full trail and settled again when the page's fonts load and
   when its width changes. The declarations carry the standing
   structure only; no exception is made for a temporary address,
   and no page keeps a copy of this code. The script stands
   immediately after the nav in each page, so the trail is built
   before anything below it is parsed. A reader with JavaScript
   off sees the page with no trail. */
(function () {
  var nav = document.querySelector("nav.hh-trail[data-trail]");
  if (!nav) { return; }
  var crumbs;
  try {
    crumbs = JSON.parse(nav.getAttribute("data-trail"));
  } catch (e) {
    return;
  }
  if (!crumbs || !crumbs.length) { return; }
  function separator() {
    var s = document.createElement("span");
    s.className = "hh-sep";
    s.setAttribute("aria-hidden", "true");
    s.textContent = "/";
    return s;
  }
  function build(target, list) {
    target.textContent = "";
    list.forEach(function (crumb) {
      target.appendChild(separator());
      var el;
      if (crumb[2]) {
        el = document.createElement("span");
        el.className = "hh-crumb ell";
        el.setAttribute("aria-hidden", "true");
      } else if (crumb[1]) {
        el = document.createElement("a");
        el.className = "hh-crumb";
        el.setAttribute("href", crumb[1]);
      } else {
        el = document.createElement("span");
        el.className = "hh-crumb cur";
        el.setAttribute("aria-current", "page");
      }
      el.textContent = crumb[0];
      target.appendChild(el);
    });
    target.appendChild(separator());
  }
  var collapsed = false;
  function naturalWidth() {
    var clone = nav.cloneNode(false);
    clone.removeAttribute("data-trail");
    clone.style.position = "absolute";
    clone.style.visibility = "hidden";
    clone.style.width = "auto";
    build(clone, crumbs);
    nav.parentNode.appendChild(clone);
    var w = clone.getBoundingClientRect().width;
    clone.remove();
    return w;
  }
  function fit() {
    if (crumbs.length <= 2) { return; }
    var want = naturalWidth() > nav.clientWidth;
    if (want !== collapsed) {
      collapsed = want;
      build(nav, want
        ? [crumbs[0], ["…", null, true], crumbs[crumbs.length - 1]]
        : crumbs);
    }
  }
  build(nav, crumbs);
  fit();
  if (document.fonts) {
    if (document.fonts.ready) { document.fonts.ready.then(fit); }
    document.fonts.addEventListener("loadingdone", fit);
  }
  window.addEventListener("load", fit);
  window.addEventListener("resize", fit);
})();
