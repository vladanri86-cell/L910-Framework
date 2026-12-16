const http = require('http');
const EventEmitter = require('events');

function createApp() {
  const emitter = new EventEmitter();
  const middlewares = [];

  function use(fn) {
    middlewares.push(fn);
  }

  function sendError(res, err) {
    console.error('Ошибка:', err.message);
    if (!res.headersSent) {
      res.statusCode = err.statusCode || 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: err.message || 'Внутренняя ошибка сервера' }));
    }
  }

  function runChain(handlers, req, res, done) {
    let index = 0;

    function next(err) {
      if (err) return sendError(res, err);

      const current = handlers[index++];
      if (!current) {
        return done ? done() : undefined;
      }

      try {
        const result = current(req, res, next);
        if (result && typeof result.catch === 'function') {
          result.catch(next);
        }
      } catch (syncError) {
        next(syncError);
      }
    }

    next();
  }

  function register(method, path, ...handlers) {
    const mask = `[${path}]:[${method}]`;
    emitter.on(mask, (req, res, done) => {
      runChain(handlers, req, res, done);
    });
  }

  function matchRoute(reqPath, method) {
    const reqParts = reqPath.split('/').filter(Boolean);

    for (const mask of emitter.eventNames()) {
      const splitIdx = mask.indexOf(':[');
      if (splitIdx === -1) continue;

      const routePath = mask.slice(1, splitIdx);
      const routeMethod = mask.slice(splitIdx + 2, -1);
      if (routeMethod !== method) continue;

      const routeParts = routePath.split('/').filter(Boolean);
      if (routeParts.length !== reqParts.length) continue;

      const params = {};
      let isMatch = true;

      for (let i = 0; i < routeParts.length; i++) {
        if (routeParts[i].startsWith(':')) {
          params[routeParts[i].slice(1)] = decodeURIComponent(reqParts[i]);
        } else if (routeParts[i] !== reqParts[i]) {
          isMatch = false;
          break;
        }
      }

      if (isMatch) return { mask, params };
    }

    return null;
  }

  const server = http.createServer((req, res) => {
    runChain(middlewares, req, res, () => {
      const matched = matchRoute(req.pathname, req.method);

      if (!matched) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: `Маршрут ${req.method} ${req.pathname} не найден` }));
        return;
      }

      req.params = matched.params;
      emitter.emit(matched.mask, req, res, (err) => {
        if (err) sendError(res, err);
      });
    });
  });

  return {
    use,
    get: (path, ...handlers) => register('GET', path, ...handlers),
    post: (path, ...handlers) => register('POST', path, ...handlers),
    put: (path, ...handlers) => register('PUT', path, ...handlers),
    patch: (path, ...handlers) => register('PATCH', path, ...handlers),
    delete: (path, ...handlers) => register('DELETE', path, ...handlers),
    listen: (port, callback) => server.listen(port, callback),
  };
}

module.exports = { createApp };
