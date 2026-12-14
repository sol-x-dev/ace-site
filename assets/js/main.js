/* ACE website: small, dependency-free interactions. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Theme ---------- */
  document.querySelectorAll(".theme-toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("ace-theme", next); } catch (e) {}
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", next === "light" ? "#f3efe9" : "#121019");
    });
  });

  /* ---------- Header + mobile menu ---------- */
  var header = document.querySelector(".site-header");
  var onScroll = function () { if (header) header.classList.toggle("scrolled", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var menuBtn = document.querySelector(".menu-toggle");
  var links = document.getElementById("nav-links");
  if (menuBtn && links) {
    var setMenu = function (open) {
      links.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    menuBtn.addEventListener("click", function () { setMenu(!links.classList.contains("open")); });
    links.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
    document.addEventListener("click", function (e) {
      if (links.classList.contains("open") && !e.target.closest(".nav")) setMenu(false);
    });
  }

  /* ---------- Active nav link ---------- */
  var navAnchors = Array.prototype.slice.call(document.querySelectorAll('.nav-links a[href^="#"]'));
  if (navAnchors.length && "IntersectionObserver" in window) {
    var byId = {};
    navAnchors.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && byId[en.target.id]) {
          navAnchors.forEach(function (a) { a.removeAttribute("aria-current"); });
          byId[en.target.id].setAttribute("aria-current", "true");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window) || reduceMotion) {
    reveals.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Feature filter ---------- */
  var tabs = document.querySelectorAll(".tab[data-filter]");
  var cards = document.querySelectorAll(".feature-grid .card");
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      var f = tab.getAttribute("data-filter");
      tabs.forEach(function (t) { t.setAttribute("aria-selected", String(t === tab)); });
      cards.forEach(function (c) {
        var cats = (c.getAttribute("data-cat") || "").split(" ");
        c.classList.toggle("dim", f !== "all" && cats.indexOf(f) === -1);
      });
    });
  });

  /* ---------- Older news ---------- */
  var newsBtn = document.getElementById("news-toggle");
  var timeline = document.getElementById("timeline");
  if (newsBtn && timeline) {
    newsBtn.addEventListener("click", function () {
      var open = timeline.classList.toggle("open");
      newsBtn.setAttribute("aria-expanded", String(open));
      newsBtn.textContent = open ? "Show fewer updates" : "Show older updates";
      timeline.querySelectorAll(".news-item.extra").forEach(function (el) { el.classList.add("in"); });
    });
  }

  /* ---------- Stats ring + bars animate when seen ---------- */
  var statsCard = document.getElementById("stats-card");
  if (statsCard) {
    var played = false;
    var playStats = function () {
      if (played) return; played = true;
      var bar = document.getElementById("ring-bar");
      var num = document.getElementById("ring-num");
      var pct = 80, circ = 389.6;
      if (bar) bar.style.strokeDashoffset = String(circ * (1 - pct / 100));
      statsCard.querySelectorAll(".bars i").forEach(function (i) { i.style.height = i.getAttribute("data-h") + "%"; });
      if (!num) return;
      if (reduceMotion) { num.textContent = pct + "%"; return; }
      var start = null;
      var step = function (ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / 1500);
        num.textContent = Math.round(pct * (1 - Math.pow(1 - p, 3))) + "%";
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if ("IntersectionObserver" in window) {
      var so = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { playStats(); so.disconnect(); } }, { threshold: 0.35 });
      so.observe(statsCard);
    } else { playStats(); }
  }

  /* ---------- Mini command reader (a small preview of ACE's rules) ---------- */
  var DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  var SHORT = { sun: 0, mon: 1, tue: 2, tues: 2, wed: 3, thu: 4, thur: 4, thurs: 4, fri: 5, sat: 6 };
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function esc(s) { return s.replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmtTime(h, m) {
    var ap = h >= 12 ? "pm" : "am", hh = h % 12 || 12;
    return hh + (m ? ":" + (m < 10 ? "0" : "") + m : "") + " " + ap;
  }
  function fmtDay(d) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var diff = Math.round((d - today) / 864e5);
    if (diff === 0) return "today";
    if (diff === 1) return "tomorrow";
    if (diff > 1 && diff < 7) return cap(DAYS[d.getDay()]).slice(0, 3);
    return d.getDate() + " " + MONTHS[d.getMonth()];
  }

  function parseAdd(text) {
    var t = " " + text.toLowerCase().replace(/[.!?]+$/, "") + " ";
    var kind = "task", cal = null;
    var calM = t.match(/\s(?:to|in|on|into)\s+(?:my\s+|the\s+)?(work|office|personal|my)?\s*cal(?:endar)?\s/);
    if (calM) { cal = /work|office/.test(calM[1] || "") ? "Work" : "My"; t = t.replace(calM[0], " "); }
    if (/\b(deadline|due|submit|submission|exam)\b/.test(t)) kind = "deadline";
    else if (/\b(meeting|call|party|appointment|event|class|lecture|dinner|lunch)\b/.test(t)) kind = "event";
    t = t.replace(/\b(add|remind me to|remind me|new|create|deadline for|deadline|task|event)\b/g, " ");

    var date = new Date(); date.setHours(0, 0, 0, 0);
    var dayM = t.match(/\b(today|tonight|tomorrow|tmrw|sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tues?|wed|thu(?:rs?)?|fri|sat)\b/);
    if (dayM) {
      var w = dayM[1];
      if (w === "tomorrow" || w === "tmrw") date.setDate(date.getDate() + 1);
      else if (w !== "today" && w !== "tonight") {
        var target = DAYS.indexOf(w); if (target < 0) target = SHORT[w];
        var add = (target - date.getDay() + 7) % 7 || 7;
        date.setDate(date.getDate() + add);
      }
      t = t.replace(dayM[0], " ");
    }
    var inM = t.match(/\bin\s+(\d{1,3})\s*(min(?:ute)?s?|hours?|hrs?)\b/);
    var h = null, m = 0;
    if (inM) {
      var now = new Date(), n = parseInt(inM[1], 10);
      now.setMinutes(now.getMinutes() + (/^m/.test(inM[2]) ? n : n * 60));
      date = new Date(now); date.setHours(0, 0, 0, 0); h = now.getHours(); m = now.getMinutes();
      t = t.replace(inM[0], " ");
    }
    var tm = t.match(/\b(?:at\s+|by\s+|@\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/) || t.match(/\b(?:at|by)\s+(\d{1,2})(?::(\d{2}))?\b/);
    if (tm) {
      h = parseInt(tm[1], 10); m = tm[2] ? parseInt(tm[2], 10) : 0;
      if (tm[3] === "pm" && h < 12) h += 12;
      if (tm[3] === "am" && h === 12) h = 0;
      if (!tm[3] && h >= 1 && h <= 7) h += 12; // "at 7" usually means evening
      t = t.replace(tm[0], " ");
    }
    if (/\btonight\b/.test(text.toLowerCase()) && h === null) h = 20;
    var title = t.replace(/\b(due|on|at|by|for|the|a)\s*$/g, "").replace(/^\s*(to|a|the)\s+/, "").replace(/\s+(due|by|at|on)\s*$/, "").replace(/\s{2,}/g, " ").trim();
    title = title.replace(/\s+(due|by|on|at)$/,"").replace(/^(due|by)\s+/, "");
    if (!title) return null;
    var when = fmtDay(date) + (h !== null ? " at " + fmtTime(h, m) : "");
    return { kind: kind, title: cap(title), when: when, cal: cal };
  }

  function reply(input) {
    var s = input.trim();
    var l = s.toLowerCase().replace(/^(hey|ok|okay)?\s*ace[\s,.:!]*/, "").trim();
    if (!l) return { main: "I'm listening. Tell me something to add." };
    if (/^(hi+|hello+|hey+|yo|namaste|thanks?( you)?|thank you|good (morning|afternoon|evening))[\s!.]*$/.test(l))
      return { main: "Hi! What should we get done today?", sub: "Try \"gym at 7 pm\" or \"what's next\"." };
    if (/^(what'?s|whats|what is)\s+next|^what now|^what should i do/.test(l))
      return { main: "Next up: Physics assignment, due Fri at 5 pm.", sub: "After that: Gym today at 7 pm." };
    if (/^(go\s+(to\s+)?sleep|sleep|dnd|do not disturb|go quiet)/.test(l)) {
      var f = l.match(/for\s+(an?|\d+)\s+(min|minutes?|hours?|hrs?)/);
      var span = f ? " for " + (f[1].charAt(0) === "a" ? "1" : f[1]) + (/^m/.test(f[2]) ? " min" : (f[1] === "1" || f[1].charAt(0) === "a" ? " hour" : " hours")) : "";
      return { main: "Going to sleep" + span + ". Shh.", sub: "Reminders will arrive silently. Deadline alarms still ring." };
    }
    if (/^(wake( up)?|i'?m back)/.test(l)) return { main: "I'm awake. Nothing came in while I was asleep." };
    if (/\b(stats|statistics|productive|productivity|how did i do)\b/.test(l))
      return { main: "Today: 80% done (8 of 10).", sub: "11 added · 2 missed · 6-day streak." };
    if (/\bscreen\s*time\b/.test(l)) return { main: "Screen time today: 2 h 14 min.", sub: "Most used: YouTube 48 min, Instagram 31 min." };
    if (/\bsteps?\b/.test(l)) return { main: "Steps last week: 41,280.", sub: "Best day: Saturday with 9,102." };
    if (/^(show|what'?s on|whats on|what do i have|list)\b/.test(l))
      return { main: "Today: Gym at 7 pm, Call with Riya at 8:30 pm.", sub: "Deadline Fri: Physics assignment at 5 pm." };
    var dm = l.match(/^(?:mark\s+|finished\s+|done\s+(?:with\s+)?)(.+?)(?:\s+(?:as\s+)?done)?$/) || l.match(/^(.+?)\s+(?:is\s+)?(?:done|finished|completed)$/);
    if (dm) return { main: "Done: " + cap(dm[1].replace(/^(the|my)\s+/, "")) + ". Nice!", sub: "Next up: Physics assignment, due Fri at 5 pm." };
    var del = l.match(/^(?:delete|remove|cancel)\s+(.+)$/);
    if (del) return { main: "Delete \"" + cap(del[1]) + "\"?", ask: true };
    var a = parseAdd(s);
    if (!a) return { main: "Hmm, I didn't catch that. Try \"gym at 7 pm\"." };
    var where = a.cal ? " to " + a.cal : "";
    return { main: "Add " + a.kind + " \"" + a.title + "\" " + a.when + where + "?", ask: true };
  }

  var form = document.getElementById("try-form");
  var input = document.getElementById("try-input");
  var out = document.getElementById("try-out");
  function show(text) {
    var r = reply(text);
    var html = esc(r.main);
    if (r.ask) html += '<small>In the app you\'d tap Yes to save it, and ACE would remind you on time.</small>';
    else if (r.sub) html += "<small>" + esc(r.sub) + "</small>";
    out.innerHTML = html;
    if (!reduceMotion && out.animate) out.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "ease-out" });
  }
  if (form && input && out) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!input.value.trim()) { input.focus(); return; }
      show(input.value); input.value = "";
    });
    var sg = document.getElementById("try-suggest");
    if (sg) sg.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      input.value = b.textContent; show(b.textContent); input.value = "";
    });
  }

  /* ---------- Hero phone demo ---------- */
  var board = document.getElementById("demo-board");
  if (board) {
    var you = document.getElementById("demo-you");
    var rep = document.getElementById("demo-reply");
    var chips = document.getElementById("demo-chips");
    var balls = document.getElementById("demo-balls");
    var toast = document.getElementById("demo-toast");
    var tTitle = document.getElementById("toast-title");
    var tSub = document.getElementById("toast-sub");
    var scripts = [
      { say: "add gym at 7 pm", ask: 'Add task "Gym" today at 7 pm?', done: "Saved. I'll remind you on time.", toast: ["Gym · 7:00 PM", "Reminder from ACE"] },
      { say: "physics assignment due fri 5pm", ask: 'Add deadline "Physics assignment" Fri at 5 pm?', done: "Saved. Alarm 10 mins before.", toast: ["Physics assignment · 10 mins to go!", "Deadline alarm"] },
      { say: "what's next", answer: "Next up: Call with Riya at 8:30 pm.", toast: null }
    ];
    if (reduceMotion) {
      board.classList.remove("hidden"); balls.classList.remove("hidden");
      you.textContent = "add gym at 7 pm"; rep.textContent = 'Add task "Gym" today at 7 pm?';
    } else {
      var timers = [];
      var later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
      var i = 0;
      var run = function () {
        var s = scripts[i % scripts.length]; i++;
        you.innerHTML = ""; rep.textContent = ""; chips.style.visibility = "hidden";
        chips.lastElementChild.style.transform = "";
        board.classList.remove("hidden"); balls.classList.remove("hidden");
        var t = 600;
        for (var k = 1; k <= s.say.length; k++) {
          (function (k) { later(function () { you.innerHTML = esc(s.say.slice(0, k)) + '<span class="caret"></span>'; }, t + k * 55); })(k);
        }
        t += s.say.length * 55 + 500;
        later(function () { you.textContent = s.say; rep.textContent = s.ask || s.answer; if (s.ask) chips.style.visibility = "visible"; }, t);
        if (s.ask) {
          t += 1600;
          later(function () { chips.lastElementChild.style.transform = "scale(.92)"; }, t);
          later(function () { chips.lastElementChild.style.transform = ""; chips.style.visibility = "hidden"; rep.textContent = s.done; }, t + 220);
          t += 1700;
        } else { t += 2600; }
        later(function () { board.classList.add("hidden"); balls.classList.add("hidden"); }, t);
        if (s.toast) {
          later(function () { tTitle.textContent = s.toast[0]; tSub.textContent = s.toast[1]; toast.classList.add("show"); }, t + 700);
          later(function () { toast.classList.remove("show"); }, t + 3600);
          t += 3600;
        }
        later(run, t + 1200);
      };
      var started = false;
      var start = function () { if (!started) { started = true; run(); } };
      var stop = function () { timers.forEach(clearTimeout); timers = []; started = false; toast.classList.remove("show"); };
      document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
      start();
    }
  }

  /* ---------- Footer year ---------- */
  document.querySelectorAll(".year").forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
})();
