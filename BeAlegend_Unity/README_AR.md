# كن أسطورة — Unity Edition

مشروع Unity مستقل. النسخة الأصلية محفوظة على الفرع `main`.

## بيئة المشروع
- Unity `6000.0.32f1` عبر Unity Hub.
- Unity glTFast `com.unity.cloud.gltfast` الإصدار `6.21.0` لاستيراد ملف GLB.
- ملف الشخصية: `Assets/Art/Characters/Sports_Male_01_animations.glb`.

## تشغيل المباراة
- WASD/الأسهم للحركة، Shift للركض، Space للتسديد، X للتمرير، Tab لتبديل اللاعب.
- Android: عصا يسار الشاشة وأزرار SHOOT وPASS وSWITCH وRUN يمين الشاشة.
- ملعب 105×68 مترًا، مرميان، كرة فيزيائية، 11 لاعبًا لكل فريق.
- كاميرا بث، AI تمهيدي، حارس متحرك، تحكم وتبديل وتمرير وتسديد.
- تصحيح احتساب الأهداف حسب جهة المرمى، تأخير إعادة اللعب، نتيجة ووقت المباراة.
- حفظ مهني محلي عبر PlayerPrefs: مستوى وخبرة ومشاركات وفوز وتعادل وخسارة وأهداف وعملات.

## استيراد الشخصية وربط الحركات
ملف GLB يحتوي على هيكل عظمي واحد مشترك بين شبكتي Skinned Mesh، مع 80 مفصلًا في كل Skin، و10 مقاطع حركة:
- Locomotion: `idle`, `walk`, `run`.
- Idle variations: `idle_2`, `idle_3`.
- Actions: `cheer`, `clap`, `dancing`, `talk`, `wave`.

الاستيراد مضبوط عبر glTFast بنمط Mecanim. الشخصية تُجهز كـGeneric Rig لأن ملف المصدر لا يأتي بتعيين Humanoid Avatar جاهزًا. لا يتم استبدال حركات كرة القدم المفقودة بحركات غير مناسبة: لا توجد في هذا الملف حركات shoot/pass/tackle/dribble/save أو stumble/fall/get-up.

### خطوات Unity Editor
1. افتح المشروع بإصدار Unity المذكور، وانتظر انتهاء استيراد GLB في Project.
2. من القائمة `Be A Legend > Character Tools > Audit GLB Character` شغّل فحص الهيكل والحركات. الفحص يراجع مراجع العظام، العظام المفقودة أو المكررة، تطابق عدد العظام مع Bind Poses، وجود Root Bone، تطابق مسارات منحنيات الحركات مع Hierarchy، ووجود قنوات لليد والأصابع. كما يسجل منحنيات تغيير Scale الخاصة باليد والأصابع، ويصدر تحذيرًا عند خروج قيمها عن نطاق الفحص 0.85–1.15؛ الأداة لا تغيّر أي عظمة أو حركة تلقائيًا. النتيجة تظهر في Console كـ PASS أو PASS WITH WARNINGS أو FAIL.
3. شغّل `Be A Legend > Character Tools > Build Player Prefab`. ينشئ Generic Avatar وAnimator Controller وPrefab في `Assets/Resources/Players/`.
4. اضغط Play. سيستخدم Runtime Bootstrap الـPrefab تلقائيًا للفريقين، ويحتفظ بالـCapsule fallback فقط عند عدم وجود Prefab.

## حدود التحقق
تم فحص محتوى GLB مباشرة وتأكيد أسماء المقاطع والعظام. لم يتم تشغيل Unity Editor أو تنفيذ Compile أو بناء APK أو اختبار جهاز فعلي من بيئة العمل الحالية؛ لذلك يجب اعتماد نتيجة Audit والـConsole داخل Unity قبل اعتبار الدمج مختبرًا نهائيًا.


### فحص تشوه اليد والأصابع
ابدأ بنتيجة Audit قبل تغيير أي Scale للعظام. إذا ظهر FAIL في العظام أو Bind Poses أو مسارات الحركة، أصلح الاستيراد/الهيكل أولًا. إذا ظهر PASS وكانت العظام ومسارات الأصابع موجودة، لكن اليد ما زالت تتمدد بصريًا، فالمشكلة تحتاج معاينة Play Mode ومقارنة وضعية اليد مع الحركة الأصلية؛ لا تُعدّل أطوال الأصابع عشوائيًا ولا تحوّل هذا المصدر إلى Humanoid Retarget ما دام Generic playback يعمل على نفس الهيكل.
