(() => {
  "use strict";
  async function initWebsiteTutorial() {
    if (typeof window.apiFetch !== "function") return;
    let me = {};
    try { me = await window.apiFetch("/api/me") || {}; } catch (_) { return; }
    const isAdmin = !!me.isAdmin;
    const role = isAdmin ? "Admin" : "Student";
    document.querySelectorAll(".user-name, #topbarName").forEach(el => { el.textContent = role; });
    document.querySelectorAll(".user-sub").forEach(el => { el.textContent = role; });

    const steps = isAdmin ? [
      ["Dashboard", "The admin overview summarizes registered users, topics, questions, attempts, and platform activity."],
      ["Users", "Search accounts, filter by Admin or Student, review account status, and manage users."],
      ["Topics & Content", "Review uploaded learning materials, search by topic or uploader, and inspect extracted content."],
      ["Reported Questions", "Review student reports. Edit inaccurate questions or mark reports fixed, dismissed, or deleted."],
      ["Reports", "Review platform statistics and export research and activity data when needed."]
    ] : [
      ["Dashboard", "Your dashboard summarizes your learning progress, mastery, quiz activity, and recommended next steps."],
      ["Quiz Hub", "Choose a topic and start an available quiz. Read the quiz instructions before starting."],
      ["Adaptive Quiz", "Answer each question before moving forward. Use Pause Quiz if you need a break; Resume Quiz continues with your remaining time."],
      ["Learning Hub", "Study the lessons and materials connected to your topics and recommendations."],
      ["Reports", "Review your quiz history, topic performance, areas to practice, and study streak."]
    ];

    const button = document.createElement("button");
    button.type = "button";
    button.id = "websiteTutorialButton";
    button.textContent = "ⓘ Website Tutorial";
    button.setAttribute("aria-label", "Open website tutorial");
    button.style.cssText = "position:fixed;right:18px;bottom:18px;z-index:1500;border:0;border-radius:999px;padding:11px 16px;background:#0f766e;color:#fff;font:600 13px system-ui;box-shadow:0 4px 18px #0002;cursor:pointer;";
    document.body.appendChild(button);

    const overlay = document.createElement("div");
    overlay.id = "websiteTutorialOverlay";
    overlay.hidden = true;
    overlay.style.cssText = "position:fixed;inset:0;z-index:1600;background:#0f172a99;display:none;align-items:center;justify-content:center;padding:18px;";
    overlay.innerHTML = `
      <section role="dialog" aria-modal="true" aria-labelledby="tutorialTitle" style="width:min(520px,100%);background:#fff;border-radius:18px;padding:24px;box-shadow:0 20px 60px #0004;color:#0f172a;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <h2 id="tutorialTitle" style="margin:0;font-size:1.25rem;">Welcome to the Learning System</h2>
          <button type="button" id="tutorialClose" aria-label="Close tutorial" style="border:0;background:#f1f5f9;border-radius:8px;padding:7px 10px;cursor:pointer;">✕</button>
        </div>
        <p id="tutorialIntro" style="color:#64748b;font-size:.9rem;line-height:1.5;">A quick guide to help you navigate the website.</p>
        <div id="tutorialStep" style="min-height:110px;padding:18px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
          <div id="tutorialStepCount" style="font-size:.72rem;color:#0f766e;font-weight:800;text-transform:uppercase;"></div>
          <h3 id="tutorialStepTitle" style="margin:8px 0;font-size:1.05rem;"></h3>
          <p id="tutorialStepBody" style="margin:0;color:#475569;line-height:1.6;font-size:.9rem;"></p>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:18px;">
          <button type="button" id="tutorialBack" style="padding:9px 14px;border:1px solid #cbd5e1;border-radius:9px;background:#fff;cursor:pointer;">Back</button>
          <div style="display:flex;gap:8px;">
            <button type="button" id="tutorialSkip" style="padding:9px 14px;border:0;border-radius:9px;background:#f1f5f9;cursor:pointer;">Close</button>
            <button type="button" id="tutorialNext" style="padding:9px 16px;border:0;border-radius:9px;background:#0f766e;color:#fff;font-weight:700;cursor:pointer;">Next</button>
          </div>
        </div>
      </section>`;
    document.body.appendChild(overlay);
    let index = 0;
    const title = overlay.querySelector("#tutorialStepTitle");
    const body = overlay.querySelector("#tutorialStepBody");
    const count = overlay.querySelector("#tutorialStepCount");
    const back = overlay.querySelector("#tutorialBack");
    const next = overlay.querySelector("#tutorialNext");
    function render() {
      const step = steps[index];
      count.textContent = `Step ${index + 1} of ${steps.length}`;
      title.textContent = step[0];
      body.textContent = step[1];
      back.disabled = index === 0;
      back.style.opacity = index === 0 ? ".45" : "1";
      next.textContent = index === steps.length - 1 ? "Finish" : "Next";
    }
    function close() {
      overlay.hidden = true;
      overlay.style.display = "none";
      try { localStorage.setItem("adaptiveTutorialSeen:" + (me.email || role), "1"); } catch (_) {}
    }
    function open() {
      index = 0;
      render();
      overlay.hidden = false;
      overlay.style.display = "flex";
    }
    button.addEventListener("click", open);
    overlay.querySelector("#tutorialClose").addEventListener("click", close);
    overlay.querySelector("#tutorialSkip").addEventListener("click", close);
    back.addEventListener("click", () => { if (index > 0) { index--; render(); } });
    next.addEventListener("click", () => { if (index < steps.length - 1) { index++; render(); } else close(); });
    overlay.addEventListener("click", event => { if (event.target === overlay) close(); });
    const key = "adaptiveTutorialSeen:" + (me.email || role);
    let seen = false;
    try { seen = localStorage.getItem(key) === "1"; } catch (_) { seen = true; }
    if (!seen) open();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initWebsiteTutorial, { once: true });
  else initWebsiteTutorial();
})();
