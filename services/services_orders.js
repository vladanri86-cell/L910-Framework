const crypto = require('crypto');
const { readItems, writeItems } = require('../utils/db');

const FILE = 'orders.json';
const KEY = 'orders';

function randomOrder() {
  const names = ['Дмитрий Волков', 'Елена Соколова', 'Игорь Морозов', 'Анна Лебедева'];
  const age = 21 + Math.floor(Math.random() * 25);

  return {
    id: crypto.randomUUID(),
    customerName: names[Math.floor(Math.random() * names.length)],
    customerAge: age,
    ageVerified: age >= 18,
    drinkIds: ['drk-1', 'drk-2'],
    totalAmount: +(45 + Math.random() * 180).toFixed(2),
    revisionCount: 0,
    createdAt: new Date().toISOString(),
  };
}

function registerOrderRoutes(app) {
  app.get('/orders', async (req, res) => {
    let orders = await readItems(FILE, KEY);
    if (req.query.verified !== undefined) {
      const flag = req.query.verified === 'true';
      orders = orders.filter((o) => o.ageVerified === flag);
    }
    res.status(200).json(orders);
  });

  app.get('/orders/:id', async (req, res) => {
    const orders = await readItems(FILE, KEY);
    const order = orders.find((o) => o.id === req.params.id);
    if (!order) return res.status(404).json({ error: 'Заказ не найден' });
    res.status(200).json(order);
  });

  app.post('/orders', async (req, res) => {
    const orders = await readItems(FILE, KEY);
    const hasBody = req.body && Object.keys(req.body).length > 0;

    if (hasBody && Number(req.body.customerAge) < 18) {
      return res.status(403).json({ error: 'Продажа алкоголя лицам младше 18 лет запрещена' });
    }

    const item = hasBody
      ? {
          id: crypto.randomUUID(),
          customerName: String(req.body.customerName || 'Покупатель'),
          customerAge: Number(req.body.customerAge ?? 21),
          ageVerified: Boolean(req.body.ageVerified ?? true),
          drinkIds: Array.isArray(req.body.drinkIds) ? req.body.drinkIds : [],
          totalAmount: Number(req.body.totalAmount ?? 0),
          revisionCount: 0,
          createdAt: req.body.createdAt || new Date().toISOString(),
        }
      : randomOrder();

    orders.push(item);
    await writeItems(FILE, KEY, orders);
    res.status(201).json(item);
  });

  app.put('/orders/:id', async (req, res) => {
    const orders = await readItems(FILE, KEY);
    const idx = orders.findIndex((o) => o.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Заказ не найден' });

    const hasBody = req.body && Object.keys(req.body).length > 0;
    if (hasBody && req.body.customerAge !== undefined && Number(req.body.customerAge) < 18) {
      return res.status(403).json({ error: 'Возраст покупателя не может быть меньше 18 лет' });
    }

    const updated = hasBody
      ? {
          id: req.params.id,
          customerName: String(req.body.customerName || orders[idx].customerName),
          customerAge: Number(req.body.customerAge ?? orders[idx].customerAge),
          ageVerified: Boolean(req.body.ageVerified ?? orders[idx].ageVerified),
          drinkIds: Array.isArray(req.body.drinkIds) ? req.body.drinkIds : orders[idx].drinkIds,
          totalAmount: Number(req.body.totalAmount ?? orders[idx].totalAmount),
          revisionCount: orders[idx].revisionCount,
          createdAt: req.body.createdAt || new Date().toISOString(),
        }
      : { ...randomOrder(), id: req.params.id };

    orders[idx] = updated;
    await writeItems(FILE, KEY, orders);
    res.status(200).json(updated);
  });

  app.patch('/orders/:id', async (req, res) => {
    const orders = await readItems(FILE, KEY);
    const idx = orders.findIndex((o) => o.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Заказ не найден' });

    const current = orders[idx];
    const extraId = req.body && req.body.addDrinkId ? String(req.body.addDrinkId) : 'promo-50ml';

    const patched = {
      ...current,
      ...(req.body || {}),
      id: current.id,
      drinkIds: [...current.drinkIds, extraId],
      revisionCount: current.revisionCount + 1,
      createdAt: new Date().toISOString(),
    };
    delete patched.addDrinkId;

    orders[idx] = patched;
    await writeItems(FILE, KEY, orders);
    res.status(200).json(patched);
  });

  app.delete('/orders/:id', async (req, res) => {
    const orders = await readItems(FILE, KEY);
    const nextOrders = orders.filter((o) => o.id !== req.params.id);
    if (nextOrders.length === orders.length) {
      return res.status(404).json({ error: 'Заказ не найден' });
    }

    await writeItems(FILE, KEY, nextOrders);
    res.status(200).json({ message: 'Заказ удалён', id: req.params.id });
  });
}

module.exports = { registerOrderRoutes };