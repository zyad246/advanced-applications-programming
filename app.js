/* Advanced Applications Programming — lecture site behaviour
   - language toggle (EN / AR / both)
   - every demo: code from its textarea, rendered live in a sandboxed iframe
   - DOM tree figures built from the code they describe
   - exam answers open on demand
*/
(function () {
  "use strict";

  /* ---------------- language ---------------- */
  var LANG_KEY = "aap-lang";
  function setLang(mode) {
    document.body.classList.remove("lang-both", "lang-en", "lang-ar");
    document.body.classList.add("lang-" + mode);
    var btns = document.querySelectorAll(".langswitch button");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", btns[i].dataset.lang === mode ? "true" : "false");
    }
    try { localStorage.setItem(LANG_KEY, mode); } catch (e) {}
  }
  try {
    var saved = localStorage.getItem(LANG_KEY);
    if (saved) document.body.classList.remove("lang-both"), document.body.classList.add("lang-" + saved);
  } catch (e) {}
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest(".langswitch button");
    if (b) { setLang(b.dataset.lang); return; }
    var nav = ev.target.closest(".navtoggle");
    if (nav) { document.body.classList.toggle("navopen"); return; }
    if (document.body.classList.contains("navopen") && !ev.target.closest(".sidebar")) {
      document.body.classList.remove("navopen");
    }
    var rev = ev.target.closest(".reveal");
    if (rev) {
      var box = document.querySelector(rev.dataset.target);
      if (!box) return;
      var open = box.classList.toggle("open");
      rev.setAttribute("aria-expanded", open ? "true" : "false");
      var en = rev.querySelector(".en"), ar = rev.querySelector(".ar");
      if (en && ar) {
        if (open) { en.textContent = rev.dataset.hideEn; ar.textContent = rev.dataset.hideAr; }
        else { en.textContent = rev.dataset.showEn; ar.textContent = rev.dataset.showAr; }
      }
      if (open) {
        var inner = box.querySelectorAll(".demo");
        for (var i = 0; i < inner.length; i++) {
          var ta = inner[i].querySelector("textarea.src");
          if (ta) renderDemo(inner[i], ta.value.replace(/^\n/, "").replace(/\s+$/, ""));
        }
      }
    }
    var ex = ev.target.closest(".demo-bar button");
    if (ex) { demoButton(ex); return; }
  });

  /* ---------------- syntax highlighting ---------------- */
  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  var JS_KW = /\b(function|var|let|const|return|if|else|for|while|new|true|false|null|undefined|document|window|console|addEventListener|querySelector|querySelectorAll|getElementById|forEach|onclick|innerHTML|style|textContent)\b/g;

  function hlJS(js) {
    var s = esc(js);
    s = s.replace(/(\/\/[^\n]*)/g, '<span class="tk-com">$1</span>');
    s = s.replace(/('[^'\n]*'|"[^"\n]*")/g, '<span class="tk-str">$1</span>');
    s = s.replace(JS_KW, '<span class="tk-kw">$1</span>');
    return s;
  }

  function hlAttrs(s) {
    return s.replace(
      /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(\s*=\s*)("[^"]*"|'[^']*')/g,
      function (m, name, eq, val) {
        return '<span class="tk-attr">' + name + "</span>" + eq + '<span class="tk-str">' + val + "</span>";
      }
    );
  }

  function hl(code) {
    var out = "", i = 0;
    while (i < code.length) {
      if (code.substr(i, 4) === "<!--") {
        var j = code.indexOf("-->", i);
        var end = j < 0 ? code.length : j + 3;
        out += '<span class="tk-com">' + esc(code.slice(i, end)) + "</span>";
        i = end;
        continue;
      }
      if (code[i] === "<") {
        var k = code.indexOf(">", i);
        if (k < 0) { out += esc(code.slice(i)); break; }
        var tag = code.slice(i, k + 1);
        var m = tag.match(/^<(\/?)([a-zA-Z0-9-]+)([\s\S]*?)(\/?)>$/);
        if (m) {
          out += '<span class="tk-tag">&lt;' + m[1] + m[2] + "</span>";
          out += hlAttrs(esc(m[3]));
          out += '<span class="tk-tag">' + (m[4] || "") + "&gt;</span>";
          if (/^<script/i.test(tag)) {
            var close = code.toLowerCase().indexOf("</script", k);
            if (close > -1) {
              out += hlJS(code.slice(k + 1, close));
              i = close;
              continue;
            }
          }
        } else {
          out += '<span class="tk-tag">' + esc(tag) + "</span>";
        }
        i = k + 1;
        continue;
      }
      var n = code.indexOf("<", i);
      var e2 = n < 0 ? code.length : n;
      out += esc(code.slice(i, e2));
      i = e2;
    }
    return out;
  }

  /* ---------------- demo runtime ---------------- */
  var HOOK = [
    "<script>",
    "(function(){",
    "var msgs=[];",
    "function panel(){var p=document.getElementById('__console');",
    " if(!p){if(!document.body)return null;",
    "  p=document.createElement('div');p.id='__console';",
    "  p.style.cssText='border-top:1px solid #e2e6ea;background:#fbfcfd;padding:8px 12px;font:12px/1.55 ui-monospace,Menlo,Consolas,monospace;color:#a8261d;white-space:pre-wrap;';",
    "  document.body.appendChild(p);}",
    " return p;}",
    "function flush(){var p=panel();if(!p)return;p.textContent='Console\\n'+msgs.join('\\n');send();}",
    "function add(t){msgs.push(t);if(document.body)flush();}",
    "window.addEventListener('error',function(e){add(e.message);});",
    "var log=console.log;console.log=function(){add(Array.prototype.slice.call(arguments).map(String).join(' '));log.apply(console,arguments);};",
    "function send(){try{parent.postMessage({__demo:1,h:document.documentElement.scrollHeight},'*');}catch(e){}}",
    "window.addEventListener('load',function(){if(msgs.length)flush();send();});",
    "document.addEventListener('DOMContentLoaded',function(){if(msgs.length)flush();send();});",
    "if(window.ResizeObserver){new ResizeObserver(send).observe(document.documentElement);}",
    "window.addEventListener('resize',send);",
    "})();",
    "<" + "/script>"
  ].join("\n");

  function inject(code) {
    if (/<head[^>]*>/i.test(code)) return code.replace(/<head[^>]*>/i, function (m) { return m + HOOK; });
    if (/<body[^>]*>/i.test(code)) return code.replace(/<body[^>]*>/i, function (m) { return m + HOOK; });
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' + HOOK + "</head><body>" + code + "</body></html>";
  }

  function titleOf(code, demo) {
    var t = demo.dataset.title;
    if (t) return t;
    var m = code.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    return m ? m[1].trim() : "index.html";
  }

  var frames = [];

  function renderDemo(demo, code) {
    var out = demo.querySelector(".demo-out");
    var frame = out.querySelector("iframe");
    if (!frame) {
      var bar = document.createElement("div");
      bar.className = "browserbar";
      bar.innerHTML = '<span class="dots"><i></i><i></i><i></i></span><span class="tab"></span>';
      out.insertBefore(bar, out.firstChild);
      frame = document.createElement("iframe");
      frame.setAttribute("sandbox", "allow-scripts allow-popups allow-modals");
      frame.setAttribute("title", "Rendered output");
      out.appendChild(frame);
      frames.push(frame);
    }
    out.querySelector(".tab").textContent = titleOf(code, demo);
    frame.style.height = "60px";
    frame.srcdoc = inject(code);
  }

  function initDemos() {
    var demos = document.querySelectorAll(".demo");
    for (var d = 0; d < demos.length; d++) {
      (function (demo) {
        var ta = demo.querySelector("textarea.src");
        var view = demo.querySelector("pre.srcview code");
        if (!ta) return;
        var code = ta.value.replace(/^\n/, "").replace(/\s+$/, "");
        ta.value = code;
        if (view) view.innerHTML = hl(code);
        renderDemo(demo, code);
        demo.__code = code;
      })(demos[d]);
    }
  }

  function demoButton(btn) {
    var demo = btn.closest(".demo");
    if (!demo) return;
    var ta = demo.querySelector("textarea.src");
    var act = btn.dataset.act;
    if (act === "run") {
      demo.__code = ta.value;
      renderDemo(demo, ta.value);
    } else if (act === "reset") {
      ta.value = demo.__code;
      renderDemo(demo, demo.__code);
    } else if (act === "edit") {
      var on = demo.classList.toggle("editing");
      btn.textContent = on ? btn.dataset.labelDone : btn.dataset.labelEdit;
      if (on) { ta.focus(); }
    }
  }

  window.addEventListener("message", function (e) {
    var d = e.data;
    if (!d || d.__demo !== 1) return;
    for (var i = 0; i < frames.length; i++) {
      if (frames[i].contentWindow === e.source) {
        frames[i].style.height = Math.max(40, Math.ceil(d.h)) + "px";
        return;
      }
    }
  });

  /* ---------------- DOM tree figures ---------------- */
  function treeFrom(html) {
    var doc = new DOMParser().parseFromString(html, "text/html");
    function node(el) {
      if (el.nodeType === 3) {
        var t = el.textContent.replace(/\s+/g, " ").trim();
        if (!t) return null;
        return { kind: "txt", label: '"' + t + '"' };
      }
      if (el.nodeType !== 1) return null;
      var label = el.tagName.toLowerCase();
      var attrs = [];
      for (var i = 0; i < el.attributes.length; i++) {
        attrs.push(el.attributes[i].name + '="' + el.attributes[i].value + '"');
      }
      if (attrs.length) label += " " + attrs.join(" ");
      var kids = [];
      for (var c = 0; c < el.childNodes.length; c++) {
        var k = node(el.childNodes[c]);
        if (k) kids.push(k);
      }
      return { kind: "el", label: label, kids: kids };
    }
    var htmlEl = doc.documentElement;
    return { kind: "doc", label: "document", kids: [node(htmlEl)] };
  }

  function renderTree(n) {
    var li = document.createElement("li");
    var s = document.createElement("span");
    s.className = "node " + n.kind;
    s.textContent = n.label;
    li.appendChild(s);
    if (n.kids && n.kids.length) {
      var ul = document.createElement("ul");
      for (var i = 0; i < n.kids.length; i++) ul.appendChild(renderTree(n.kids[i]));
      li.appendChild(ul);
    }
    return li;
  }

  function initTrees() {
    var figs = document.querySelectorAll(".domfig[data-src]");
    for (var i = 0; i < figs.length; i++) {
      var fig = figs[i];
      var src = document.querySelector(fig.dataset.src);
      if (!src) continue;
      var code = (src.value !== undefined ? src.value : src.textContent).replace(/^\n/, "");
      var ul = document.createElement("ul");
      ul.appendChild(renderTree(treeFrom(code)));
      fig.appendChild(ul);
    }
  }

  /* ---------------- sidebar active section ---------------- */
  function initSpy() {
    var links = document.querySelectorAll(".sidebar a[href^='#']");
    if (!links.length || !("IntersectionObserver" in window)) return;
    var map = {};
    for (var i = 0; i < links.length; i++) map[links[i].getAttribute("href").slice(1)] = links[i];
    var obs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            for (var k in map) map[k].classList.remove("active");
            var l = map[en.target.id];
            if (l) l.classList.add("active");
          }
        });
      },
      { rootMargin: "-64px 0px -70% 0px", threshold: 0 }
    );
    var secs = document.querySelectorAll("section.sec[id]");
    for (var j = 0; j < secs.length; j++) obs.observe(secs[j]);
  }

  function boot() {
    initDemos();
    initTrees();
    initSpy();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
