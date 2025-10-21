const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const DB_PATH = path.join(__dirname, 'db.json');

async function readDB() {
  try {
    const data = await fs.readFile(DB_PATH, 'utf8');
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed.items)) parsed.items = [];
    return parsed;
  } catch (err) {
    if (err.code === 'ENOENT') {
      const initial = { items: [] };
      await writeDB(initial);
      return initial;
    } else {
      console.error('Error reading DB:', err);
      throw err;
    }
  }
}


async function writeDB(data) {
  try {
    await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing DB:', err);
    throw err;
  }
}

function nextId(items) {
  return items.length ? Math.max(...items.map(i => i.id)) + 1 : 1;
}

app.get('/api/items', async (req, res) => {
  try {
    const db = await readDB();
    res.json(db.items);
  } catch (err) {
    console.error('GET error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/items/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const db = await readDB();
    const item = db.items.find(i => i.id === id);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    res.json(item);
  } catch (err) {
    console.error('GET by ID error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/items', async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const db = await readDB();
    const newItem = {
      id: nextId(db.items),
      name: name.trim(),
      description: description ? description.trim() : ''
    };

    db.items.push(newItem);
    await writeDB(db);

    res.status(201).json(newItem);
  } catch (err) {
    console.error('POST error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/items/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, description } = req.body;

    const db = await readDB();
    const idx = db.items.findIndex(i => i.id === id);

    if (idx === -1) return res.status(404).json({ error: 'Item not found' });

    if (name && typeof name === 'string') db.items[idx].name = name.trim();
    if (description && typeof description === 'string') db.items[idx].description = description.trim();

    await writeDB(db);

    res.json(db.items[idx]);
  } catch (err) {
    console.error('PUT error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/items/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const db = await readDB();
    const idx = db.items.findIndex(i => i.id === id);

    if (idx === -1) return res.status(404).json({ error: 'Item not found' });

    const removed = db.items.splice(idx, 1)[0];
    await writeDB(db);

    res.json({ success: true, removed });
  } catch (err) {
    console.error('DELETE error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running at: http://localhost:${PORT}`));
