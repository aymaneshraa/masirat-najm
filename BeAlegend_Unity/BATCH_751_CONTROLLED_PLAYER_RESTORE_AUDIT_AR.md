# الدفعة 751 — التحقق من استعادة اللاعب الذي كان المستخدم يتحكم فيه

## الفجوة
لقطة المباراة تخزن `controlledHomePlayerId` ويستخدمه `TryRestoreMatchSaveData` لإعادة `controlledIndex`. كان اختبار الاستعادة المباشر يتحقق من النتيجة والوقت ومواقع اللاعبين والكرة، لكنه لم يثبت أن نفس اللاعب يعود تحت التحكم اليدوي بعد Continue.

## التنفيذ
- تعديل `AuditLiveMatchSaveRestoration` ليحدد هوية لاعب المنزل المحفوظ صراحةً في `controlledHomePlayerId`.
- إضافة تأكيد عبر `MatchRuntime.IsControlled(homeAgent)` بعد الاستعادة.
- التحقق من أن الاستكمال لا يحوّل التحكم تلقائيًا إلى لاعب آخر رغم وجود هوية صالحة للاعب الأصلي.

## الملفات
- `Assets/Editor/BeALegendPlayModeIntegrationTests.cs`

## حدود التحقق
تم رفع الاختبار إلى الفرع `be-a-legend-full-unity-build`. لم يتم تشغيل Unity Play Mode أو بناء Android/Windows في هذه الجلسة، لذا الاختبار مضاف ولم يُعلن نجاح تنفيذه.
