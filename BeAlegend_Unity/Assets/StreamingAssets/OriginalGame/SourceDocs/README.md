# مسيرة نجم — مشروع Android / GitHub (مرشح التطوير V137)

هذه الحزمة مبنية على V136 التي أكدت اختبارها، وتضيف V137 ترتيبًا جديدًا لقائمة الإيقاف: بطاقة نتيجة واحدة أعلى القائمة، وقسم «إدارة الفريق» مكان مدخل الإحصائيات المكرر، وإعدادات إيقاف مختصرة للتحكم والصوت والكاميرا، وزر اختيار الجانبين للمباراة الودية فقط. وتحافظ على خط V109 المعتمد لسلامة اليد، وقسم إدارة الفريق الموحد الذي يجمع التكتيكات والأدوار والتبديلات، وتحليل المباراة والأنظمة التكتيكية والدفاعية السابقة. المشروع داخل هيكل Apache Cordova القياسي مع إعداد Android أفقي وسير عمل GitHub Actions لبناء APK تجريبي تلقائيًا.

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

## إضافة V125 — تحليل المباراة

أثناء المباراة افتح قائمة الإيقاف ثم اختر «إحصائيات المباراة». تعرض اللوحة الاستحواذ والتسديدات والتسديدات على المرمى والتمريرات ودقتها والافتكاكات والأخطاء والبطاقات وأبرز ثلاثة لاعبين من كل فريق. هذه البيانات قراءة فقط ولا تغيّر نتيجة المباراة أو محرك اللعب.

تم فحص JavaScript واختبار حسابات الإحصائيات آليًا؛ يلزم اختبار الواجهة بصريًا على هاتف Android.

## فحص المصدر

```powershell
npm run check:web
```

يفحص هذا الأمر وجود الملفات الأساسية وصياغة ملفات JavaScript والمراجع المحلية المذكورة في `www/index.html`.


## إضافة V134 — إدارة الفريق الموحدة

من قائمة إيقاف المباراة افتح «إدارة الفريق». ستجد داخله ثلاث علامات تبويب: «التكتيكات» لتغيير أسلوب اللعب وطريقة الالتزام أو التكيف، و«أدوار اللاعبين» لتعيين التعليمات الفردية، و«التبديلات» لاختيار اللاعب الخارج والبديل. كل قسم يعيد استخدام وظائفه الأصلية، وزر العودة يعيدك إلى قائمة الإيقاف. التبديلات تظل خاضعة لقواعد وضع المباراة وحد الخمسة تبديلات ونافذة التنفيذ.

تم فحص تكامل V134 آليًا واختبارات الرجوع V129–V133، بالإضافة إلى أنظمة V105/V106/V109 وسلامة اليد. يلزم اختبار العرض وسير التبديل على هاتف Android قبل النشر.


## إضافة V137 — ترتيب شاشة التوقف واختيار الجانبين

- بطاقة النتيجة أعلى شاشة الإيقاف هي المكان الوحيد لأسماء الفريقين والنتيجة؛ أزيل مدخل الإحصائيات المكرر ووُضع «إدارة الفريق» مكانه. تبقى «لمحة سريعة» ظاهرة، ويحتوي الصف السفلي على «الإعدادات» و«خروج» فقط.
- إعدادات شاشة التوقف تعرض التحكم والصوت والكاميرا فقط. تبويب الكاميرا يحتوي على زاوية الكاميرا وتتبعها والارتفاع والزوم. تختفي روابط فيسبوك وسياسة الخصوصية وبقية الأقسام في هذا المسار فقط، وتظل صفحة الإعدادات الكاملة متاحة من القائمة الرئيسية.
- زر «اختيار الجانبين» يحل محل اختيار الكاميرا بجانب «كمّل الماتش»، ويعمل في المباراة الودية فقط. يُمنع في الكأس والبطولات وكن أسطورة والمدرب والتدريب على مستوى الواجهة ومعالج التبديل القديم.
- لم تتغير ملفات محرك اللعب أو الهيكل واليد؛ بقي خط V109 والهيكل 53 عظمة والحركات 139.

اختبارات JavaScript وفحوص الربط الآلية متاحة عبر `npm run check:web` و`node scripts/test-v137-pause-cleanup-side-switch.mjs`. لم يتم اختبار Android بصريًا ضمن بيئة البناء.

V138: removed the duplicated lower team-name/score strip from the team analysis panel while keeping the top scoreboard; compacted pause and Team Management lists for high-zoom/narrow viewports. Gameplay and V109 hand/skeleton assets remain unchanged.


## V139 — Final Pause Layout Cleanup
- Removed the original V109 `.phead` duplicate scoreboard; the V126 top hero is the only visible team-name/score row.
- Removed Quick Snapshot from the pause card; detailed Match Analysis stays available as its own action.
- Pause layout is now four rows: scoreboard, Team Management, match actions, and Settings/Exit only.
- Preserved V109 hand baseline, 53-bone skeleton, and 139 animations.


## V140 — Content-Fit Pause Card
- Fixed the blank space above and below the main pause-menu controls by overriding the inherited `height:100%` on the pause card.
- The pause card now sizes itself to the visible scoreboard and controls, while retaining a safe maximum height for short screens/high zoom.
- The inner Team Management screen and all gameplay/rig/hand systems are excluded and unchanged.

Run `node scripts/test-v140-pause-content-height.mjs` and `npm run check:web` for automated checks. Android visual confirmation is still required.
