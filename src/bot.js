import { Markup, Scenes, session, Telegraf } from "telegraf";
import { message } from "telegraf/filters";
import { business, getAdminChatId } from "./config.js";

const mainMenu = Markup.inlineKeyboard([
  [Markup.button.callback("Услуги", "menu_services"), Markup.button.callback("Цены", "menu_prices")],
  [Markup.button.callback("Оставить заявку", "lead_start")],
  [Markup.button.callback("Вопросы", "menu_faq"), Markup.button.callback("Контакты", "menu_contacts")]
]);

const backMenu = Markup.inlineKeyboard([
  [Markup.button.callback("Оставить заявку", "lead_start")],
  [Markup.button.callback("Назад в меню", "menu_home")]
]);

function html(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function withHtml(markup) {
  return { parse_mode: "HTML", ...markup };
}

function welcomeText(ctx) {
  const firstName = ctx.from?.first_name ? `, ${ctx.from.first_name}` : "";

  return [
    `<b>${html(business.name)}</b>`,
    "",
    `Привет${html(firstName)}. Я помогу быстро оставить заявку.`,
    html(business.shortDescription),
    "",
    "<b>Что можно сделать:</b>",
    ...business.advantages.map((item) => `• ${html(item)}`),
    "",
    "Выбери раздел ниже."
  ].join("\n");
}

function servicesText() {
  return [
    "<b>Услуги</b>",
    "",
    ...business.services.map((service) => [
      `<b>${html(service.title)}</b>`,
      html(service.description),
      `<i>${html(service.price)}</i>`
    ].join("\n"))
  ].join("\n\n");
}

function pricesText() {
  return [
    "<b>Цены</b>",
    "",
    ...business.services.map((service) => `• <b>${html(service.title)}</b> — ${html(service.price)}`),
    "",
    "<i>Точная цена зависит от задачи. Оставь заявку, и я уточню детали.</i>"
  ].join("\n");
}

function faqText() {
  return [
    "<b>Вопросы</b>",
    "",
    ...business.faqs.map(([question, answer]) => `<b>${html(question)}</b>\n${html(answer)}`)
  ].join("\n\n");
}

function contactsText() {
  return [
    "<b>Контакты</b>",
    "",
    `Основной контакт: ${html(business.contacts)}`,
    "",
    "Быстрее всего оставить заявку через кнопку ниже."
  ].join("\n");
}

function leadSummary(data, ctx) {
  const username = ctx.from?.username ? `@${ctx.from.username}` : "без username";
  const userId = ctx.from?.id || "неизвестно";

  return [
    "<b>Новая заявка</b>",
    "",
    `<b>Имя:</b> ${html(data.name)}`,
    `<b>Контакт:</b> ${html(data.contact)}`,
    `<b>Что нужно:</b> ${html(data.request)}`,
    `<b>Когда удобно:</b> ${html(data.time)}`,
    "",
    `<b>Telegram:</b> ${html(username)}`,
    `<b>User ID:</b> ${html(userId)}`
  ].join("\n");
}

function leadPreview(data) {
  return [
    "<b>Проверь заявку</b>",
    "",
    `<b>Имя:</b> ${html(data.name)}`,
    `<b>Контакт:</b> ${html(data.contact)}`,
    `<b>Что нужно:</b> ${html(data.request)}`,
    `<b>Когда удобно:</b> ${html(data.time)}`,
    "",
    "Если всё верно, отправь заявку."
  ].join("\n");
}

const leadScene = new Scenes.WizardScene(
  "lead",
  async (ctx) => {
    ctx.wizard.state.lead = {};
    await ctx.reply("<b>Заявка</b>\n\nКак тебя зовут?", withHtml(Markup.inlineKeyboard([
      [Markup.button.callback("Отмена", "lead_cancel")]
    ])));
    return ctx.wizard.next();
  },
  async (ctx) => {
    if (!ctx.message || !("text" in ctx.message)) {
      await ctx.reply("Напиши имя текстом.");
      return;
    }

    ctx.wizard.state.lead.name = ctx.message.text.trim();
    await ctx.reply("<b>Контакт</b>\n\nОставь телефон или Telegram.", withHtml(Markup.inlineKeyboard([
      [Markup.button.callback("Отмена", "lead_cancel")]
    ])));
    return ctx.wizard.next();
  },
  async (ctx) => {
    if (!ctx.message || !("text" in ctx.message)) {
      await ctx.reply("Напиши контакт текстом.");
      return;
    }

    ctx.wizard.state.lead.contact = ctx.message.text.trim();
    await ctx.reply("<b>Задача</b>\n\nЧто нужно сделать?", withHtml(Markup.inlineKeyboard([
      [Markup.button.callback("Отмена", "lead_cancel")]
    ])));
    return ctx.wizard.next();
  },
  async (ctx) => {
    if (!ctx.message || !("text" in ctx.message)) {
      await ctx.reply("Опиши задачу текстом.");
      return;
    }

    ctx.wizard.state.lead.request = ctx.message.text.trim();
    await ctx.reply("<b>Время</b>\n\nКогда удобно связаться?", withHtml(Markup.inlineKeyboard([
      [Markup.button.callback("Отмена", "lead_cancel")]
    ])));
    return ctx.wizard.next();
  },
  async (ctx) => {
    if (!ctx.message || !("text" in ctx.message)) {
      await ctx.reply("Напиши удобное время текстом.");
      return;
    }

    ctx.wizard.state.lead.time = ctx.message.text.trim();
    await ctx.reply(leadPreview(ctx.wizard.state.lead), withHtml(Markup.inlineKeyboard([
      [Markup.button.callback("Отправить заявку", "lead_confirm")],
      [Markup.button.callback("Заполнить заново", "lead_restart"), Markup.button.callback("Отмена", "lead_cancel")]
    ])));
    return ctx.wizard.next();
  },
  async (ctx) => {
    await ctx.reply("Нажми кнопку под предыдущим сообщением: отправить, заполнить заново или отменить.");
  }
);

leadScene.action("lead_confirm", async (ctx) => {
  await ctx.answerCbQuery("Заявка отправляется");
  const adminChatId = getAdminChatId();
  const lead = ctx.wizard.state.lead;

  if (!lead?.name || !lead?.contact || !lead?.request || !lead?.time) {
    await ctx.reply("Данные заявки потерялись. Давай заполним заново.");
    return ctx.scene.reenter();
  }

  await ctx.telegram.sendMessage(adminChatId, leadSummary(lead, ctx), { parse_mode: "HTML" });
  await ctx.reply(
    "<b>Заявка отправлена</b>\n\nСкоро с тобой свяжутся. Если нужно добавить детали, можно оставить ещё одну заявку.",
    withHtml(mainMenu)
  );
  return ctx.scene.leave();
});

leadScene.action("lead_restart", async (ctx) => {
  await ctx.answerCbQuery();
  return ctx.scene.reenter();
});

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

  bot.start((ctx) => ctx.reply(welcomeText(ctx), withHtml(mainMenu)));
  bot.command("menu", (ctx) => ctx.reply(welcomeText(ctx), withHtml(mainMenu)));
  bot.command("id", (ctx) => ctx.reply(`Твой chat id: ${ctx.chat.id}`));
  bot.command("cancel", async (ctx) => {
    await ctx.scene.leave();
    return ctx.reply("Действие отменено.", mainMenu);
  });

  bot.action("menu_home", async (ctx) => {
    await ctx.answerCbQuery();
    return ctx.editMessageText(welcomeText(ctx), withHtml(mainMenu));
  });

  bot.action("menu_services", async (ctx) => {
    await ctx.answerCbQuery();
    return ctx.editMessageText(servicesText(), withHtml(backMenu));
  });

  bot.action("menu_prices", async (ctx) => {
    await ctx.answerCbQuery();
    return ctx.editMessageText(pricesText(), withHtml(backMenu));
  });

  bot.action("menu_faq", async (ctx) => {
    await ctx.answerCbQuery();
    return ctx.editMessageText(faqText(), withHtml(backMenu));
  });

  bot.action("menu_contacts", async (ctx) => {
    await ctx.answerCbQuery();
    return ctx.editMessageText(contactsText(), withHtml(backMenu));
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
