/* =========================================================
   공통 스크립트: 머리글과 바닥글, 화면 밝기, 복사 버튼, 타이머
   메뉴는 NAV, 저자 정보는 SITE 만 고치면 모든 페이지에 반영됩니다.
   ========================================================= */
const SITE = {
  title: "정보 수업 나눔 키트",
  repo: "https://github.com/nabilera1/info-facilitation-kit",
  author: "김동균",
  email: "nabilera1@naver.com",
  web: "teacher.wikidocs.net",
  blog: "blog.naver.com/nabilera1",
};

const NAV = [
  { href: "guide.html", label: "진행 가이드" },
  { href: "activities.html", label: "활동 카드" },
  { href: "prompts.html", label: "AI 프롬프트" },
  { href: "examples.html", label: "예제 도구" },
  { href: "tools.html", label: "진행 도구" },
  { href: "worksheets.html", label: "활동지" },
  { href: "slides.html", label: "슬라이드" },
  { href: "prep.html", label: "준비와 마무리" },
];

/* 브라우저 저장소. 막혀 있어도 화면은 그대로 동작한다 */
const store = {
  get(k) { try { return localStorage.getItem("info-kit-" + k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem("info-kit-" + k, v); } catch (e) { /* 저장이 막힌 브라우저 */ } },
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

document.documentElement.dataset.theme =
  store.get("theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
function toggleTheme() {
  const el = document.documentElement;
  el.dataset.theme = el.dataset.theme === "dark" ? "light" : "dark";
  store.set("theme", el.dataset.theme);
}

function renderChrome() {
  const here = location.pathname.split("/").pop() || "index.html";
  const header = document.getElementById("site-header");
  if (header) {
    header.className = "site-header";
    header.innerHTML = `
      <div class="container nav">
        <a class="brand" href="index.html"><svg viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="7" width="17" height="17" rx="2" fill="#FFD84D" transform="rotate(-8 10 15)"/><rect x="13" y="9" width="17" height="17" rx="2" fill="#2447D6" transform="rotate(6 21 17)"/></svg>${SITE.title}</a>
        <button class="btn small menu-btn" type="button" aria-expanded="false">메뉴</button>
        <nav class="nav-links" aria-label="주 메뉴">
          ${NAV.map(n => `<a href="${n.href}"${n.href === here ? ' aria-current="page"' : ""}>${n.label}</a>`).join("")}
        </nav>
        <button class="btn small theme-btn" type="button" aria-label="밝은 화면과 어두운 화면 바꾸기" title="밝은 화면/어두운 화면"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor"/></svg></button>
      </div>`;
    const btn = header.querySelector(".menu-btn");
    btn.addEventListener("click", () => btn.setAttribute("aria-expanded", header.querySelector(".nav-links").classList.toggle("open")));
    header.querySelector(".theme-btn").addEventListener("click", toggleTheme);
  }
  const footer = document.getElementById("site-footer");
  if (footer) {
    footer.className = "site-footer";
    footer.innerHTML = `
      <div class="container">
        <div>${SITE.author}(${SITE.email})<br>웹사이트 : <a href="https://${SITE.web}/">${SITE.web}</a><br>블로그 : <a href="https://${SITE.blog}">${SITE.blog}</a></div>
        <div class="foot-links"><a href="${SITE.repo}">깃허브 저장소</a><a href="${SITE.repo}/archive/refs/heads/main.zip">전체 자료 내려받기(zip)</a></div>
      </div>`;
  }
}

async function copyText(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    const ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand("copy"); ta.remove();
  }
  const old = btn.dataset.label || (btn.dataset.label = btn.textContent);
  btn.textContent = "복사했습니다";
  clearTimeout(btn.timer);
  btn.timer = setTimeout(() => (btn.textContent = old), 1500);
}

/* 끝나는 시각을 기준으로 세므로 다른 창을 보고 와도 시간이 밀리지 않는다 */
class Countdown {
  constructor(onDraw, onDone) { this.onDraw = onDraw; this.onDone = onDone; this.total = this.left = 0; this.id = null; }
  get running() { return this.id !== null; }
  set(min) { this.stop(); this.total = this.left = Math.round(min * 60); this.onDraw(this); }
  start() {
    if (this.running || this.left <= 0) return;
    try { this.audio = this.audio || new (window.AudioContext || window.webkitAudioContext)(); this.audio.resume(); } catch (e) { /* 소리를 못 내는 브라우저 */ }
    this.end = Date.now() + this.left * 1000;
    this.id = setInterval(() => this.tick(), 250);
    this.onDraw(this);
  }
  tick() {
    this.left = Math.max(0, Math.ceil((this.end - Date.now()) / 1000));
    if (this.left === 0) { clearInterval(this.id); this.id = null; this.beep(); this.onDraw(this); if (this.onDone) this.onDone(); } else this.onDraw(this);
  }
  stop() { if (this.running) { clearInterval(this.id); this.id = null; this.left = Math.max(0, Math.ceil((this.end - Date.now()) / 1000)); } this.onDraw(this); }
  reset() { this.stop(); this.left = this.total; this.onDraw(this); }
  add(min) { this.left += min * 60; this.total = Math.max(this.total, this.left); if (this.running) this.end += min * 60000; this.onDraw(this); }
  text() { return `${String(Math.floor(this.left / 60)).padStart(2, "0")}:${String(this.left % 60).padStart(2, "0")}`; }
  beep() {
    const ctx = this.audio;
    if (!ctx) return;
    [0, .35, .7].forEach(t => {
      const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + t;
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(.25, at); g.gain.exponentialRampToValueAtTime(.001, at + .3);
      o.start(at); o.stop(at + .3);
    });
  }
}

/* 주소를 QR 그림으로. assets/vendor/qrcode.js 를 함께 불러온 페이지에서만 쓴다 */
function qrSvg(text) {
  const q = qrcode(0, "M");
  q.addData(unescape(encodeURIComponent(text)), "Byte");
  q.make();
  return q.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
}

document.addEventListener("DOMContentLoaded", () => {
  renderChrome();
  document.addEventListener("click", e => {
    const btn = e.target.closest("[data-copy]"), box = btn && document.getElementById(btn.dataset.copy);
    if (box) copyText(box.innerText, btn);
  });
});
