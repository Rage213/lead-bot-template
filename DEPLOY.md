# VPS deploy

Этот бот рассчитан на запуск на VPS через Docker Compose.

## 1. Подготовить VPS один раз

На сервере должны быть установлены:

- Git;
- Docker;
- Docker Compose plugin.

Проверка:

```bash
git --version
docker --version
docker compose version
```

## 2. Склонировать проект

```bash
mkdir -p ~/bots
cd ~/bots
git clone https://github.com/Rage213/lead-bot-template.git
cd lead-bot-template
```

## 3. Создать `.env`

```bash
cp .env.example .env
nano .env
```

Заполнить:

```env
BOT_TOKEN=токен_от_BotFather
ADMIN_CHAT_ID=твой_chat_id
BUSINESS_NAME=Студия записи
CONTACT_USERNAME=@your_username
```

`.env` не коммитится и должен жить только на VPS.

## 4. Запустить

```bash
docker compose up -d --build
```

## 5. Проверить

```bash
docker compose ps
docker compose logs -f
```

## 6. Обновить после изменений

```bash
git pull
docker compose up -d --build
```

## 7. Остановить

```bash
docker compose down
```

## Схема для нескольких ботов

Каждый бот держим в отдельной папке:

```text
~/bots/
  lead-bot-template/
  tutor-bot/
  barber-bot/
```

В каждом проекте свой `.env`, свой `docker-compose.yml` и свой контейнер.
