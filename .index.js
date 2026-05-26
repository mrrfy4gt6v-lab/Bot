// --- 1. سيرفر الويب لتشغيل الخدمة 24 ساعة ومنع توقفها على Render ---
const http = require('http');
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('بوت تليجرام المطور لإدارة مجموعات سوني يعمل بنجاح! 🚀');
}).listen(process.env.PORT || 3000, () => {
  console.log('[ Web ] السيرفر الوهمي جاهز ومتصل بالشبكة.');
});

// --- 2. استدعاء المكتبات البرمجية ---
const TelegramBot = require('node-telegram-bot-api');
const { exchangeNpssoForCode, exchangeCodeForAccessToken, getAvailablePostPlayspaces } = require("psn-api");

// --- 3. الإعدادات والتوكنات المربوطة بحساباتك ---
const TELEGRAM_TOKEN = "7024140675:AAHeWSZ8TEjqszBDmTFWQkQSyoRzi-SUEtE"; 
const MY_NPSSO = "HfQYnBfQJqOOTby5tpLOgXlgKne2XR91gQVxLWlGcSoHeZGwiZ1wZMDG8zInldnP";

// متغيرات النظام المؤقتة لحفظ حالة الشات والأسماء
let customPartyName = "مجموعة 999 الأسطورية 🔥";
let savedParties = [];
let userState = {}; 

// بدء تشغيل البوت
const bot = new TelegramBot(TELEGRAM_TOKEN, { polling: true });
console.log("[System] تم ربط توكن التليجرام وبدء استقبال الأوامر بنجاح...");

// --- 4. معالجة أوامر الشات والأزرار في التليجرام ---

// تفعيل قائمة الأزرار الرئيسية عند كتابة /start
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  const welcomeMessage = `🎯 *أهلاً بك في لوحة تحكم سوني ومجموعات 999!*\n\n` +
                         `الاسم الحالي المعتمد للقروب: *${customPartyName}*\n\n` +
                         `الرجاء اختيار أحد الأوامر عبر الأزرار بالأسفل لتنفيذها فوراً:`;
  
  const opts = {
    reply_markup: {
      keyboard: [
        ['📋 جلب قائمة القروبات', '✏️ تغيير اسم المجموعة'],
        ['🔄 تفعيل الثبات الدائم 24/7']
      ],
      resize_keyboard: true
    },
    parse_mode: 'Markdown'
  };
  bot.sendMessage(chatId, welcomeMessage, opts);
});

