const crypto = require('crypto');
const { readItems, writeItems } = require('../utils/db');

const FILE = 'drinks.json';
const KEY = 'drinks';

function randomDrink() {
  const titles = ['Chivas Regal 12', 'Aperol', 'Cabernet Sauvignon', 'Beefeater Gin'];
  const categories = ['whiskey', 'liqueur', 'wine', 'gin'];
  const idx = Math.floor(Math.random() * titles.length);

  return {
    id: crypto.randomUUID(),
    title: titles[idx],
    category: categories[idx],
    abv: +(12 + Math.random() * 28).toFixed(1),
    volumeMl: [500, 700, 750, 1000][idx],
    price: +(25 + Math.random() * 110).toFixed(2),
    inStock: Math.random() > 0.2,
    tags: ['promo', categories[idx]],
    bottledAt: new Date().toISOString(),
  };
}

function registerDrinkRoutes(app) {
 
  app.get('/drinks', async (req, res) => {
    let drinks = await readItems(FILE, KEY);
    if (req.query.category) {
      drinks = drinks.filter((d) => d.category === req.query.category);
    }
    res.status(200).json(drinks);
  });

 
  app.get('/drinks/:id', async (req, res) => {
    const drinks = await readItems(FILE, KEY);
    const drink = drinks.find((d) => d.id === req.params.id);
    if (!drink) return res.status(404).json({ error: 'Напиток не найден' });
    res.status(200).json(drink);
  });

  
  app.post('/drinks', async (req, res) => {
    const drinks = await readItems(FILE, KEY);
    const hasBody = req.body && Object.keys(req.body).length > 0;

    const item = hasBody
      ? {
          id: crypto.randomUUID(),
          title: String(req.body.title || 'Новый напиток'),
          category: String(req.body.category || 'other'),
          abv: Number(req.body.abv ?? 40),
          volumeMl: Number(req.body.volumeMl ?? 700),
          price: Number(req.body.price ?? 50),
          inStock: Boolean(req.body.inStock ?? true),
          tags: Array.isArray(req.body.tags) ? req.body.tags : ['new'],
          bottledAt: req.body.bottledAt || new Date().toISOString(),
        }
      : randomDrink();

    drinks.push(item);
    await writeItems(FILE, KEY, drinks);
    res.status(201).json(item);
  });

  
  app.put('/drinks/:id', async (req, res) => {
    const drinks = await readItems(FILE, KEY);
    const idx = drinks.findIndex((d) => d.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Напиток не найден' });

    const hasBody = req.body && Object.keys(req.body).length > 0;
    const updated = hasBody
      ? {
          id: req.params.id,
          title: String(req.body.title || drinks[idx].title),
          category: String(req.body.category || drinks[idx].category),
          abv: Number(req.body.abv ?? drinks[idx].abv),
          volumeMl: Number(req.body.volumeMl ?? drinks[idx].volumeMl),
          price: Number(req.body.price ?? drinks[idx].price),
          inStock: Boolean(req.body.inStock ?? drinks[idx].inStock),
          tags: Array.isArray(req.body.tags) ? req.body.tags : drinks[idx].tags,
          bottledAt: req.body.bottledAt || new Date().toISOString(),
        }
      : { ...randomDrink(), id: req.params.id };

    drinks[idx] = updated;
    await writeItems(FILE, KEY, drinks);
    res.status(200).json(updated);
  });

 
  app.patch('/drinks/:id', async (req, res) => {
    const drinks = await readItems(FILE, KEY);
    const idx = drinks.findIndex((d) => d.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Напиток не найден' });

    const current = drinks[idx];
    const step = req.body && req.body.priceDelta !== undefined ? Number(req.body.priceDelta) : 2.0;

    const patched = {
      ...current,
      ...(req.body || {}),
      id: current.id,
      price: +(current.price + step).toFixed(2),
      tags: [...current.tags, `rev-${current.tags.length + 1}`],
      bottledAt: new Date().toISOString(),
    };
    delete patched.priceDelta;

    drinks[idx] = patched;
    await writeItems(FILE, KEY, drinks);
    res.status(200).json(patched);
  });

 
  app.delete('/drinks/:id', async (req, res) => {
    const drinks = await readItems(FILE, KEY);
    const nextDrinks = drinks.filter((d) => d.id !== req.params.id);
    if (nextDrinks.length === drinks.length) {
      return res.status(404).json({ error: 'Напиток не найден' });
    }

    await writeItems(FILE, KEY, nextDrinks);
    res.status(200).json({ message: 'Напиток удалён', id: req.params.id });
  });
}

module.exports = { registerDrinkRoutes };
