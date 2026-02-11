const siteForm = document.getElementById("site-form");
const sectionList = document.getElementById("section-list");
const addSectionButton = document.getElementById("add-section");
const sectionTemplate = document.getElementById("section-template");
const backendNotice = document.getElementById("backend-notice");

let sections = [];
let backendAvailable = true;

const storageKey = "portfolio-admin";

function loadLocalState() {
  const raw = localStorage.getItem(storageKey);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch (error) {
    return null;
  }
}

function saveLocalState(state) {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function setBackendAvailability(isAvailable) {
  backendAvailable = isAvailable;
  if (backendNotice) {
    backendNotice.hidden = isAvailable;
  }
}

async function fetchSite() {
  try {
    const response = await fetch("/api/site");
    if (!response.ok) {
      throw new Error("Site fetch failed");
    }
    setBackendAvailability(true);
    return response.json();
  } catch (error) {
    setBackendAvailability(false);
    const localState = loadLocalState();
    return localState?.site ?? { name: "Deniz Aksoy", tagline: "Bİ portföy, tam kontrol." };
  }
}

async function updateSite(payload) {
  if (!backendAvailable) {
    const localState = loadLocalState() ?? {};
    saveLocalState({ ...localState, site: payload, sections });
    return;
  }
  try {
    await fetch("/api/site", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  } catch (error) {
    setBackendAvailability(false);
    const localState = loadLocalState() ?? {};
    saveLocalState({ ...localState, site: payload, sections });
  }
}

async function fetchSections() {
  try {
    const response = await fetch("/api/sections");
    if (!response.ok) {
      throw new Error("Sections fetch failed");
    }
    setBackendAvailability(true);
    return response.json();
  } catch (error) {
    setBackendAvailability(false);
    const localState = loadLocalState();
    return (
      localState?.sections ?? [
        {
          id: 1,
          title: "Merhaba, ben Deniz",
          subtitle: "Full stack geliştirici",
          body: "Ürünler, markalar ve girişimler için modern web deneyimleri tasarlıyorum.",
          image:
            "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1000&q=80",
          layout: "split-left",
          cta: "Projelerimi Gör"
        }
      ]
    );
  }
}

async function updateSection(id, payload) {
  if (!backendAvailable) {
    sections = sections.map((section) =>
      section.id === id ? { ...section, ...payload } : section
    );
    const localState = loadLocalState() ?? {};
    saveLocalState({ ...localState, site: localState?.site, sections });
    return;
  }
  try {
    await fetch(`/api/sections/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  } catch (error) {
    setBackendAvailability(false);
    sections = sections.map((section) =>
      section.id === id ? { ...section, ...payload } : section
    );
    const localState = loadLocalState() ?? {};
    saveLocalState({ ...localState, site: localState?.site, sections });
  }
}

async function deleteSection(id) {
  if (!backendAvailable) {
    sections = sections.filter((section) => section.id !== id);
    const localState = loadLocalState() ?? {};
    saveLocalState({ ...localState, site: localState?.site, sections });
    return;
  }
  try {
    await fetch(`/api/sections/${id}`, { method: "DELETE" });
  } catch (error) {
    setBackendAvailability(false);
    sections = sections.filter((section) => section.id !== id);
    const localState = loadLocalState() ?? {};
    saveLocalState({ ...localState, site: localState?.site, sections });
  }
}

async function createSection(payload) {
  if (!backendAvailable) {
    const nextId = sections.length ? Math.max(...sections.map((s) => s.id)) + 1 : 1;
    const created = { id: nextId, ...payload };
    sections.push(created);
    const localState = loadLocalState() ?? {};
    saveLocalState({ ...localState, site: localState?.site, sections });
    return created;
  }
  try {
    const response = await fetch("/api/sections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return response.json();
  } catch (error) {
    setBackendAvailability(false);
    const nextId = sections.length ? Math.max(...sections.map((s) => s.id)) + 1 : 1;
    const created = { id: nextId, ...payload };
    sections.push(created);
    const localState = loadLocalState() ?? {};
    saveLocalState({ ...localState, site: localState?.site, sections });
    return created;
  }
}

async function reorderSections(order) {
  if (!backendAvailable) {
    const localState = loadLocalState() ?? {};
    saveLocalState({ ...localState, site: localState?.site, sections });
    return;
  }
  try {
    await fetch("/api/sections/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order })
    });
  } catch (error) {
    setBackendAvailability(false);
    const localState = loadLocalState() ?? {};
    saveLocalState({ ...localState, site: localState?.site, sections });
  }
}

function renderSections() {
  sectionList.innerHTML = "";
  sections.forEach((section, index) => {
    const fragment = sectionTemplate.content.cloneNode(true);
    const item = fragment.querySelector(".section-item");
    item.dataset.id = section.id;
    fragment.querySelector("[data-field='title']").textContent = section.title;
    fragment.querySelector("[data-field='subtitle']").textContent = section.subtitle;

    const form = fragment.querySelector(".section-form");
    form.elements.title.value = section.title;
    form.elements.subtitle.value = section.subtitle;
    form.elements.body.value = section.body;
    form.elements.image.value = section.image;
    form.elements.layout.value = section.layout;
    form.elements.cta.value = section.cta;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const payload = {
        title: form.elements.title.value,
        subtitle: form.elements.subtitle.value,
        body: form.elements.body.value,
        image: form.elements.image.value,
        layout: form.elements.layout.value,
        cta: form.elements.cta.value
      };
      await updateSection(section.id, payload);
      sections[index] = { ...section, ...payload };
      renderSections();
    });

    const controls = fragment.querySelector(".section-controls");
    controls.addEventListener("click", async (event) => {
      const action = event.target.dataset.action;
      if (!action) {
        return;
      }
      if (action === "delete") {
        await deleteSection(section.id);
        sections = sections.filter((item) => item.id !== section.id);
        await reorderSections(sections.map((item) => item.id));
        renderSections();
        return;
      }
      const direction = action === "up" ? -1 : 1;
      const newIndex = index + direction;
      if (newIndex < 0 || newIndex >= sections.length) {
        return;
      }
      const swapped = [...sections];
      [swapped[index], swapped[newIndex]] = [swapped[newIndex], swapped[index]];
      sections = swapped;
      await reorderSections(sections.map((item) => item.id));
      renderSections();
    });

    sectionList.appendChild(fragment);
  });
}

siteForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = {
    name: siteForm.elements.name.value,
    tagline: siteForm.elements.tagline.value
  };
  await updateSite(payload);
});

addSectionButton.addEventListener("click", async () => {
  const payload = {
    title: "Yeni Bölüm",
    subtitle: "Yeni başlık",
    body: "Bu bölümü düzenleyerek içeriği güncelleyin.",
    image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80",
    layout: "card",
    cta: "Detay"
  };
  const response = await createSection(payload);
  sections.push({ id: response.id, ...payload });
  await reorderSections(sections.map((item) => item.id));
  renderSections();
});

async function init() {
  const site = await fetchSite();
  siteForm.elements.name.value = site.name;
  siteForm.elements.tagline.value = site.tagline;
  sections = await fetchSections();
  if (!backendAvailable) {
    const localState = loadLocalState() ?? {};
    saveLocalState({ ...localState, site, sections });
  }
  renderSections();
}

init();
