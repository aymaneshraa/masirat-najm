# الدفعة 749 — حفظ واستعادة دوران الكرة

## الفجوة
مسار لقطة المباراة كان يحفظ موضع الكرة وسرعتها الخطية فقط، بينما مسار الاستعادة كان يضبط `Rigidbody.angularVelocity` على الصفر. لذلك لم تكن استعادة المباراة تعيد حالة دوران الكرة التي كانت موجودة لحظة الحفظ.

## التنفيذ
- إضافة `ballAngularVelocity` إلى `MatchSaveData`.
- التحقق من أن مركبات سرعة الدوران أرقام finite عند وجود لقطة للكرة.
- التقاط `Rigidbody.angularVelocity` ضمن لقطة المباراة، ورفض الحفظ إذا كانت غير صالحة.
- إعادة سرعة الدوران المحفوظة عند استعادة المباراة بدل تصفيرها.
- الحقل الجديد اختياري في JSON القديم؛ ملفات schema v1 السابقة التي لا تحتويه تفك إلى قيمة Vector3 الافتراضية (صفر)، دون تغيير رقم schema.

## الاختبارات المضافة/المعدلة
- توسيع `AuditLiveMatchSaveRestoration` للتحقق من استعادة سرعة دوران الكرة بجانب الموضع والسرعة الخطية.
- توسيع `AuditVersionedMatchSaveData` لرفض سرعة دوران غير finite.

## الملفات
- `Assets/Scripts/MatchSaveData.cs`
- `Assets/Scripts/MatchRuntime.cs`
- `Assets/Editor/BeALegendPlayModeIntegrationTests.cs`

## التحقق والحدود
تم رفع التعديلات والتقرير على الفرع `be-a-legend-full-unity-build`، والتحقق من وجود الحقل في نموذج الحفظ، والتقاطه واستعادته في runtime، ووجود تأكيدات الاختبار. لم يتم تشغيل Unity Editor أو Play Mode أو بناء Android/Windows في هذه الجلسة.
