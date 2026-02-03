const path = require("path");
const express = require("express");
const sqlite3 = require("sqlite3").verbose();

const app = express();
const dbPath = path.join(__dirname, "portfolio.db");
const db = new sqlite3.Database(dbPath);

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const seedSections = [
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
  },
  {
    title: "Danışmanlık",
    subtitle: "Büyüme odaklı",
    body: "Startuplar için ürün yol haritası, MVP ve büyüme danışmanlığı sunuyorum.",
    image: "https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=1000&q=80",
    layout: "card",
    cta: "Takvim" 
  }
];

const seedSite = {
  name: "Deniz Aksoy",
  tagline: "Bİ portföy, tam kontrol."
};

function initDb() {
  db.serialize(() => {
    db.run(
      "CREATE TABLE IF NOT EXISTS site_settings (id INTEGER PRIMARY KEY, name TEXT, tagline TEXT)")
    ;
    db.run(
      "CREATE TABLE IF NOT EXISTS sections (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, subtitle TEXT, body TEXT, image TEXT, layout TEXT, cta TEXT, sort_order INTEGER)"
    );

    db.get("SELECT COUNT(*) as count FROM site_settings", (err, row) => {
      if (err) {
        console.error(err);
        return;
      }
      if (row.count === 0) {
        db.run(
          "INSERT INTO site_settings (id, name, tagline) VALUES (1, ?, ?)",
          [seedSite.name, seedSite.tagline]
        );
      }
    });

    db.get("SELECT COUNT(*) as count FROM sections", (err, row) => {
      if (err) {
        console.error(err);
        return;
      }
      if (row.count === 0) {
        const stmt = db.prepare(
          "INSERT INTO sections (title, subtitle, body, image, layout, cta, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)"
        );
        seedSections.forEach((section, index) => {
          stmt.run(
            section.title,
            section.subtitle,
            section.body,
            section.image,
            section.layout,
            section.cta,
            index + 1
          );
        });
        stmt.finalize();
      }
    });
  });
}

app.get("/api/site", (req, res) => {
  db.get("SELECT name, tagline FROM site_settings WHERE id = 1", (err, row) => {
    if (err) {
      res.status(500).json({ error: "Failed to load settings" });
      return;
    }
    res.json(row || seedSite);
  });
});

app.put("/api/site", (req, res) => {
  const { name, tagline } = req.body;
  db.run(
    "UPDATE site_settings SET name = ?, tagline = ? WHERE id = 1",
    [name, tagline],
    function updateSite(err) {
      if (err) {
        res.status(500).json({ error: "Failed to update settings" });
        return;
      }
      res.json({ name, tagline });
    }
  );
});

app.get("/api/sections", (req, res) => {
  db.all(
    "SELECT id, title, subtitle, body, image, layout, cta, sort_order FROM sections ORDER BY sort_order ASC",
    (err, rows) => {
      if (err) {
        res.status(500).json({ error: "Failed to load sections" });
        return;
      }
      res.json(rows);
    }
  );
});

app.post("/api/sections", (req, res) => {
  const { title, subtitle, body, image, layout, cta } = req.body;
  db.get("SELECT MAX(sort_order) as maxOrder FROM sections", (err, row) => {
    if (err) {
      res.status(500).json({ error: "Failed to create section" });
      return;
    }
    const sortOrder = (row?.maxOrder || 0) + 1;
    db.run(
      "INSERT INTO sections (title, subtitle, body, image, layout, cta, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [title, subtitle, body, image, layout, cta, sortOrder],
      function createSection(error) {
        if (error) {
          res.status(500).json({ error: "Failed to create section" });
          return;
        }
        res.status(201).json({ id: this.lastID, sort_order: sortOrder });
      }
    );
  });
});

app.put("/api/sections/:id", (req, res) => {
  const { id } = req.params;
  const { title, subtitle, body, image, layout, cta } = req.body;
  db.run(
    "UPDATE sections SET title = ?, subtitle = ?, body = ?, image = ?, layout = ?, cta = ? WHERE id = ?",
    [title, subtitle, body, image, layout, cta, id],
    function updateSection(err) {
      if (err) {
        res.status(500).json({ error: "Failed to update section" });
        return;
      }
      res.json({ id: Number(id) });
    }
  );
});

app.delete("/api/sections/:id", (req, res) => {
  const { id } = req.params;
  db.run("DELETE FROM sections WHERE id = ?", [id], function deleteSection(err) {
    if (err) {
      res.status(500).json({ error: "Failed to delete section" });
      return;
    }
    res.json({ id: Number(id) });
  });
});

app.post("/api/sections/reorder", (req, res) => {
  const { order } = req.body;
  if (!Array.isArray(order)) {
    res.status(400).json({ error: "Invalid order payload" });
    return;
  }
  const stmt = db.prepare("UPDATE sections SET sort_order = ? WHERE id = ?");
  order.forEach((id, index) => {
    stmt.run(index + 1, id);
  });
  stmt.finalize((err) => {
    if (err) {
      res.status(500).json({ error: "Failed to reorder sections" });
      return;
    }
    res.json({ status: "ok" });
  });
});

initDb();

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
