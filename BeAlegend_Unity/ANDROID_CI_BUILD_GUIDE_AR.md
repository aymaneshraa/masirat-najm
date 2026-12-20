# دليل بناء Android APK لمشروع Be A Legend Unity

## مسار البناء الذي أُضيف
- Workflow: `.github/workflows/Build Be A Legend Unity Android APK.yml`
- Entry point: `Assets/Editor/BeALegendCIBuilder.cs`
- Unity version pinned to: `6000.6.12f1`
- Target: Android APK, ARM64, IL2CPP, minimum API 23.
- Output expected: `BeAlegend_Unity/Builds/Android/MasiratNajm.apk`
- Artifact name: `be-a-legend-unity-android-apk`

## ما ينفذه مسار البناء
1. يتحقق من وجود ترخيص Unity المخصص للـCI.
2. يستورد GLB باستخدام حزمة glTFast الموجودة في manifest.
3. يشغل مولد اللاعب والـAnimator الموجود في المشروع.
4. ينشئ مشهد المباراة الافتراضي ويسجله في Build Settings إذا لم يكن موجودًا.
5. يضبط إعداد Android إلى IL2CPP وARM64 ثم يبني APK.
6. يتحقق من نتيجة BuildPipeline ووجود ملف APK قبل رفعه كـArtifact.

## المطلوب قبل تشغيله
- إضافة Secret باسم `UNITY_LICENSE` في GitHub:
  Repository → Settings → Secrets and variables → Actions → New repository secret.
- تكون قيمة Secret محتوى ملف ترخيص Unity المناسب لاستخدام CI. لا تضع الترخيص في ملفات المشروع ولا ترسله داخل المحادثة.
- بعد إضافة الترخيص: Actions → Build Be A Legend Unity Android APK → Run workflow، مع اختيار الفرع `be-a-legend-full-unity-build`.

## الحالة الفعلية
- تم تجهيز ملفات Workflow وBuild entry point في المستودع.
- لم يتم تشغيل Workflow من هذه الجلسة؛ اتصال GitHub المتاح هنا يقرأ ويكتب ملفات المستودع ولا يعرض إجراء تشغيل workflow_dispatch.
- لا توجد نتيجة Actions أو APK artifact مثبتة حتى الآن.
- وجود Secret `UNITY_LICENSE` لا يمكن التحقق منه عبر صلاحيات القراءة المتاحة هنا.
- لا يغيّر مسار البناء إصدار Unity أو manifest، ولا يضيف ملفات Library إلى المستودع.
