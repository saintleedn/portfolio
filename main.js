const $ = (selector) => document.querySelector(selector);
const all = (selector) => document.querySelectorAll(selector);
const menu = $("#menu");
function toggle(open) {
  $("#links").classList.toggle("open", open);
  menu.setAttribute("aria-expanded", open);
  menu.textContent = open ? "×" : "☰";
}
menu.onclick = () => toggle(!$("#links").classList.contains("open"));
document.addEventListener("click", (e) => {
  if (e.target !== menu && menu.getAttribute("aria-expanded") === "true")
    toggle(false);
});
menu.addEventListener("keydown", (e) => {
  if (["Enter", " ", "ArrowDown"].includes(e.key)) {
    e.preventDefault();
    toggle(true);
    $("#links a").focus();
  }
});
$("nav").addEventListener("focusout", (e) => {
  if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
    toggle(false);
});
matchMedia("(max-width:920px)").addEventListener("change", () => toggle(false));
function highlight() {
  const current = [...all("main section")]
    .filter(
      (section) => section.getBoundingClientRect().top < innerHeight * 0.35,
    )
    .pop();
  const id =
    scrollY + innerHeight >= document.documentElement.scrollHeight - 2
      ? "contact"
      : current?.id;
  all("nav a:not(.brand)").forEach((a) => {
    const active =
      a.hash ===
      "#" +
        ({ explore: "about", experience: "work", next: "contact" }[id] || id);
    if (active === a.hasAttribute("aria-current")) return;
    if (active) a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
    a.classList.toggle("active", active && !a.classList.contains("btn"));
  });
}
addEventListener("scroll", highlight, { passive: true });
highlight();
$(".reel").addEventListener("toggle", (event) => {
  if (!event.target.open) $("video").pause();
});
const dialog = $("#gallery");
const photos = [...all(".photo")];
let current = 0,
  first = 0,
  count = 0,
  title = "";
function show(index) {
  current = (index + count) % count;
  const img = $("#gallery img");
  img.src = "media/" + (first + current) + ".webp";
  img.alt =
    title +
    (document.documentElement.lang === "vi" ? " — ảnh " : " — photo ") +
    (current + 1);
  $("#gallery span").textContent =
    title + (count > 1 ? " · " + (current + 1) + " / " + count : "");
}
photos.forEach((button, i) => {
  button.onclick = () => {
    first = Number(button.dataset.index);
    count = Number(photos[i + 1]?.dataset.index ?? 10) - first;
    title = button.querySelector("img").alt;
    $("#previous").hidden = $("#nextPhoto").hidden = count === 1;
    show(0);
    dialog.showModal();
  };
});
$("#previous").onclick = () => show(current - 1);
$("#nextPhoto").onclick = () => show(current + 1);
$("#close").onclick = () => dialog.close();
dialog.onclick = (event) => {
  const r = dialog.getBoundingClientRect();
  if (
    event.clientX < r.left ||
    event.clientX > r.right ||
    event.clientY < r.top ||
    event.clientY > r.bottom
  )
    dialog.close();
};
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    toggle(false);
    menu.focus();
  }
  if (!dialog.open) return;
  if (event.key === "ArrowRight") show(current + 1);
  if (event.key === "ArrowLeft") show(current - 1);
});
let startX;
dialog.ontouchstart = (e) => {
  startX = e.touches[0].clientX;
};
dialog.ontouchend = (e) => {
  const dx = e.changedTouches[0].clientX - startX;
  if (Math.abs(dx) > 55) show(current + (dx < 0 ? 1 : -1));
};

// Radial ecosystem navigator. Each spoke opens a case based on the portfolio.
const projects = [...all(".map button")];
const map = $(".map .links-art");
const coords = projects.map((b) => [
  parseFloat(b.style.left),
  parseFloat(b.style.top),
]);
projects.forEach((b, i) => {
  for (const j of [i, (i + 1) % 8, (i + 3) % 8]) {
    const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
    const [x, y] = coords[i],
      [a, c] = j === i ? [50, 50] : coords[j];
    for (const [key, value] of Object.entries({ x1: x, x2: a, y1: y, y2: c }))
      l.setAttribute(key, value);
    l.dataset.nodes = i + " " + j;
    map.append(l);
  }
  b.onpointerenter = (e) => {
    if (e.pointerType === "mouse") select(i);
  };
  b.onfocus = () => select(i);
  b.onclick = () => {
    select(i);
    openCase();
  };
});
let chosen = 0;
function select(i) {
  chosen = i;
  projects.forEach((b, j) => b.setAttribute("aria-pressed", j === i));
  for (const line of map.children)
    line.classList.toggle("hot", line.dataset.nodes.includes(i));
  $("#name").replaceChildren(projects[i].firstElementChild.cloneNode(true));
  $("#role").textContent = translate(projects[i].dataset.brief);
}
const cases = [
  [
    "Ambassador",
    "I write guides for the Zerion wallet. I explain how to get started and how to track holdings across an onchain portfolio.",
  ],
  [
    "Ambassador & event host",
    "I covered onchain AI and inference for Vietnamese readers and hosted meetups in Da Nang, Nha Trang and Ho Chi Minh City.",
  ],
  [
    "Ambassador",
    "I represent Portaldot, a Layer 1 blockchain, as an ecosystem ambassador.",
  ],
  [
    "Ambassador",
    "I competed with Trade4Fun Team at the Bitget UEX Global Alpha Tournament in Bali.",
  ],
  ["Ambassador", "I represented Ourbit as an exchange ambassador in 2026."],
  [
    "Community manager",
    "I ran community discussions, answered questions and brought member feedback to the team.",
  ],
  [
    "Caffeinated Creator",
    "I wrote about shared sequencing and rollups for Espresso.",
  ],
  [
    "Ambassador",
    "I promoted Showdown tournaments and helped new players get started.",
  ],
];
function openCase() {
  const body = $("#caseBody");
  body.replaceChildren();
  $("#project-title").replaceChildren(
    projects[chosen].firstElementChild.cloneNode(true),
  );
  cases[chosen].forEach((t, k) => {
    let part = document.createElement(k ? "p" : "b");
    part.textContent = translate(t);
    body.append(part);
  });
  const article =
    chosen === 1
      ? $(".events article")
      : chosen === 3
        ? $(".cases article")
        : null;
  if (article) {
    body.append(
      article.querySelector("img").cloneNode(true),
      article.querySelector("a").cloneNode(true),
    );
  } else {
    const link = document.createElement("a");
    link.href = "#experience";
    link.textContent = translate("Experience") + " ↓";
    link.onclick = () => {
      $("#case").close();
      if (chosen > 4) $(".history").open = true;
    };
    body.append(link);
  }
  $("#case").showModal();
}
$("#detail").onclick = openCase;
select(0);
document.addEventListener("language", () => select(chosen));
$("#case").addEventListener("click", (e) => {
  if (e.target === $("#case")) $("#case").close();
});
