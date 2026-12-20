# الدفعة 757 — تشغيل مباراة الموسم وترحيل النتيجة

## المنفذ
- إضافة CareerProgression.RegisterSeasonFixtureResult لتسجيل نتيجة المباراة في سجل الموسم باستخدام معرّف المباراة/المواجهة الثابت نفسه.
- رفض تسجيل نتيجة لمعرّف فارغ، أو نتيجة سالبة، أو معرّف لا يطابق هوية المواجهة، أو مواجهة مسجلة مسبقًا.
- إضافة MatchRuntime.SetCareerFixtureIdentity حتى تحمل المباراة التي اختارها اللاعب معرّف المواجهة بدل إنشاء هوية منفصلة.
- عند صافرة النهاية، يسجل MatchRuntime النتيجة في سجل المسيرة ثم يحاول ترحيلها إلى سجل الموسم؛ المواجهات العادية لا تطابق معرّف أي fixture، ولذلك لا تلوث جدول الموسم.
- إضافة زر PLAY NEXT FIXTURE في تبويب SEASON. يختار أول مواجهة غير مكتملة لنادي اللاعب، ويحوّل الناديين في شاشة ما قبل المباراة إلى طرفي المواجهة، ثم يغلق لوحة المسيرة ويطلب من اللاعب الضغط على KICK OFF.
- عند بدء المباراة المختارة، يستخدم النظام fixtureId كـ activeMatchId وكـ CurrentMatchId؛ لذلك يستمر نفس المعرّف عبر الحفظ والاستعادة الحالية التي تحفظ matchId.
- إضافة اختبار تكاملي يتحقق من حفظ النتيجة ومنع تسجيلها مرة ثانية.

## حدود الدفعة
- زر PLAY NEXT FIXTURE يجهز المباراة ويعيد اللاعب إلى شاشة ما قبل المباراة؛ يلزم ضغط KICK OFF لبدئها.
- يتم اختيار أول مواجهة غير مكتملة للنادي من الجدول، وليس هناك بعد نظام انتقال تلقائي بين الجولات أو محاكاة نتائج بقية الأندية.
- لا تزال مواعيد التقويم وأوقات الانطلاق غير موجودة.
- لم يتم تشغيل Unity Play Mode أو بناء APK في هذه الجلسة؛ تم رفع الملفات وإعادة قراءتها والتحقق من وجود نقاط الربط والاختبار المضاف فقط.

## تحقق بعد الرفع
- CareerProgression.cs: result API and duplicate guard present.
- MatchRuntime.cs: fixture identity setter and full-time result handoff present.
- BeALegendBootstrap.cs: PLAY NEXT FIXTURE selection, team refresh, and kickoff identity handoff present.
- BeALegendPlayModeIntegrationTests.cs: fixture result idempotency audit registered.
