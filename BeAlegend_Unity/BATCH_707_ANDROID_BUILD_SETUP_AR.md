# الدفعة 707 — إعداد بناء Android قابل للتكرار

## المشكلة
المستودع لا يحتوي إعدادات Player/Android محفوظة، ولذلك لم يكن بالإمكان إثبات أن نسخة Android ستُبنى بمعمارية 64-bit أو باستخدام IL2CPP.

## التنفيذ
أضيف الملف:
- `Assets/Editor/BeALegendAndroidBuildSetup.cs`

ويقدم أداتين من قائمة Unity:
- `Be A Legend > Android > Configure 64-bit Android Build`
- `Be A Legend > Android > Validate Android Build Settings`

أداة الضبط تعيّن إعدادات Android فقط:
- Scripting Backend: IL2CPP.
- Target Architectures: ARM64 فقط (arm64-v8a).
- Minimum API: Android API 23.
- Target API: Automatic (أعلى SDK مثبت على جهاز البناء).

الأداة لا تغيّر منصة البناء النشطة، ولا تبدأ بناءً تلقائيًا، ولا تعدّل إعدادات منصات أخرى. أداة التحقق ترفض أي اختلاف عن العقد أعلاه.

## سبب الاختيارات
Unity توضح أن ARM64 يتطلب IL2CPP، وأن API المستهدف يمكن ضبطه على Automatic ليتبع أحدث SDK مثبت. تم اعتماد API 23 كحد أدنى محافظ لمشروع لا يستخدم حاليًا حزم Android أصلية ظاهرة في manifest.

## التحقق
- تمت مراجعة أسماء API المستخدمة مقابل توثيق Unity 6.
- لم يتم تشغيل Unity Editor أو تنفيذ Android build في بيئة هذه الجلسة؛ لذلك لا ندعي نجاح Compile أو APK.
- بعد فتح المشروع في Unity 6000.6.12f1، شغّل Configure مرة واحدة، ثم Validate، ثم نفّذ Build Android من المحرر بعد تثبيت Android Build Support مع SDK/NDK وOpenJDK.

## حدود الدفعة
هذه الدفعة تضيف إعدادًا صريحًا وقابلًا للتدقيق؛ لا تمثل إثباتًا أن APK بُني أو اختُبر على جهاز فعلي.
