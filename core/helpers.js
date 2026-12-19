function setupResponse(req, res, next) {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };

  res.send = (data) => {
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(typeof data === 'string' ? data : JSON.stringify(data));
    }
  };

  res.json = (data) => {
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(data));
    }
  };

  next();
}

function parseUrl(baseUrl) {
  return (req, res, next) => {
    const parsed = new URL(req.url, baseUrl);
    const query = {};
    parsed.searchParams.forEach((val, key) => {
      query[key] = val;
    });
    req.pathname = parsed.pathname;
    req.query = query;
    req.params = {};
    next();
  };
}

function parseBody(req, res, next) {
  let raw = '';

  req.on('data', (chunk) => {
    raw += chunk.toString();
  });

  req.on('end', () => {
    if (!raw) {
      req.body = {};
      return next();
    }
    try {
      req.body = JSON.parse(raw);
      next();
    } catch {
      res.status(400).json({ error: 'Некорректный JSON в теле запроса' });
    }
  });

  req.on('error', (err) => next(err));
}

module.exports = { setupResponse, parseUrl, parseBody };
