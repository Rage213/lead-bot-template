export const business = {
  name: process.env.BUSINESS_NAME || "ZayavkaOne",
  shortDescription: "Telegram-бот для услуг, цен и заявок без лишней переписки.",
  contacts: process.env.CONTACT_USERNAME || "@your_username",
  services: [
    {
      id: "site",
      title: "Сайт",
      price: "от 5 000 ₽",
      description: "Одностраничный сайт для заявки, прайса или портфолио."
    },
    {
      id: "bot",
      title: "Telegram-бот",
      price: "от 4 000 ₽",
      description: "Меню, цены, заявки и уведомления владельцу."
    },
    {
      id: "automation",
      title: "Автоматизация",
      price: "от 3 000 ₽",
      description: "Таблицы, уведомления, простые расчеты и формы."
    }
  ],
  faqs: [
    ["Сколько занимает запуск?", "Простое демо можно собрать за 1-2 дня."],
    ["Можно поменять услуги?", "Да. Услуги и цены лежат в одном файле настроек."],
    ["Куда приходят заявки?", "В Telegram владельцу или менеджеру."]
  ],
  advantages: [
    "клиент быстро выбирает услугу",
    "заявка приходит владельцу в Telegram",
    "меню и цены легко поменять под бизнес"
  ]
};

export function getAdminChatId() {
  const chatId = process.env.ADMIN_CHAT_ID;

  if (!chatId) {
    throw new Error("ADMIN_CHAT_ID is required. Add it to .env");
  }

  return chatId;
}
