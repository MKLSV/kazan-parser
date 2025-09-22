const axios = require("axios");
const cheerio = require("cheerio");
const fs = require("fs");
const { URL } = require("url");

const BASE_PAGE = "https://kuda-kazan.ru/event/all/all/{page}/";
const HEADERS = {
  "User-Agent": "Mozilla/5.0 (compatible; ScraperBot/1.0; +https://example.com/bot)",
};

function urlJoin(base, href) {
  try {
    return new URL(href, base).toString();
  } catch (err) {
    return href;
  }
}

function parseEventsFromHtml(html, baseUrl = "https://kuda-kazan.ru") {
  const $ = cheerio.load(html);
  const out = [];

  $("div.event").each((_, ev) => {
    const el = $(ev);

    // title/link
    const a =
      el.find("h2 a").first() ||
      el.find(".eventname a").first() ||
      el.find('a[itemprop="url"]').first();
    let title = null;
    let link = null;
    if (a && a.length) {
      title = a.text().trim() || null;
      const href = a.attr("href");
      link = href ? urlJoin(baseUrl, href) : null;
    } else {
      const h2 = el.find("h2").first();
      title = h2 && h2.length ? h2.text().trim() : null;
    }

    // dates
    const start = el.find('span[itemprop="startDate"]').first();
    const end = el.find('span[itemprop="endDate"]').first();
    const start_date = start && start.length ? start.text().trim() : null;
    const end_date = end && end.length ? end.text().trim() : null;

    // price
    const priceTag = el.find(".bottom_block .ticket").first().length
      ? el.find(".bottom_block .ticket").first()
      : el.find(".bottom_block a.ticket").first();
    const price_text = priceTag && priceTag.length ? priceTag.text().replace(/\s+/g, " ").trim() : "";
    let price_value = null;
    if (priceTag && priceTag.length) {
      const pspan = priceTag.find('span[itemprop="price"]').first();
      if (pspan && pspan.length) {
        price_value = pspan.text().trim();
      }
    }

    // detect free
    let is_free = false;
    if (price_text && /бесплат/i.test(price_text)) is_free = true;
    if (price_value !== null && price_value === "0") is_free = true;

    // location
    const loc =
      el.find('.content [itemprop="name"]').first().length
        ? el.find('.content [itemprop="name"]').first()
        : el.find(".place").first().length
        ? el.find(".place").first()
        : el.find(".content").first().length
        ? el.find(".content").first()
        : null;
    const location = loc && loc.length ? loc.text().replace(/\s+/g, " ").trim() : null;

    out.push({
      title,
      link,
      start_date,
      end_date,
      price_text,
      price_value,
      is_free,
      location,
    });
  });

  return out;
}

async function scrapeFreePages({ maxPages = 12, sleep = 0.8 } = {}) {
  const client = axios.create({
    headers: HEADERS,
    timeout: 15000,
  });

  const collected = [];

  for (let page = 1; page <= maxPages; page++) {
    const url = BASE_PAGE.replace("{page}", String(page));
    console.log(`Запрашиваю страницу ${page}: ${url}`);

    let resp;
    try {
      resp = await client.get(url);
    } catch (err) {
      console.log(`Ошибка запроса страницы ${page}: ${err.message}. Пропускаю.`);
      break;
    }

    if (resp.status !== 200) {
      console.log(`HTTP ${resp.status} на странице ${page} — прекращаю обход.`);
      break;
    }

    const events = parseEventsFromHtml(resp.data, url);
    if (!events || events.length === 0) {
      console.log(`На странице ${page} не найдено событий. Останавливаюсь.`);
      break;
    }

    const free = events.filter((e) => e && e.is_free);
    console.log(`  Всего событий на странице: ${events.length}; Бесплатных: ${free.length}`);
    free.forEach((e) => {
      console.log(`  -> БЕСПЛАТНО: ${e.title} | ${e.start_date} | ${e.location} | ${e.link}`);
      collected.push(e);
    });

    // sleep
    await new Promise((r) => setTimeout(r, Math.round(sleep * 1000)));
  }


return collected
}


module.exports = {
    scrapeFreePages
}
