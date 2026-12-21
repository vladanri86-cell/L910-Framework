# L910-Framework — Магазин по продаже алкоголя

Веб-сервер на чистом Node.js (без сторонних модулей и фреймворков) с поддержкой маршрутизации (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), цепочки `middleware` и файлового хранилища JSON.

## Запуск
```bash
npm i
npm start
```
Сервер доступен по адресу `http://localhost:5000`.

## Сущности данных

### 1. Напиток (`data/drinks.json`)
* `id` (`string`) — идентификатор напитка
* `title` (`string`) — название
* `category` (`string`) — категория (`whiskey`, `wine`, `gin`, `liqueur`)
* `abv` (`number`) — крепость (%)
* `volumeMl` (`number`) — объём (мл)
* `price` (`number`) — цена
* `inStock` (`boolean`) — наличие на складе
* `tags` (`Array<string>`) — массив тегов
* `bottledAt` (`Date string`) — дата розлива в формате ISO

### 2. Заказ (`data/orders.json`)
* `id` (`string`) — идентификатор заказа
* `customerName` (`string`) — имя покупателя
* `customerAge` (`number`) — возраст покупателя
* `ageVerified` (`boolean`) — проверка возраста (18+)
* `drinkIds` (`Array<string>`) — массив ID напитков в заказе
* `totalAmount` (`number`) — общая стоимость
* `revisionCount` (`number`) — счётчик изменений заказа
* `createdAt` (`Date string`) — дата оформления заказа в формате ISO

## Роутинг

### Напитки (`/drinks`)
* `GET /drinks` — список всех напитков (фильтр `?category=wine`)
* `GET /drinks/:id` — получить напиток по `id`
* `POST /drinks` — создать напиток (из JSON тела запроса или случайно при пустом теле)
* `PUT /drinks/:id` — полностью обновить напиток
* `PATCH /drinks/:id` — частично обновить напиток (неидемпотентно: увеличивает цену и добавляет тег ревизии)
* `DELETE /drinks/:id` — удалить напиток

### Заказы (`/orders`)
* `GET /orders` — список всех заказов (фильтр `?verified=true`)
* `GET /orders/:id` — получить заказ по `id`
* `POST /orders` — создать заказ (возвращает `403`, если `customerAge < 18`)
* `PUT /orders/:id` — полностью обновить заказ
* `PATCH /orders/:id` — частично обновить заказ (неидемпотентно: увеличивает `revisionCount` и добавляет позицию)
* `DELETE /orders/:id` — удалить заказ
