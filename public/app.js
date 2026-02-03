const sectionGrid = document.getElementById("section-grid");
const siteName = document.getElementById("site-name");
const siteTagline = document.getElementById("site-tagline");
const heroCanvas = document.getElementById("hero-canvas");
const heroContext = heroCanvas?.getContext("2d");
let animationFrame = null;

const fallbackSite = {
  name: "Deniz Aksoy",
  tagline: "Bİ portföy, tam kontrol."
};

const fallbackSections = [
  {
    title: "Merhaba, ben Deniz",
    subtitle: "Full stack geliştirici",
    body: "Ürünler, markalar ve girişimler için modern web deneyimleri tasarlıyorum.",
    image: "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1000&q=80",
    layout: "split-left",
    cta: "Projelerimi Gör"
  },
  {
    title: "Ürün Tasarımı",
    subtitle: "Strateji + UX",
    body: "Kullanıcı ihtiyaçlarını veriyle birleştirerek ölçeklenebilir ürünler tasarlıyorum.",
    image: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1000&q=80",
    layout: "card",
    cta: "Süreç"
  },
  {
    title: "Mühendislik",
    subtitle: "Frontend + Backend",
    body: "React, Node.js ve modern servislerle uçtan uca uygulamalar geliştiriyorum.",
    image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80",
    layout: "split-right",
    cta: "Teknik Detay"
  }
];

async function loadSite() {
  try {
    const siteResponse = await fetch("/api/site");
    if (!siteResponse.ok) {
      throw new Error("Site fetch failed");
    }
    const site = await siteResponse.json();
    siteName.textContent = site.name;
    siteTagline.textContent = site.tagline;
  } catch (error) {
    siteName.textContent = fallbackSite.name;
    siteTagline.textContent = fallbackSite.tagline;
  }
}

function renderSection(section) {
  const sectionEl = document.createElement("section");
  sectionEl.className = `section ${section.layout}`;

  const image = document.createElement("img");
  image.src = section.image;
  image.alt = section.title;

  const content = document.createElement("div");
  content.className = "section-content";
  content.innerHTML = `
    <p class="tag">${section.subtitle}</p>
    <h2>${section.title}</h2>
    <p>${section.body}</p>
    <a class="btn ghost" href="#sections">${section.cta}</a>
  `;

  if (section.layout === "split-right") {
    sectionEl.appendChild(content);
    sectionEl.appendChild(image);
  } else {
    sectionEl.appendChild(image);
    sectionEl.appendChild(content);
  }

  return sectionEl;
}

async function loadSections() {
  try {
    const response = await fetch("/api/sections");
    if (!response.ok) {
      throw new Error("Sections fetch failed");
    }
    const sections = await response.json();
    sectionGrid.innerHTML = "";
    sections.forEach((section) => {
      sectionGrid.appendChild(renderSection(section));
    });
  } catch (error) {
    sectionGrid.innerHTML = "";
    fallbackSections.forEach((section) => {
      sectionGrid.appendChild(renderSection(section));
    });
  }
}

loadSite();
loadSections();

function drawPreview(time) {
  if (!heroContext || !heroCanvas) {
    return;
  }
  const { width, height } = heroCanvas;
  heroContext.clearRect(0, 0, width, height);

  const gradient = heroContext.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "rgba(108, 99, 255, 0.55)");
  gradient.addColorStop(1, "rgba(48, 213, 200, 0.45)");
  heroContext.fillStyle = gradient;
  heroContext.fillRect(0, 0, width, height);

  const pulse = (Math.sin(time / 800) + 1) / 2;
  const circles = [
    { x: width * 0.25, y: height * 0.3, r: 40 + pulse * 12 },
    { x: width * 0.7, y: height * 0.35, r: 54 + pulse * 18 },
    { x: width * 0.5, y: height * 0.7, r: 70 - pulse * 10 }
  ];

  circles.forEach((circle, index) => {
    heroContext.beginPath();
    heroContext.arc(circle.x, circle.y, circle.r, 0, Math.PI * 2);
    heroContext.fillStyle =
      index % 2 === 0 ? "rgba(13, 15, 20, 0.35)" : "rgba(255, 255, 255, 0.18)";
    heroContext.fill();
  });

  heroContext.fillStyle = "rgba(13, 15, 20, 0.45)";
  heroContext.fillRect(width * 0.1, height * 0.55, width * 0.8, 8);
  heroContext.fillRect(width * 0.1, height * 0.62, width * 0.55, 8);

  animationFrame = window.requestAnimationFrame(drawPreview);
}

function resizeCanvas() {
  if (!heroCanvas) {
    return;
  }
  const ratio = window.devicePixelRatio || 1;
  const rect = heroCanvas.getBoundingClientRect();
  heroCanvas.width = rect.width * ratio;
  heroCanvas.height = rect.height * ratio;
  if (heroContext) {
    heroContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
}

if (heroCanvas) {
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  animationFrame = window.requestAnimationFrame(drawPreview);
}
