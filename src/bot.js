import { Markup, Scenes, session, Telegraf } from "telegraf";
import { message } from "telegraf/filters";
import { business, getAdminChatId } from "./config.js";

const mainMenu = Markup.inlineKeyboard([
  [Markup.button.callback("Услуги", "menu_services"), Markup.button.callback("Цены", "menu_prices")],
  [Markup.button.callback("Оставить заявку", "lead_start")],
  [Markup.button.callback("Вопросы", "menu_faq")]
]);

function welcomeText(ctx) {
  const firstName = ctx.from?.first_name ? `, ${ctx.from.first_name}` : "";

  return [
    `Привет${firstName}! Это ${business.name}.`,
    business.shortDescription,
    "",
    "Выбери нужный раздел:"
  ].join("\n");
}

function servicesText() {
  return business.services
    .map((service) => `• ${service.title}\n${service.description}`)
    .join("\n\n");
}

function pricesText() {
  return business.services
    .map((service) => `• ${service.title}: ${service.price}`)
    .join("\n");
}

function faqText() {
  return business.faqs
    .map(([question, answer]) => `• ${question}\n${answer}`)
    .join("\n\n");
}

function leadSummary(data, ctx) {
  const username = ctx.from?.username ? `@${ctx.from.username}` : "без username";
  const userId = ctx.from?.id || "неизвестно";

  return [
    "Новая заявка",
    "",
    `Имя: ${data.name}`,
    `Контакт: ${data.contact}`,
    `Что нужно: ${data.request}`,
    `Когда удобно: ${data.time}`,
    "",
    `Telegram: ${username}`,
    `User ID: ${userId}`
  ].join("\n");
}

const leadScene = new Scenes.WizardScene(
  "lead",
  async (ctx) => {
    ctx.wizard.state.lead = {};
    await ctx.reply("Как тебя зовут?", Markup.inlineKeyboard([
      [Markup.button.callback("Отмена", "lead_cancel")]
    ]));
    return ctx.wizard.next();
  },
  async (ctx) => {
    if (!ctx.message || !("text" in ctx.message)) {
      await ctx.reply("Напиши имя текстом.");
      return;
    }

    ctx.wizard.state.lead.name = ctx.message.text.trim();
    await ctx.reply("Оставь контакт: телефон или Telegram.");
    return ctx.wizard.next();
  },
  async (ctx) => {
    if (!ctx.message || !("text" in ctx.message)) {
      await ctx.reply("Напиши контакт текстом.");
      return;
    }

    ctx.wizard.state.lead.contact = ctx.message.text.trim();
    await ctx.reply("Что нужно сделать?");
    return ctx.wizard.next();
  },
  async (ctx) => {
    if (!ctx.message || !("text" in ctx.message)) {
      await ctx.reply("Опиши задачу текстом.");
      return;
    }

    ctx.wizard.state.lead.request = ctx.message.text.trim();
    await ctx.reply("Когда удобно связаться?");
    return ctx.wizard.next();
  },
  async (ctx) => {
    if (!ctx.message || !("text" in ctx.message)) {
      await ctx.reply("Напиши удобное время текстом.");
      return;
    }

    ctx.wizard.state.lead.time = ctx.message.text.trim();
    const adminChatId = getAdminChatId();
    await ctx.telegram.sendMessage(adminChatId, leadSummary(ctx.wizard.state.lead, ctx));
    await ctx.reply(
      "Готово, заявка отправлена. Скоро с тобой свяжутся.",
      mainMenu
    );
    return ctx.scene.leave();
  }
);

leadScene.action("lead_cancel", async (ctx) => {
  await ctx.answerCbQuery();
  await ctx.reply("Заявка отменена.", mainMenu);
  return ctx.scene.leave();
});

export function createBot(token) {
  const bot = new Telegraf(token);
  const stage = new Scenes.Stage([leadScene]);

  bot.use(session());
  bot.use(stage.middleware());

  bot.start((ctx) => ctx.reply(welcomeText(ctx), mainMenu));
  bot.command("menu", (ctx) => ctx.reply("Главное меню:", mainMenu));
  bot.command("id", (ctx) => ctx.reply(`Твой chat id: ${ctx.chat.id}`));
  bot.command("cancel", async (ctx) => {
    await ctx.scene.leave();
    return ctx.reply("Действие отменено.", mainMenu);
  });

  bot.action("menu_services", async (ctx) => {
    await ctx.answerCbQuery();
    return ctx.editMessageText(servicesText(), mainMenu);
  });

  bot.action("menu_prices", async (ctx) => {
    await ctx.answerCbQuery();
    return ctx.editMessageText(pricesText(), mainMenu);
  });

  bot.action("menu_faq", async (ctx) => {
    await ctx.answerCbQuery();
    return ctx.editMessageText(faqText(), mainMenu);
  });

  bot.action("lead_start", async (ctx) => {
    await ctx.answerCbQuery();
    return ctx.scene.enter("lead");
  });

  bot.on(message("text"), (ctx) => ctx.reply("Открой меню или напиши /start.", mainMenu));

  bot.catch((error, ctx) => {
    console.error(`Bot error for update ${ctx.update.update_id}`, error);
    return ctx.reply("Что-то пошло не так. Попробуй /start.");
  });

  return bot;
}
