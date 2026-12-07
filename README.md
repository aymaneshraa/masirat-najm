# مسيرة نجم — مشروع Android / GitHub (نسخة اللعبة v22)

هذه الحزمة تحتوي على ملفات اللعبة v22 داخل هيكل Apache Cordova القياسي، مع إعداد Android أفقي وسير عمل GitHub Actions لبناء APK تجريبي تلقائيًا.

> هذه الحزمة مصدر مشروع جاهز للبناء، وليست APK جاهزًا للتثبيت. ملف APK يظهر بعد نجاح عملية البناء على GitHub Actions أو على الكمبيوتر.

## رفع المشروع على GitHub

1. نزّل ملف ZIP وفك ضغطه على الكمبيوتر.
2. أنشئ مستودعًا جديدًا على GitHub باسم مثل `masirat-najm`.
3. الأسهل على Windows: افتح GitHub Desktop، ثم `File > Clone Repository` واستنسخ المستودع الجديد إلى جهازك.
4. انسخ **كل محتويات** المجلد الذي فُك ضغطه إلى مجلد المستودع المستنسخ، مع الحفاظ على المجلدات `www` و`res` و`.github`.
5. من GitHub Desktop اكتب رسالة مثل `Upload Masirat Najm v22` ثم اضغط `Commit to main` وبعدها `Push origin`.
6. افتح صفحة المستودع على GitHub ثم تبويب `Actions`. سيبدأ سير العمل `Build Android APK` تلقائيًا بعد الرفع. ويمكن تشغيله يدويًا من `Run workflow`.
7. عند نجاح البناء، افتح نتيجة التشغيل ثم قسم `Artifacts` ونزّل `masirat-najm-debug-apk.zip`. فك ضغطه لتحصل على ملف APK.

**مهم:** لا ترفع ملف ZIP نفسه باعتباره ملفات المشروع داخل المستودع. فك ضغطه أولًا وارفع الملفات والمجلدات الموجودة بداخله.

## بناء APK على Windows يدويًا

### المتطلبات

- Node.js 22 (إصدار 22.9 أو أحدث ضمن السلسلة 22).
- Java JDK 17.
- Android Studio مع Android SDK Platform 36 وBuild Tools 36.0.0 وPlatform Tools.
- اتصال إنترنت أول مرة لتنزيل Cordova ومنصة Android ومكونات Gradle.

### الأوامر

افتح PowerShell داخل مجلد المشروع:

```powershell
npm install
npm run check:web
npx cordova platform add android@15.1.0
npx cordova requirements android
npx cordova build android --debug
```

بعد نجاح البناء ستجد APK هنا:

```text
platforms/android/app/build/outputs/apk/debug/app-debug.apk
```

يمكنك فتح مجلد Android الناتج في Android Studio من:

```text
platforms/android
```

ولا تعدّل ملفات اللعبة داخل `platforms/android`؛ ملفات المصدر الأصلية موجودة في `www`.

## إعدادات Android المضمنة

- اسم التطبيق: مسيرة نجم.
- Application ID: `com.masiratnajm.game`.
- اتجاه الشاشة: Landscape فقط.
- ملء الشاشة: مفعّل.
- Minimum SDK: Android 7.0 / API 24.
- Target / Compile SDK: API 36.
- Cordova CLI: 13.0.0.
- Cordova Android: 15.1.0.

## ملاحظات مهمة عن APK

- سير GitHub Actions ينتج **Debug APK** للتثبيت والتجربة على الهاتف. هذا ليس إصدار متجر Google Play النهائي.
- إصدار Play Store يحتاج إنشاء مفتاح توقيع خاص (keystore) وحفظه بأمان، ثم إعداد توقيع Release منفصل. لا ترفع keystore أو كلمات مروره إلى GitHub.
- لا يوجد أونلاين حقيقي في اللعبة حتى الآن؛ المشروع الحالي مباراة محلية ضد AI.
- تم الحفاظ على قفل الاتجاه الأفقي الموجود في إصدار الويب، وأضيف إعداد Cordova الأصلي `Orientation=landscape`.

## فحص المصدر

```powershell
npm run check:web
```

يفحص هذا الأمر وجود الملفات الأساسية وصياغة ملفات JavaScript والمراجع المحلية المذكورة في `www/index.html`.