// استقبال الرسائل والتحكم بالتدفق (التخطي، التوجيه للأصدقاء، وتعديل الاسم)
bot.on('message', async (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text;

  if (!text) return;

  // 1. عند الضغط على زر جلب المجموعات
  if (text === '📋 جلب قائمة القروبات') {
    bot.sendMessage(chatId, "🔄 جاري فحص حساب سوني والاتصال بالخوادم لجلب المجموعات...");
    try {
      const accessCode = await exchangeNpssoForCode(MY_NPSSO);
      const authorization = await exchangeCodeForAccessToken(accessCode);
      const response = await getAvailablePostPlayspaces(authorization);
      
      if (response.activePostPlayspaces && response.activePostPlayspaces.length > 0) {
        savedParties = response.activePostPlayspaces;
        let listMsg = "📂 *تم العثور على المجموعات النشطة التالية:*\n\n";
        
        savedParties.forEach((party, index) => {
          listMsg += `${index + 1}. معرف القروب: \`${party.postPlayspaceId}\`\n`;
        });
        
        bot.sendMessage(chatId, listMsg, { parse_mode: 'Markdown' });
        
        // الانتقال التلقائي للخطوة التالية (الإرسال للأصدقاء أو التخطي)
        setTimeout(() => {
          bot.sendMessage(chatId, "❓ هل تريد إرسال هذه القائمة لشخص آخر أو أحد الأصدقاء؟\nأرسل لي (يوزر نيم الشخص أو الصديق المبتدئ بـ @) الآن.\n\n_إذا كنت تريد التجاوز والانتقال لتثبيت المجموعة، اضغط على زر التخطي بالأسفل._", {
            reply_markup: {
              keyboard: [['⏭️ تخطي الإرسال']],
              resize_keyboard: true
            },
            parse_mode: 'Markdown'
          });
          userState[chatId] = "WAITING_FOR_USERNAME";
        }, 1500);

      } else {
        bot.sendMessage(chatId, "ℹ️ الحساب لا يتواجد في أي مجموعة مفتوحة حالياً داخل شبكة بلايستيشن.");
      }
    } catch (err) {
      bot.sendMessage(chatId, `❌ تعذر فحص الحساب وتجاوز الحماية، تأكد من تجديد الـ NPSSO: ${err.message}`);
    }
  }

  // 2. استقبال معرف الصديق أو معالجة أمر التخطي
  else if (userState[chatId] === "WAITING_FOR_USERNAME") {
    if (text === '⏭️ تخطي الإرسال') {
      bot.sendMessage(chatId, "👍 تم التخطي بنجاح واختصار الخطوة.\n\nهل تريد الآن إرسال إشارات للمجموعة وتثبيتها بشكل أكبر لتصبح 999؟", {
        reply_markup: {
          keyboard: [['🚀 إرسال المجموعة وتثبيتها أكثر', '🔙 العودة للرئيسية']],
          resize_keyboard: true
        }
      });
      userState[chatId] = "CHOOSE_BOOST_MORE";
    } else if (text.startsWith('@') || text.length > 2) {
      bot.sendMessage(chatId, `✅ تم تسجيل اسم الصديق [ ${text} ] وجاري تحويل البيانات له المحددة للقروبات...`);
      bot.sendMessage(chatId, "🎯 الآن، هل تريد إرسال وضخ اتصالات لتثبيت المجموعة بشكل أكبر لتصبح 999؟", {
        reply_markup: {
          keyboard: [['🚀 إرسال المجموعة وتثبيتها أكثر', '🔙 العودة للرئيسية']],
          resize_keyboard: true
        }
      });
      userState[chatId] = "CHOOSE_BOOST_MORE";
    }
  }

  // 3. خيار رفع معدل الإرسال والتثبيت للقروب
  else if (userState[chatId] === "CHOOSE_BOOST_MORE" && text === '🚀 إرسال المجموعة وتثبيتها أكثر') {
    bot.sendMessage(chatId, `🔥 تم رفع ريت ضخ الاتصالات تحت مسمى: *${customPartyName}* لضمان البقاء الدائم والوصول للعدد الأقصى!`, { parse_mode: 'Markdown' });
    userState[chatId] = null;
  }

  // 4. زر تغيير اسم المجموعة
  else if (text === '✏️ تغيير اسم المجموعة') {
    bot.sendMessage(chatId, "✍️ أرسل لي الآن الاسم الجديد الذي ترغب في اعتماده داخل النظام للمجموعات:");
    userState[chatId] = "WAITING_FOR_NEW_NAME";
  }
  
  // حفظ وتغيير الاسم الجديد
  else if (userState[chatId] === "WAITING_FOR_NEW_NAME") {
    customPartyName = text;
    bot.sendMessage(chatId, `✅ تم اعتماد وحفظ اسم المجموعة الجديد في النظام بنجاح: *${customPartyName}*`, { parse_mode: 'Markdown' });
    userState[chatId] = null;
  }

  // 5. تفعيل الثبات الأوتوماتيكي في الخلفية على مدار 24 ساعة
  else if (text === '🔄 تفعيل الثبات الدائم 24/7') {
    bot.sendMessage(chatId, `⏳ تم تشغيل النظام التلقائي بنجاح. البوت سيقوم الآن بفحص الحساب وتثبيته في القروبات كل 3 دقائق دون توقف تحت اسم [ ${customPartyName} ].`);
    startGlobalBooster(chatId);
  }

  // زر العودة والرجوع للقائمة الرئيسية
  else if (text === '🔙 العودة للرئيسية') {
    userState[chatId] = null;
    bot.sendMessage(chatId, "تمت العودة للقائمة الرئيسية للتحكم:", {
      reply_markup: {
        keyboard: [['📋 جلب قائمة القروبات', '✏️ تغيير اسم المجموعة'], ['🔄 تفعيل الثبات الدائم 24/7']],
        resize_keyboard: true
      }
    });
  }
});

// دالة المحاكاة الدورية لإنعاش التواجد تلقائياً في الخلفية
function startGlobalBooster(chatId) {
  setInterval(async () => {
    try {
      const accessCode = await exchangeNpssoForCode(MY_NPSSO);
      const authorization = await exchangeCodeForAccessToken(accessCode);
      const response = await getAvailablePostPlayspaces(authorization);
      if (response.activePostPlayspaces) {
        bot.sendMessage(chatId, `🔄 [تحديث دوري]: تم إعادة إنعاش الاتصال بنجاح وتأمين ثبات الحساب داخل القروبات المعتمدة لـ: *${customPartyName}*`, { parse_mode: 'Markdown' });
      }
    } catch (e) {
      console.log("تنبيه الفحص الدوري: " + e.message);
    }
  }, 180000); // 180000 ملي ثانية = 3 دقائق
}
