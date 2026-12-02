/*
 * Website tutorial for student pages.
 *
 * - First login: the dashboard starts the tour on its own once (the server remembers it via /api/me tutorialSeen
 *   and POST /api/account/tutorial-seen).
 * - Any time: a "Tutorial" button on every student page replays the tour for that page.
 *
 * Each step points at an element (spotlight + card) or, when the element is missing or hidden (e.g. the desktop
 * sidebar on a phone), is shown as a centred card. Steps marked optional are skipped when their element is absent.
 */
(function () {
    "use strict";
    if (window.__tutorialInit) return;
    window.__tutorialInit = true;

    var page = (location.pathname.split("/").pop() || "").replace(/\.html$/i, "").toLowerCase();

    var TOURS = {
        dashboard: [
            { title: "Welcome!", text: "This one-minute tour shows you around. You can skip it at any time and replay it later with the Tutorial button at the top of any page." },
            { sel: ".sidebar .nav", title: "Getting around", text: "Use the menu to move between the Dashboard, Quiz Hub, Learning Hub, Results and Reports." },
            { sel: "#welcomeBanner", title: "Your snapshot", text: "A quick summary of how you are doing right now." },
            { sel: "#kpiTiles", title: "Key numbers", text: "Headline statistics from your quizzes.", optional: true },
            { sel: "#learningCurveCard", title: "Learning curve", text: "Shows how your scores have improved across attempts. The dotted line is the 80% mastery target." },
            { sel: "#weakTopicsCard", title: "Topics that need practice", text: "Topics you are still struggling with are listed here, so you know what to work on first." },
            { sel: "#levelCard", title: "Your level", text: "The level your next adapted quiz is aimed at, worked out from your answers so far.", optional: true },
            { sel: "#topicProgressCard", title: "Topic progress", text: "Your mastery for each topic. The first seven are shown; use Show more to see the rest." },
            { sel: ".user-pill", title: "Your profile", text: "Open your profile for settings, your uploaded materials and your password." },
            { sel: ".aiinfo-btn", title: "Where AI is used", text: "The \u24D8 button explains which parts of the app use Anthropic\u2019s Claude and which parts are plain code.", optional: true },
            { title: "You\u2019re all set", text: "Start with the Quiz Hub to take a quiz, or the Learning Hub to study. Replay this tour any time from the Tutorial button." }
        ],
        quizhub: [
            { title: "Quiz Hub", text: "This is where you start quizzes on your topics." },
            { sel: "#assignedHandouts", title: "Assigned handouts", text: "Handouts assigned to you appear here. Open one and press send to get your first quiz.", optional: true },
            { sel: "#openDrawerBtn", title: "Upload a handout", text: "Upload your own handout to get quiz questions written from it.", optional: true },
            { sel: "#topicSearch", title: "Find a topic", text: "Search your topics by name, category or subtopic, and sort the list.", optional: true },
            { sel: "#quizContent", title: "Start a quiz", text: "Pick a topic to begin. Every question has its own timer, and you can pause it with the Pause button beside the timer." }
        ],
        learninghub: [
            { title: "Learning Hub", text: "Study lessons built from your own handouts." },
            { sel: "#weakTopics", title: "Needs practice", text: "Lessons for topics you are still struggling with." },
            { sel: "#goodTopics", title: "Doing well", text: "Topics you are doing well in, for revision." },
            { sel: "#uploadCard", title: "Upload your material", text: "Add a handout to study from. This is not shown to study participants.", optional: true }
        ],
        quizfinish: [
            { title: "Results", text: "A full breakdown of how you did on your last quiz." },
            { sel: "#heroScore", title: "Your score", text: "Your overall score for the quiz." },
            { sel: "#breakdownList", title: "Every question", text: "Green is correct, red is wrong and yellow needs review. Open a question to see the explanation." },
            { sel: "#nextLevelValue", title: "Your next quiz level", text: "Built from all of your answers on this handout, not just this score.", optional: true }
        ],
        reports: [
            { title: "My Reports", text: "Your progress over time." },
            { sel: "#reportTiles", title: "Summary", text: "Headline numbers across all your quizzes.", optional: true },
            { sel: "#trendChart", title: "Score trend", text: "How your scores have changed over time. The dotted line is the 80% mastery target." }
        ],
        profile: [
            { title: "My Profile", text: "Your account, progress and settings." },
            { sel: "#aiInfoCard", title: "How AI is used", text: "See which parts of the app use Anthropic\u2019s Claude and which are plain code.", optional: true }
        ]
    };

    var CSS = [
        ".tut-btn{display:inline-flex;align-items:center;gap:6px;margin-right:10px;padding:8px 12px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;color:#0f766e;font-size:.8rem;font-weight:700;cursor:pointer}",
        ".tut-btn:hover{background:#ecfeff}",
        ".tut-btn-floating{position:fixed;right:16px;bottom:78px;z-index:9001;box-shadow:0 6px 18px rgba(15,23,42,.18);margin:0}",
        ".tut-blocker{position:fixed;inset:0;z-index:10090;background:transparent}",
        ".tut-spot{position:fixed;z-index:10091;border-radius:12px;box-shadow:0 0 0 9999px rgba(15,23,42,.66);pointer-events:none;transition:top .2s,left .2s,width .2s,height .2s}",
        ".tut-card{position:fixed;z-index:10092;width:340px;max-width:calc(100vw - 24px);box-sizing:border-box;background:#fff;color:#374151;border-radius:14px;padding:18px 20px;box-shadow:0 24px 60px rgba(0,0,0,.3);font-size:.88rem;line-height:1.55}",
        ".tut-card.tut-center{top:50%;left:50%;transform:translate(-50%,-50%)}",
        ".tut-step{font-size:.7rem;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#6b7280;margin-bottom:4px}",
        ".tut-title{margin:0 0 6px;font-size:1.02rem;font-weight:800;color:#111827}",
        ".tut-text{margin:0 0 14px}",
        ".tut-actions{display:flex;align-items:center;gap:8px}",
        ".tut-actions .tut-spacer{flex:1}",
        ".tut-actions button{padding:8px 14px;border-radius:9px;border:1px solid #e2e8f0;background:#f8fafc;color:#374151;font-size:.82rem;font-weight:700;cursor:pointer}",
        ".tut-actions button:disabled{opacity:.45;cursor:not-allowed}",
        ".tut-actions .tut-next{border-color:#0093ad;background:#0093ad;color:#fff}",
        ".tut-actions .tut-skip{border:0;background:transparent;color:#6b7280;padding-left:0}"
    ].join("");

    var steps = [], idx = 0, auto = false, active = false;
    var blocker, spot, card, prevFocus;

    function visible(el) {
        if (!el) return false;
        var r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
    }

    function resolveSteps(tour) {
        var out = [];
        tour.forEach(function (s) {
            var el = s.sel ? document.querySelector(s.sel) : null;
            if (s.sel && !visible(el)) {
                if (s.optional) return;
                el = null;
            }
            out.push({ el: el, title: s.title, text: s.text });
        });
        return out;
    }

    function markSeen() {
        if (typeof apiFetch !== "function") return;
        apiFetch("/api/account/tutorial-seen", { method: "POST" }).catch(function () {});
    }

    function build() {
        blocker = document.createElement("div");
        blocker.className = "tut-blocker";
        spot = document.createElement("div");
        spot.className = "tut-spot";
        card = document.createElement("div");
        card.className = "tut-card";
        card.setAttribute("role", "dialog");
        card.setAttribute("aria-modal", "true");
        card.setAttribute("aria-labelledby", "tutTitle");
        card.innerHTML =
            '<div class="tut-step" id="tutStep"></div>' +
            '<h3 class="tut-title" id="tutTitle"></h3>' +
            '<p class="tut-text" id="tutText"></p>' +
            '<div class="tut-actions">' +
            '<button type="button" class="tut-skip" id="tutSkip">Skip tour</button>' +
            '<span class="tut-spacer"></span>' +
            '<button type="button" id="tutBack">Back</button>' +
            '<button type="button" class="tut-next" id="tutNext">Next</button>' +
            "</div>";
        document.body.appendChild(blocker);
        document.body.appendChild(spot);
        document.body.appendChild(card);
        card.querySelector("#tutSkip").addEventListener("click", function () { finish(); });
        card.querySelector("#tutBack").addEventListener("click", function () { go(idx - 1); });
        card.querySelector("#tutNext").addEventListener("click", function () {
            if (idx >= steps.length - 1) finish(); else go(idx + 1);
        });
    }

    function place() {
        if (!active) return;
        var s = steps[idx];
        var vw = window.innerWidth, vh = window.innerHeight;
        if (!s.el || !document.contains(s.el)) {
            card.classList.add("tut-center");
            card.style.top = card.style.left = "";
            spot.style.width = spot.style.height = "0";
            spot.style.top = "50%";
            spot.style.left = "50%";
            return;
        }
        card.classList.remove("tut-center");
        var r = s.el.getBoundingClientRect();
        var pad = 6;
        spot.style.top = (r.top - pad) + "px";
        spot.style.left = (r.left - pad) + "px";
        spot.style.width = (r.width + pad * 2) + "px";
        spot.style.height = (r.height + pad * 2) + "px";

        var cw = card.offsetWidth, ch = card.offsetHeight;
        var top, left = Math.max(12, Math.min(r.left, vw - cw - 12));
        if (vw < 600) {
            top = vh - ch - 12;
            left = Math.max(12, (vw - cw) / 2);
        } else if (r.bottom + pad + 14 + ch <= vh - 12) {
            top = r.bottom + pad + 14;
        } else if (r.top - pad - 14 - ch >= 12) {
            top = r.top - pad - 14 - ch;
        } else {
            top = vh - ch - 12;
        }
        card.style.top = top + "px";
        card.style.left = left + "px";
    }

    function go(i) {
        if (i < 0 || i >= steps.length) return;
        idx = i;
        var s = steps[idx];
        card.querySelector("#tutStep").textContent = "Step " + (idx + 1) + " of " + steps.length;
        card.querySelector("#tutTitle").textContent = s.title;
        card.querySelector("#tutText").textContent = s.text;
        var last = idx === steps.length - 1;
        card.querySelector("#tutBack").disabled = idx === 0;
        card.querySelector("#tutNext").textContent = last ? "Done" : "Next";
        card.querySelector("#tutSkip").style.visibility = last ? "hidden" : "visible";
        if (s.el && document.contains(s.el)) {
            try { s.el.scrollIntoView({ block: window.innerWidth < 600 ? "start" : "center", behavior: "instant" }); }
            catch (e) { s.el.scrollIntoView(); }
        }
        place();
        card.querySelector("#tutNext").focus();
    }

    function onKey(e) {
        if (!active) return;
        if (e.key === "Escape") { e.preventDefault(); finish(); }
        else if (e.key === "ArrowRight") { e.preventDefault(); if (idx < steps.length - 1) go(idx + 1); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); go(idx - 1); }
        else if (e.key === "Tab") {
            // keep keyboard focus inside the tour card
            var f = Array.prototype.filter.call(card.querySelectorAll("button"), function (b) { return !b.disabled; });
            if (!f.length) return;
            var first = f[0], lastEl = f[f.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
            else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
            else if (!card.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        }
    }

    function start(isAuto) {
        if (active) return;
        var tour = TOURS[page];
        if (!tour) return;
        steps = resolveSteps(tour);
        if (!steps.length) return;
        auto = !!isAuto;
        active = true;
        prevFocus = document.activeElement;
        build();
        document.addEventListener("keydown", onKey, true);
        window.addEventListener("resize", place);
        document.addEventListener("scroll", place, true);
        go(0);
    }

    function finish() {
        if (!active) return;
        active = false;
        document.removeEventListener("keydown", onKey, true);
        window.removeEventListener("resize", place);
        document.removeEventListener("scroll", place, true);
        [blocker, spot, card].forEach(function (n) { if (n && n.parentNode) n.parentNode.removeChild(n); });
        window.scrollTo(0, 0);
        if (auto) markSeen();
        auto = false;
        if (prevFocus && typeof prevFocus.focus === "function") { try { prevFocus.focus(); } catch (e) {} }
    }

    function addButton() {
        if (!TOURS[page] || document.getElementById("tutBtn")) return;
        var b = document.createElement("button");
        b.type = "button";
        b.id = "tutBtn";
        b.className = "tut-btn";
        b.setAttribute("aria-label", "Open the website tutorial");
        b.innerHTML = "<span aria-hidden=\"true\">?</span> Tutorial";
        b.addEventListener("click", function () { start(false); });
        var host = document.querySelector(".topbar-actions");
        if (host) {
            host.insertBefore(b, host.firstChild);
            return;
        }
        var bar = document.querySelector(".topbar");
        if (bar) {
            b.style.marginLeft = "auto";
            b.style.marginRight = "0";
            bar.appendChild(b);
            return;
        }
        b.className += " tut-btn-floating";
        document.body.appendChild(b);
    }

    function waitForPageLoader(cb) {
        var t0 = Date.now();
        (function poll() {
            var l = document.getElementById("pageLoader");
            if (!l || l.classList.contains("hidden") || getComputedStyle(l).display === "none") {
                setTimeout(cb, 400);
                return;
            }
            if (Date.now() - t0 > 20000) return;
            setTimeout(poll, 250);
        })();
    }

    // Only the dashboard (where a student lands after login) starts the tour by itself, and only once per account.
    function autoStart() {
        if (page !== "dashboard" || typeof apiFetch !== "function") return;
        apiFetch("/api/me").then(function (me) {
            if (!me || me.isAdmin || me.tutorialSeen !== false) return;
            // The study consent notice comes first; accepting it reloads the page, and the tour starts then.
            return apiFetch("/api/consent/status").catch(function () { return null; }).then(function (st) {
                if (st && st.required && !st.accepted) return;
                waitForPageLoader(function () { start(true); });
            });
        }).catch(function () {});
    }

    function init() {
        var style = document.createElement("style");
        style.textContent = CSS;
        document.head.appendChild(style);
        addButton();
        autoStart();
    }

    window.Tutorial = { start: function () { start(false); }, finish: finish };

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
})();
