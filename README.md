# FILM!

Киноафиша на React, NestJS и PostgreSQL.

[Открыть киноафишу](https://xorogaz.nomorepartiessite.ru/)

## Локальный запуск в Docker

Запустите Docker Desktop и выполните команды из корня проекта. Настройки Compose загружаются из корневого файла `.env`.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
docker compose --env-file .env up -d --build
docker compose --env-file .env ps -a
```

- Приложение доступно на [127.0.0.1](http://127.0.0.1/). Nginx раздаёт собранный фронтенд и проксирует `/api/` и `/content/` в NestJS.
- pgAdmin доступен на [127.0.0.1:8080](http://127.0.0.1:8080/). Логин для локального запуска — `admin@example.com`, пароль — `film_admin_dev`. Чтобы добавить подключение, укажите хост `database`, порт `5432`, базу `film_react_nest`, пользователя `film_app` и пароль `film_app_dev`.
- Сервис `frontend` копирует сборку в общий том, а `seed` применяет три SQL-файла из `backend/test` в одной транзакции. Оба сервиса после выполнения завершаются с кодом `0`. Повторная загрузка исходных данных сохраняет существующие записи и бронь.
- Постоянные сервисы используют политику перезапуска `unless-stopped`. У задач `frontend` и `seed` установлена политика `no`, чтобы после успешного выполнения они не запускались по кругу.
- PostgreSQL и pgAdmin хранят данные в отдельных именованных томах. `docker compose down` останавливает сервисы, а данные в томах сохраняются.

Порты хоста задаются в `FILM_HTTP_PORT` и `FILM_PGADMIN_PORT`. По умолчанию бэкенд в Compose пишет логи в JSON. Все параметры локального стека перечислены в корневом `.env.example`.

## Запуск без Docker

Для обычного запуска нужны Node.js 18 или новее и доступный PostgreSQL 13 или новее. Создайте базу и роль, укажите параметры из `backend/.env.example` в `backend/.env`, затем из каталога `backend` выполните команды ниже.

```powershell
npm ci
npm run seed
npm start
```

В другом терминале из каталога `frontend` выполните `npm ci` и `npm run dev`. При необходимости задайте адреса API и статики в `frontend/.env` по образцу `.env.example`.

`LOG_FORMAT` в `backend/.env` выбирает `dev`, `json` или `tskv`. Без переменной используется `dev`.

## Проверки

Из `backend` запустите `npm test -- --runInBand` для модульных тестов логгеров, контроллеров и валидации заказа. Для интеграционных тестов со своей тестовой базой задайте `TEST_DATABASE_URL` и запустите `npm run test:e2e -- --runInBand`.

В `backend` и `frontend` доступны `npm run lint` и `npm run build`.
