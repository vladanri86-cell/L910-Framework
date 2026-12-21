const { createApp } = require('./core/server');
const { setupResponse, parseUrl, parseBody } = require('./core/helpers');
const { registerDrinkRoutes } = require('./services/drinks');
const { registerOrderRoutes } = require('./services/orders');

const PORT = process.env.PORT || 5000;
const app = createApp();

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});
app.use(setupResponse);
app.use(parseUrl(`http://localhost:${PORT}`));
app.use(parseBody);

registerDrinkRoutes(app);
registerOrderRoutes(app);

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});