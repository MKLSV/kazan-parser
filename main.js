const TelegramApi = require('node-telegram-bot-api')
const { scrapeFreePages } = require('./scraper')
const token = "7534451530:AAGxiFv0OiRLJ0w_utKo6HbYKJdVep3ezEY"

const bot = new TelegramApi(token, { polling: true })

bot.setMyCommands([
    { command: '/start', description: 'Покажи ближайшие бесплатные мероприятия' },
    { command: '/info', description: 'Информация' },
    { command: '/game', description: 'Поиграем?' }
]
)


bot.on('message', async msg => {
    const text = msg.text
    const chatId = msg.chat.id

    if (text === '/start') {
        await bot.sendMessage(chatId, 'Загружаю данные...')
        await bot.sendSticker(chatId, 'https://media1.giphy.com/media/v1.Y2lkPTc5MGI3NjExanlmaHhqMnF3enBlZHM1d21uczdqamVvMzR1YzYzbTN6eXM2dTc2bCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/26BRuo6sLetdllPAQ/giphy.gif')
        let data = await scrapeFreePages()
        let sortedData = sortData(data)
        for (let i = 0; i < sortedData.length; i++) {
            await bot.sendMessage(chatId,
                sortedData[i].start_date === sortedData[i].end_date ?
                    `🎭${sortedData[i].title} \n 📅${sortedData[i].start_date} \n 📍${sortedData[i].location} \n 🔗Подробнее: \n${sortedData[i].link}`
                    :
                    `🎭${sortedData[i].title} \n 📅${sortedData[i].start_date} - 📅${sortedData[i].end_date} \n 📍${sortedData[i].location} \n 🔗Подробнее: \n${sortedData[i].link}`
            )
        }
        return bot.sendMessage(chatId, "Пока все!")


    }
    return bot.sendMessage(chatId, "Я тебя не понимаю!!")
})


function sortData(data) {
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];
    console.log("Сегодняшняя дата:", todayStr);

    const filtered = data.filter(d => new Date(d.start_date) >= today);
    const sortedDesc = filtered.sort((a, b) => new Date(b.start_date) - new Date(a.start_date));
    return sortedDesc
}
// bot.on('callback_query', async msg => {
//     const data = msg.data
//     const chatId = msg.message.chat.id
//     if (data === '/again') {
//         return startGame(chatId)
//     }
//     if (data == chats[chatId]) {
//         return  bot.sendMessage(chatId, `Твоя цифра - ${data}  Моя цифра - ${chats
//             [chatId]
//         } Поздравляю ты угадал!!!...задрот..`, againOptions)
//     }
//     else {
//         return  bot.sendMessage(chatId, `Твоя цифра - ${data}  Моя цифра - ${chats
//             [chatId]
//         } Такой задрот и не угадал...`, againOptions)
//     }

// })


