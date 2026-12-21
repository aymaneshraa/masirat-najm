# إصلاح أخطاء Unity Editor

## 1) InvalidOperationException من BeALegendProjectSetup

تم تعديل:
`Assets/Editor/BeALegendProjectSetup.cs`

لم يعد السكربت ينشئ Scene جديدة تلقائيًا عند فتح المشروع. هذا مقصود لأن المشروع يحتوي الآن على معاينة اللعبة الأصلية من:
`Tools > Masiret Nagm > Preview Original Game in Browser`

السكربت الآن:
- لا يعمل أثناء Play Mode أو أثناء تجميع/تحديث الأصول.
- لا يستدعي `EditorSceneManager.NewScene`.
- يسجّل `Assets/Scenes/BeALegendMatch.unity` في Build Settings فقط إذا كان الملف موجودًا بالفعل.
- إذا لم يكن ملف المشهد موجودًا، يترك المشهد المفتوح كما هو ولا ينشئ مشهدًا تجريبيًا.

بعد سحب آخر تحديث إلى جهازك:
1. أوقف Play Mode.
2. دع Unity ينهي Compile وAsset refresh.
3. أعد فتح المشروع إذا استمر عرض Stack Trace قديم.
4. استخدم Preview Original Game in Browser لاختبار مصدر اللعبة الأصلي.

## 2) ArgumentOutOfRangeException من UnityEditor.Search.SearchDatabase

هذا الخطأ صادر من فهرس Search الداخلي في نسخة Unity على الجهاز، وليس من سكربتات المباراة.

في إصدارات Unity 6 الحديثة، ملف الفهرس الافتراضي يوجد في:
`UserSettings/Search.index`

إعادة بناء الفهرس بأمان:
1. أغلق Unity Editor وUnity Hub تمامًا.
2. افتح مجلد مشروع Unity نفسه (المجلد الذي يحتوي Assets وProjectSettings).
3. افتح مجلد `UserSettings`.
4. إن وُجد `Search.index`، أعد تسميته إلى `Search.index.backup` بدل حذفه نهائيًا.
5. افتح المشروع مرة أخرى وانتظر إعادة إنشاء الفهرس.
6. لا تحذف `Assets` أو `Packages` أو `ProjectSettings` أو مجلد `Library` بالكامل كخطوة أولى.

إذا لم يوجد `Search.index` أو استمر الخطأ بعد إعادة إنشائه، أرسل نسخة Unity الدقيقة وسجل Editor.log لمراجعة السبب التالي.
