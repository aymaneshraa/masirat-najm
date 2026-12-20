# جرد دفعات Be A Legend من 1 إلى 520

- الفرع الذي جرى جرده: `be-a-legend-full-unity-build`
- تاريخ الجرد: 19 ديسمبر 2026.
- حجم الجرد: 520 رقمًا من 1 إلى 520، دون فجوات في أرقام القائمة.
- مصادر العناوين: خطة النقل للدفعات المبكرة، README للدفعات التي تحمل عناوين مرقمة، ورسائل Commit للكود/التوثيق لاستكمال العناوين غير الموجودة في README.
- هذا جرد للعناوين ومجموعات العمل مع مراجعة فروق منتقاة، وليس تدقيقًا سطرًا بسطر لكل Commit تاريخي.
- README الحالي لا يسجل العناوين المرقمة بصورة متصلة: توجد عناوين 377–417 و471–520، بينما عناوين 418–470 استعيدت من سجل Commit. خطة النقل تغطي المراحل المبكرة حتى 141.

## منهج منع التكرار

- لا توجد عناوين متطابقة حرفيًا بعد تطبيع المسافات والحروف في الجرد المستعاد.
- توجد مجموعات متقاربة موضوعيًا. تشابه العنوان لا يعني أن التنفيذ مكرر؛ لذلك تُذكر الأزواج أدناه كتحذيرات مراجعة لا كأخطاء مؤكدة.
- قبل أي دفعة جديدة: افحص الدالة ومسارات الاستدعاء والـCommit diff السابق، ثم دوّن ما يختلف سلوكيًا. لا تقبل إعادة صياغة شرط موجود باعتباره دفعة جديدة.

## تغطية المجالات

| المجال | عدد العناوين المطابقة بالكلمات المفتاحية* |
|---|---:|
| الواجهة والعرض والكاميرا | 5 |
| القوائم والتبديلات والأهلية | 120 |
| الذكاء الاصطناعي والتمركز | 16 |
| متنوع/مراجعة مصدر | 88 |
| التحكم بالكرة واللمسة | 149 |
| الالتحام والافتكاك والتصادم | 20 |
| حارس المرمى | 28 |
| الاستئنافات والكرات الثابتة | 45 |
| المدخلات واللمس المتعدد | 9 |
| دورة المباراة والوقت | 12 |
| التحكيم والتسلل والانضباط | 13 |
| الأداء والتحسين | 1 |
| سلامة الفيزياء والقيم | 14 |

*التصنيفات آلية ومتداخلة دلاليًا؛ عدد العناوين المطابقة للمجالات ليس تقسيمًا حصريًا، وقد يحمل العنوان أكثر من سمة.

## عناوين متقاربة تستدعي مراجعة diff قبل التطوير

- 11 ↔ 15: معايرة حدث ملامسة القدم — مسارات قريبة؛ راجع اختلاف نطاق المعايرة قبل أي تعديل.
- 33 ↔ 35: استقبال أرضي/تهدئة التوقف — نفس منظومة السيطرة لكن نقطة السلوك مختلفة.
- 45 ↔ 88 ↔ 111: ثبات اللمسة بعد تغيير الاتجاه — راجع فروق الجري العادي/السرعة العالية/الاستعادة.
- 52 ↔ 54: تبديل القدم أثناء المراوغة — نفس الميزة لكن الأولى اختيار القدم والثانية استقرار التبديل.
- 58 ↔ 83: ثبات اللمسة مع تغيير الاتجاه — راجع سياق السرعة ونوع الحركة.
- 69 ↔ 90 ↔ 134: انتقال الاستلام إلى المراوغة/الجري — سياقات انتقال متقاربة.
- 73 ↔ 103: استعادة التحكم بعد ترك العصا/استئناف الحركة — لا تكرر reset عام للمدخلات دون حالة جديدة.
- 88 ↔ 111: توجيه اللمسة بعد تغيير الاتجاه — تشابه موضوعي عالٍ.
- 104 ↔ 105: انتقال الجري الأمامي إلى الجانبي والعودة — مرحلتان متكاملتان.
- 109 ↔ 114: تقليل ابتعاد الكرة خلال المشي/الجري — سياقان متقابلان.
- 113 ↔ 132: أول لمسة بعد استئناف الحركة — 113 يخفف سرعة اللمسة الأولى، و132 ينعّم منحنى زمن الاستئناف؛ ليسا تعديلًا واحدًا.
- 127 ↔ 141: الخروج من الانعطاف — 127 يستقرر اتجاه مسار اللمسة، و141 ينعّم استعادة سرعة/حمل الكرة.
- 153 ↔ 155: تهدئة الكرة عند السرعات المنخفضة — يلزم مراجعة فروق التوقيت وترتيب تطبيق التهدئة.
- 271 ↔ 355: ملكية منفذ الكرة الثابتة — diffs التي تمت مراجعتها تخص فحوصًا مختلفة (الفريق مقابل مرجع المباراة)، فلا تُكرر دون حالة جديدة.
- 417 ↔ 494: أحداث الأنيميشن وملكية المنفذ — 417 يراجع فريق منفذ رمية التماس، و494 عضوية مصدر حدث ملامسة الكرة.
- 478 ↔ 479: لقطة التسلل — استبعاد مدافع مقابل استبعاد مهاجم؛ إصلاحان متكاملان.
- 491 ↔ 496 ↔ 506: عضوية اللاعب في قائمة المباراة — فحوص مختلفة (الأساس، لقطة التسلل، أهلية المرشح) لكنها نفس فئة الحماية.
- 499 ↔ 509 ↔ 510: سلامة حالة الكرة في مسارات الحارس — بدء الإمساك، حجز الحركة، ثم حدث التصدي المؤجل؛ لا تضف فحصًا عامًا مكررًا.

## القائمة الكاملة

| الدفعة | عنوان الإصلاح أو Commit المستعاد | المجال التقريبي | مصدر العنوان | عدد الرسائل المرقمة في سجل Git |
|---:|---|---|---|---:|
| 1 | الملعب والاستاد | الواجهة والعرض والكاميرا | MIGRATION_PLAN_AR | 0 |
| 2 | أساس اللاعب والكرة | القوائم والتبديلات والأهلية | MIGRATION_PLAN_AR | 0 |
| 3 | تنظيم الذكاء الاصطناعي | الذكاء الاصطناعي والتمركز | MIGRATION_PLAN_AR | 0 |
| 4 | التحكيم ومرحلة اللعب | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 0 |
| 5 | واجهة بداية المباراة والإيقاف | الواجهة والعرض والكاميرا | MIGRATION_PLAN_AR | 0 |
| 6 | إعدادات المباراة والكاميرا | الواجهة والعرض والكاميرا | MIGRATION_PLAN_AR | 0 |
| 7 | اختيار الفريق قبل المباراة | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 0 |
| 8 | تشكيلات الفريقين | القوائم والتبديلات والأهلية | MIGRATION_PLAN_AR | 0 |
| 9 | إدارة هوية التشكيلة والقائد | القوائم والتبديلات والأهلية | MIGRATION_PLAN_AR | 0 |
| 10 | البدلاء والتبديل أثناء المباراة | القوائم والتبديلات والأهلية | MIGRATION_PLAN_AR | 0 |
| 11 | معايرة حدث ملامسة القدم | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 0 |
| 12 | منع اللمس والتمرير من مسافة بعيدة | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 0 |
| 13 | ضبط نطاق مطاردة الذكاء الاصطناعي | الذكاء الاصطناعي والتمركز | MIGRATION_PLAN_AR | 0 |
| 14 | إصلاح أدوار دعم الكرة والتغطية | الذكاء الاصطناعي والتمركز | MIGRATION_PLAN_AR | 0 |
| 15 | معايرة ملامسة القدم والمراوغة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 0 |
| 16 | تحسين قابلية الوصول للكرات الهوائية | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 0 |
| 17 | توجيه التمرير اليدوي | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 0 |
| 18 | التمريرات البينية والعرضيات | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 0 |
| 19 | تدقيق الالتحامات والانزلاق | الالتحام والافتكاك والتصادم | MIGRATION_PLAN_AR | 0 |
| 20 | توزيع حارس المرمى بعد الإمساك | حارس المرمى | MIGRATION_PLAN_AR | 0 |
| 21 | تمركز الحارس وتغطية زاوية التسديد | حارس المرمى | MIGRATION_PLAN_AR | 0 |
| 22 | واقعية مدى رد فعل الحارس والتصدي | حارس المرمى | MIGRATION_PLAN_AR | 0 |
| 23 | الالتحامات وحماية الكرة | الالتحام والافتكاك والتصادم | MIGRATION_PLAN_AR | 0 |
| 24 | تنظيم الضغط والتغطية الدفاعية | الذكاء الاصطناعي والتمركز | MIGRATION_PLAN_AR | 0 |
| 25 | توقيت الانطلاقات الهجومية | الذكاء الاصطناعي والتمركز | MIGRATION_PLAN_AR | 0 |
| 26 | دعم الوسط وبناء الهجمة | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 0 |
| 27 | تنويع التحركات داخل منطقة الجزاء | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 0 |
| 28 | اختيار مستقبل الكرات الهوائية تحت الضغط | الذكاء الاصطناعي والتمركز | MIGRATION_PLAN_AR | 0 |
| 29 | تحسين اللمسة الأولى والتحكم الاتجاهي بالكرة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 0 |
| 30 | تثبيت اللمسة أثناء المراوغة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 0 |
| 31 | التحقق من ملامسة القدم أثناء المراوغة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 0 |
| 32 | ثبات حمل الكرة عند تغيير اتجاه الجري | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 0 |
| 33 | تهدئة استقبال التمريرة الأرضية | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 1 |
| 34 | مقاومة انزلاق الكرة عند تغيير الاتجاه | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 1 |
| 35 | تهدئة الكرة عند توقف اللاعب | القوائم والتبديلات والأهلية | MIGRATION_PLAN_AR | 1 |
| 36 | توجيه اللمسة الأولى أثناء الاستلام | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 37 | تقديم الكرة حسب سرعة الجري | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 38 | تثبيت الكرة عند التوقف والانعطاف الحاد | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 39 | مزامنة اللمسة مع أول خطوات الجري | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 40 | انتقال تدريجي إلى حمل الكرة أثناء الركض السريع | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 41 | ربط لمسة الكرة بزخم اللاعب أثناء تغيير الاتجاه | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 42 | استلام التمريرة أثناء تغيير الاتجاه | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 43 | الحفاظ على سرعة التمريرات القوية عند الاستلام | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 44 | استقبال الكرة أثناء الجري السريع | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 45 | تثبيت اللمسة عند تغيير الاتجاه بعد الجري | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 46 | انتقال سلس من الاستلام إلى أول لمسة مراوغة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 47 | ثبات اللمسات المتتابعة أثناء المراوغة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 48 | استجابة المراوغة لتغيير الاتجاه | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 49 | قرب الكرة أثناء المشي والجري البطيء | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 50 | استئناف الحركة بعد التوقف | الاستئنافات والكرات الثابتة | MIGRATION_PLAN_AR | 1 |
| 51 | التحكم في المساحات الضيقة | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 1 |
| 52 | التبديل بين القدمين في لمسة المراوغة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 53 | دقة توقيت لمسة المراوغة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 54 | ثبات التبديل بين القدمين أثناء المراوغة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 55 | مزامنة اللمسات المتتابعة مع زخم الكرة | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 1 |
| 56 | الانتقال من الجري إلى المشي مع الاحتفاظ بالكرة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 57 | استعادة اللمسة القريبة للكرة البطيئة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 58 | ثبات اللمسة عند تغيير الاتجاه بسرعة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 59 | حماية الكرة من الانحراف الجانبي في المساحات الضيقة | الالتحام والافتكاك والتصادم | MIGRATION_PLAN_AR | 1 |
| 60 | تهدئة اللمسة الأولى أثناء الحركة العرضية | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 61 | اللمسة الأولى للاعب المتوقف أو في أول خطوة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 62 | استلام التمريرة مع زخم معاكس | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 63 | استباق تغيير اتجاه المستلم في اللمسة الأولى | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 64 | استلام التمريرات القوية أثناء منتصف تغيير الاتجاه | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 65 | استقبال الكرة بجانب القدم أو خلفها | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 1 |
| 66 | استقبال التمريرات الأرضية الحادة من الجانب | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 1 |
| 67 | تهدئة الارتداد المنخفض عند الاستلام | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 68 | استلام الكرة الأرضية البطيئة بالقرب من القدم | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 69 | انتقال سلس من الاستلام إلى المراوغة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 70 | توجيه أول لمسة عند تغيير الاتجاه بعد الاستلام | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 71 | احتفاظ أفضل بالكرة أثناء الجري السريع والانعطاف | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 72 | التحكم بالكرة عند تخفيف السرعة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 73 | استعادة التحكم بعد ترك عصا الحركة | المدخلات واللمس المتعدد | MIGRATION_PLAN_AR | 1 |
| 74 | اللمسة الأولى عند عكس اتجاه الحركة بعد الاستلام | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 75 | الاحتفاظ بالكرة أثناء تغيير الاتجاه مرتين بسرعة | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 2 |
| 76 | تحسين اللمسة تحت الضغط الدفاعي القريب | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 77 | حماية لمسة الكرة من الضغط الجانبي | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 78 | استعادة الكرة بعد اللمسة الدفاعية غير الحاسمة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 3 |
| 79 | انتقال أسرع من استعادة الكرة إلى أول لمسة مراوغة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 80 | ثبات الاحتفاظ بالكرة أثناء المراوغة المتعرجة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 81 | انتقال أكثر ثباتًا من الجري السريع إلى المراوغة القصيرة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 82 | انتقال سلس من المراوغة القصيرة إلى الجري العادي | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 83 | ثبات اللمسة عند تغيير الاتجاه أثناء الجري العادي | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 84 | استعادة اللمسة الأمامية بعد الخروج من الانعطاف | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 85 | انتقال أكثر ثباتًا من الجري إلى المراوغة عند تغيير الاتجاه | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 86 | استعادة اللمسة الطبيعية بعد التباطؤ والخروج من المراوغة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 87 | توجيه اللمسة مع الانعطاف الخفيف أثناء الجري | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 88 | تثبيت اللمسة بعد تغيير الاتجاه السريع | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 89 | فصل التحكم بالمراوغة عن التمرير والتسديد | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 3 |
| 90 | انتقال سلس من الاستلام إلى الجري | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 91 | دعم التسارع بعد استلام تمريرة بطيئة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 92 | تثبيت الكرة أثناء تخفيف السرعة | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 2 |
| 93 | تهدئة الكرة عند الوصول إلى الوقوف | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 2 |
| 94 | منع التحكم المستمر بالكرة دون إدخال المستخدم | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 2 |
| 95 | حراسة ملكية قرار التمرير والتسديد | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 2 |
| 96 | الحفاظ على اختيار اللاعب اليدوي | القوائم والتبديلات والأهلية | MIGRATION_PLAN_AR | 2 |
| 97 | فصل سجل إدخال الحركة عند تبديل اللاعب | القوائم والتبديلات والأهلية | MIGRATION_PLAN_AR | 3 |
| 98 | استجابة الوقوف بعد ترك عصا الحركة | المدخلات واللمس المتعدد | MIGRATION_PLAN_AR | 2 |
| 99 | تدرّج الاستجابة عند بدء تحريك العصا | المدخلات واللمس المتعدد | MIGRATION_PLAN_AR | 2 |
| 100 | تهدئة لمسة الكرة في أول خطوات الجري | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 101 | احتواء تقدم الكرة أثناء الركض المستقيم | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 2 |
| 102 | احتواء الكرة عند تخفيف السرعة بعد الركض السريع | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 2 |
| 103 | استعادة التحكم بعد التوقف الكامل | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 2 |
| 104 | ثبات الكرة عند الانتقال من الجري للأمام إلى الحركة الجانبية | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 105 | استعادة حمل الكرة عند العودة من الحركة الجانبية إلى الجري للأمام | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 106 | تقليل الانحراف الجانبي أثناء الجري المستقيم | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 107 | استعادة مسافة اللمسة الأمامية أثناء الجري المستقيم | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 108 | تنعيم انتقال السرعة بين لمسات الجري المتتالية | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 109 | تقليل ابتعاد الكرة عند الانتقال من الجري إلى المشي | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 110 | تثبيت مسار اللمسة عند تغيّر سرعة الحركة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 111 | استعادة توجيه اللمسة بعد تغيير الاتجاه السريع | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 112 | تهدئة الانحراف الجانبي بعد إفلات العصا | المدخلات واللمس المتعدد | MIGRATION_PLAN_AR | 2 |
| 113 | تنعيم أول لمسة بعد استئناف الحركة | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 114 | احتواء مسافة الكرة عند الانتقال من المشي إلى الجري | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 115 | تنعيم تدرج اللمسة مع زيادة سرعة الجري | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 1 |
| 116 | تثبيت اتجاه اللمسة أثناء تسارع الجري | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 117 | تنعيم اللمسات عند الانتقال من الجري إلى التباطؤ | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 118 | استعادة استجابة اللمسة مع زيادة السرعة بعد التباطؤ | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 119 | منع تراكم تصحيحات اللمسة أثناء التباطؤ | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 120 | تثبيت مسافة الكرة عند تتابع اللمسات | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 2 |
| 121 | تحسين انتقال اللمسة عند تغيير الاتجاه | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 122 | تثبيت انتقال الكرة من الانعطاف إلى الجري المستقيم | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 123 | تهدئة التصحيحات الجانبية الصغيرة أثناء الجري المستقيم | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 124 | تحرير التصحيح الجانبي عند بداية تغيير الاتجاه | متنوع/مراجعة مصدر | MIGRATION_PLAN_AR | 2 |
| 125 | تنعيم عودة مسار اللمسة بعد الانعطاف | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 126 | منع رجوع مسار الكرة القديم أثناء الانعطاف المتكرر | التحكم بالكرة واللمسة | MIGRATION_PLAN_AR | 2 |
| 127 | Stabilize touch lane after repeated turns in Be A Legend batch 127 | التحكم بالكرة واللمسة | code commit | 2 |
| 128 | Smooth normal-run turn touch handoff in Be A Legend batch 128 | التحكم بالكرة واللمسة | code commit | 2 |
| 129 | Stabilize sprint re-entry after turns in Be A Legend batch 129 | التحكم بالكرة واللمسة | code commit | 2 |
| 130 | Restore close control after sprint exit in Be A Legend batch 130 | التحكم بالكرة واللمسة | code commit | 2 |
| 131 | Batch 131: sprint-to-stop ball settling | التحكم بالكرة واللمسة | commit documentation | 2 |
| 132 | Batch 132: smooth movement-resume first touch | التحكم بالكرة واللمسة | commit documentation | 2 |
| 133 | Batch 133: reception carry handoff smoothing | التحكم بالكرة واللمسة | commit documentation | 2 |
| 134 | batch 134: smooth reception run handoff | التحكم بالكرة واللمسة | commit documentation | 2 |
| 135 | batch 135: reception near-lane correction settle | التحكم بالكرة واللمسة | commit documentation | 2 |
| 136 | batch 136: smooth lateral lane recovery | متنوع/مراجعة مصدر | commit documentation | 2 |
| 137 | batch 137: smooth outer touch-radius recovery | التحكم بالكرة واللمسة | commit documentation | 2 |
| 138 | batch 138 ball-touch recovery overlap | التحكم بالكرة واللمسة | commit documentation | 2 |
| 139 | batch 139 near-lane touch settling | التحكم بالكرة واللمسة | commit documentation | 2 |
| 140 | smooth turn-exit carry handoff | التحكم بالكرة واللمسة | code commit | 2 |
| 141 | smooth post-turn pace recovery | التحكم بالكرة واللمسة | code commit | 2 |
| 142 | Smooth gradual run-to-turn dribble handoff | التحكم بالكرة واللمسة | code commit | 2 |
| 143 | Limit overlapping turn-exit recovery assists | التحكم بالكرة واللمسة | code commit | 2 |
| 144 | reduce overlapping post-turn touch lane carry | التحكم بالكرة واللمسة | code commit | 2 |
| 145 | smooth post-turn straight-run lane settling | التحكم بالكرة واللمسة | code commit | 2 |
| 146 | smooth post-turn lane settle into sprint | التحكم بالكرة واللمسة | code commit | 2 |
| 147 | fade old ball lane during sprint handoff | التحكم بالكرة واللمسة | code commit | 2 |
| 148 | balance turn recovery with near-lane correction | التحكم بالكرة واللمسة | code commit | 2 |
| 149 | limit overlap of lateral and directional touch recovery | التحكم بالكرة واللمسة | code commit | 2 |
| 150 | bound accumulated ball touch correction | التحكم بالكرة واللمسة | code commit | 2 |
| 151 | smooth accumulated touch correction cap | التحكم بالكرة واللمسة | code commit | 2 |
| 152 | preserve ball speed ceiling after touch handoffs | التحكم بالكرة واللمسة | code commit | 2 |
| 153 | smooth low-speed ball stop settling | متنوع/مراجعة مصدر | code commit | 2 |
| 154 | Smooth idle ball lane settling fade | التحكم بالكرة واللمسة | code commit | 2 |
| 155 | Smooth low-speed stop settling blend | متنوع/مراجعة مصدر | code commit | 2 |
| 156 | Order low-speed settling after reception handoff | التحكم بالكرة واللمسة | code commit | 2 |
| 157 | Remove redundant second easing from stop settle blend | متنوع/مراجعة مصدر | code commit | 2 |
| 158 | Reset held mobile controls when touch HUD disables | التحكم بالكرة واللمسة | code commit | 2 |
| 159 | Release mobile controls on app focus loss and pause | دورة المباراة والوقت | code commit | 2 |
| 160 | Recover joystick after interrupted touch tracking | التحكم بالكرة واللمسة | code commit | 2 |
| 161 | Make joystick multi-touch handoff order-independent | التحكم بالكرة واللمسة | code commit | 2 |
| 162 | Allow waiting touch to take over joystick after release | التحكم بالكرة واللمسة | code commit | 2 |
| 163 | Batch 163 mobile control shutdown cleanup | متنوع/مراجعة مصدر | commit documentation | 2 |
| 164 | Batch 164 shield and sprint input priority | التحكم بالكرة واللمسة | commit documentation | 2 |
| 165 | multi-touch joystick ownership fix (Batch 165) | التحكم بالكرة واللمسة | commit documentation | 2 |
| 166 | independent Android multi-touch action controls (Batch 166) | التحكم بالكرة واللمسة | commit documentation | 2 |
| 167 | same-button multi-touch debounce (Batch 167) | التحكم بالكرة واللمسة | commit documentation | 2 |
| 168 | app focus and pause input suspension (Batch 168) | دورة المباراة والوقت | commit documentation | 2 |
| 169 | once-per-frame joystick input update (Batch 169) | المدخلات واللمس المتعدد | commit documentation | 2 |
| 170 | independent joystick and action input paths (Batch 170) | المدخلات واللمس المتعدد | commit documentation | 2 |
| 171 | stale match input cleanup (Batch 171) | متنوع/مراجعة مصدر | commit documentation | 2 |
| 172 | match initialization input reset (Batch 172) | دورة المباراة والوقت | commit documentation | 2 |
| 173 | lock movement controls during restarts | الاستئنافات والكرات الثابتة | code commit | 2 |
| 174 | reset virtual movement after restart contact | الاستئنافات والكرات الثابتة | code commit | 2 |
| 175 | validate manual player control continuity | الواجهة والعرض والكاميرا | code commit | 2 |
| 176 | select only active eligible replacement players | القوائم والتبديلات والأهلية | code commit | 2 |
| 177 | reset substitute control-session movement history | القوائم والتبديلات والأهلية | code commit | 2 |
| 178 | clear held movement at match phase resets | دورة المباراة والوقت | code commit | 2 |
| 179 | reset dribble turn history on stick release | التحكم بالكرة واللمسة | code commit | 2 |
| 180 | clear prior side dribble history on opponent touch + reset former side close-control session | التحكم بالكرة واللمسة | code commit | 3 |
| 181 | clear stale reception blend after opponent touch | التحكم بالكرة واللمسة | code commit | 2 |
| 182 | prevent overlapping ball recovery assists | متنوع/مراجعة مصدر | code commit | 2 |
| 183 | Refine first dribble turn after loose-ball recovery | التحكم بالكرة واللمسة | adjacent code commit | 1 |
| 184 | Refine player braking after recovering possession | متنوع/مراجعة مصدر | adjacent code commit | 1 |
| 185 | Apply clean momentum handoff to switched player | متنوع/مراجعة مصدر | adjacent code commit | 1 |
| 186 | Clear stale locomotion pose on manual switch | متنوع/مراجعة مصدر | adjacent code commit | 1 |
| 187 | Reset control session on automatic player reassignment | متنوع/مراجعة مصدر | adjacent code commit | 1 |
| 188 | Clear outgoing player control history during substitution | القوائم والتبديلات والأهلية | adjacent code commit | 1 |
| 189 | Reset returning substitute transient gameplay state | التحكم بالكرة واللمسة | adjacent code commit | 1 |
| 190 | Remove substituted player from offside snapshot | القوائم والتبديلات والأهلية | adjacent code commit | 1 |
| 191 | Validate manual control handoff after substitution | القوائم والتبديلات والأهلية | adjacent code commit | 1 |
| 192 | Cancel pending keeper contact immediately on disable | حارس المرمى | adjacent code commit | 1 |
| 193 | Restore held ball physics when keeper leaves play | حارس المرمى | adjacent code commit | 1 |
| 194 | Normalize goalkeeper ball hold release state | حارس المرمى | adjacent code commit | 1 |
| 195 | Clear previous goalkeeper hold before match reinitialization | حارس المرمى | adjacent code commit | 1 |
| 196 | Clear pending ball and tackle contacts before match reuse | الالتحام والافتكاك والتصادم | adjacent code commit | 1 |
| 197 | Reset referee and restart state when initializing a new match | الاستئنافات والكرات الثابتة | adjacent code commit | 1 |
| 198 | Reset all roster players during match initialization | القوائم والتبديلات والأهلية | adjacent code commit | 1 |
| 199 | Capture player spawn formation before first match reset | دورة المباراة والوقت | adjacent code commit | 1 |
| 200 | Keep active and substitute rosters mutually exclusive | القوائم والتبديلات والأهلية | adjacent code commit | 1 |
| 201 | Validate unique shirt numbers during substitutions | القوائم والتبديلات والأهلية | adjacent code commit | 1 |
| 202 | Remove dismissed players from offside snapshots | القوائم والتبديلات والأهلية | adjacent code commit | 1 |
| 203 | Fix Be A Legend red-card reset defaults for inactive players | التحكيم والتسلل والانضباط | adjacent code commit | 1 |
| 204 | Clear stale animation actions when a new match starts | دورة المباراة والوقت | adjacent code commit | 1 |
| 205 | reset substitute animation after activation + clear substitute transient movement and animation state | القوائم والتبديلات والأهلية | code commit | 3 |
| 206 | clear player transient state on disable | متنوع/مراجعة مصدر | code commit | 2 |
| 207 | clear stale offside candidate on substitution | القوائم والتبديلات والأهلية | code commit | 2 |
| 208 | batch 208: dismissed player control reset | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 209 | batch 209: ignore dismissed player animation events | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 210 | batch 210: guard animation relay before contact processing | متنوع/مراجعة مصدر | commit documentation | 1 |
| 211 | batch 211: validate dribble relay before foot caching | التحكم بالكرة واللمسة | commit documentation | 1 |
| 212 | batch 212: ignore inactive players in body contacts | الالتحام والافتكاك والتصادم | commit documentation | 1 |
| 213 | batch 213: reject slide tackles against inactive players | الالتحام والافتكاك والتصادم | commit documentation | 1 |
| 214 | batch 214: validate delayed ball contacts | متنوع/مراجعة مصدر | commit documentation | 1 |
| 215 | batch 215: guard delayed dribble and throw-in contacts | التحكم بالكرة واللمسة | commit documentation | 1 |
| 216 | batch 216: guard delayed goalkeeper contacts | حارس المرمى | commit documentation | 1 |
| 217 | batch 217 goalkeeper hold lifecycle | حارس المرمى | commit documentation | 2 |
| 218 | batch 218 goalkeeper distribution eligibility | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 219 | batch 219 goalkeeper rebound threat scan | حارس المرمى | commit documentation | 2 |
| 220 | batch 220 restart eligibility guards | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 221 | batch 221 set-piece taker and wall guards | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 222 | batch 222 offside participant eligibility | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 223 | batch 223 ball touch eligibility | التحكم بالكرة واللمسة | commit documentation | 2 |
| 224 | batch 224 advantage eligibility | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 225 | batch 225 DOGSO eligibility | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 226 | batch 226 active-player touch recovery | التحكم بالكرة واللمسة | commit documentation | 2 |
| 227 | batch 227 stale foul callback guards | التحكيم والتسلل والانضباط | commit documentation | 2 |
| 228 | batch 228 eligible controlled-player actions | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 229 | batch 229 active defender shot pressure | الذكاء الاصطناعي والتمركز | commit documentation | 1 |
| 230 | batch 230 ball action owner validation | متنوع/مراجعة مصدر | commit documentation | 1 |
| 231 | batch 231 dribble actor eligibility guards | التحكم بالكرة واللمسة | commit documentation | 2 |
| 232 | batch 232 header actor eligibility guard | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 233 | batch 233 goalkeeper eligibility guard | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 234 | batch 234 goalkeeper hold cancellation fix | حارس المرمى | commit documentation | 1 |
| 235 | batch 235 goalkeeper pose guard | حارس المرمى | commit documentation | 1 |
| 236 | batch 236 goalkeeper state query guards | حارس المرمى | commit documentation | 1 |
| 237 | batch 237 stale goalkeeper contact cleanup | حارس المرمى | commit documentation | 1 |
| 238 | batch 238 stale slide tackle cleanup | الالتحام والافتكاك والتصادم | commit documentation | 1 |
| 239 | batch 239 slide tackle queue validation | الالتحام والافتكاك والتصادم | commit documentation | 1 |
| 240 | batch 240 regular ball contact lock cleanup | متنوع/مراجعة مصدر | commit documentation | 1 |
| 241 | batch 241 throw-in cancellation physics recovery | الاستئنافات والكرات الثابتة | commit documentation | 1 |
| 242 | batch 242 pending ball contact eligibility | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 243 | batch 243 ball contact queue preparation ordering | متنوع/مراجعة مصدر | commit documentation | 2 |
| 244 | batch 244 full-time pending contact cleanup | دورة المباراة والوقت | commit documentation | 2 |
| 245 | batch 245 full-time restart cleanup | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 246 | batch 246 full-time transient state cleanup | دورة المباراة والوقت | commit documentation | 2 |
| 247 | batch 247 full-time timer and referee cleanup | التحكيم والتسلل والانضباط | commit documentation | 2 |
| 248 | batch 248 goalkeeper pending contact cleanup | حارس المرمى | commit documentation | 2 |
| 249 | batch 249 synchronous slide tackle cleanup | الالتحام والافتكاك والتصادم | commit documentation | 3 |
| 250 | batch 250 full-time player movement reset | دورة المباراة والوقت | commit documentation | 3 |
| 251 | batch 251 stop player simulation after full time | دورة المباراة والوقت | commit documentation | 3 |
| 252 | batch 252 freeze late collision resolution after full time | الالتحام والافتكاك والتصادم | commit documentation | 2 |
| 253 | batch 253 full-time ball physics freeze | دورة المباراة والوقت | commit documentation | 1 |
| 254 | batch 254 reset kickoff ball position on initialization | الاستئنافات والكرات الثابتة | commit documentation | 1 |
| 255 | batch 255 camera target rebinding | الواجهة والعرض والكاميرا | commit documentation | 1 |
| 256 | batch 256 whole-ball goal validation | متنوع/مراجعة مصدر | commit documentation | 1 |
| 257 | batch 257 reverse goal crossing guard | متنوع/مراجعة مصدر | commit documentation | 1 |
| 258 | batch 258 goal contact cancellation | متنوع/مراجعة مصدر | commit documentation | 1 |
| 259 | batch 259 goal ball freeze | متنوع/مراجعة مصدر | commit documentation | 1 |
| 260 | batch 260 kickoff receiver validation | الاستئنافات والكرات الثابتة | commit documentation | 1 |
| 261 | batch 261 kickoff formation eligibility | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 262 | batch 262 player separation eligibility | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 263 | batch 263 eligible goal celebrations | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 264 | batch 264 pause match clock after goals | دورة المباراة والوقت | commit documentation | 2 |
| 265 | batch 265 active kickoff formation reset | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 266 | batch 266 home-team control selection validation | متنوع/مراجعة مصدر | commit documentation | 2 |
| 267 | batch 267 manual player switching ownership guard | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 268 | batch 268 nearest teammate eligibility checks | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 269 | batch 269 team membership validation for nearest player | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 270 | batch 270 advantage proximity fix | التحكيم والتسلل والانضباط | commit documentation | 2 |
| 271 | batch 271 set-piece team ownership validation | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 272 | batch 272 set-piece taker team filtering | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 273 | batch 273 free-kick wall team validation | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 274 | batch 274 free-kick wall duplicate prevention | الاستئنافات والكرات الثابتة | commit documentation | 1 |
| 275 | batch 275 free-kick wall touchline spacing | التحكم بالكرة واللمسة | commit documentation | 1 |
| 276 | batch 276 ground-distance wall selection | متنوع/مراجعة مصدر | commit documentation | 1 |
| 277 | batch 277 ground-plane restart taker selection | الاستئنافات والكرات الثابتة | commit documentation | 1 |
| 278 | batch 278 kickoff receiver ground distance | الاستئنافات والكرات الثابتة | commit documentation | 1 |
| 279 | batch 279 kickoff player grounding | الاستئنافات والكرات الثابتة | commit documentation | 1 |
| 280 | batch 280 kickoff team ownership validation | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 281 | batch 281 kickoff formation ownership checks | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 282 | batch 282 kickoff participant ownership validation | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 283 | batch 283 ground-plane controlled player selection | متنوع/مراجعة مصدر | commit documentation | 1 |
| 284 | batch 284 substitute eligibility validation | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 285 | batch 285 outgoing player substitution guard | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 286 | batch 286 substitute re-entry eligibility fix | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 287 | batch 287 unique substitute number selection | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 288 | batch 288 previous roster detachment | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 289 | batch 289 final whistle substitution guard | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 290 | batch 290 post-match input guard | متنوع/مراجعة مصدر | commit documentation | 1 |
| 291 | batch 291 post-match gameplay action guards | متنوع/مراجعة مصدر | commit documentation | 1 |
| 292 | batch 292 active opponent tackle targeting | الالتحام والافتكاك والتصادم | commit documentation | 1 |
| 293 | batch 293 deferred tackle target validation | الالتحام والافتكاك والتصادم | commit documentation | 1 |
| 294 | batch 294 AI screening eligibility | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 295 | batch 295 interception eligibility | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 296 | batch 296 defensive opponent eligibility | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 297 | batch 297 spatial AI distance validation | متنوع/مراجعة مصدر | commit documentation | 2 |
| 298 | batch 298 attacking support eligibility fix | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 299 | batch 299 attacking lane eligibility fix | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 300 | batch 300 manual control recovery | متنوع/مراجعة مصدر | commit documentation | 2 |
| 301 | batch 301 ball control pressure eligibility | التحكم بالكرة واللمسة | commit documentation | 2 |
| 302 | batch 302 input deadzone fix | متنوع/مراجعة مصدر | commit documentation | 1 |
| 303 | batch 303 dribble input edge fix | التحكم بالكرة واللمسة | commit documentation | 1 |
| 304 | batch 304 sprint stamina deadzone fix | التحكم بالكرة واللمسة | commit documentation | 1 |
| 305 | batch 305 recovery stamina gate | متنوع/مراجعة مصدر | commit documentation | 1 |
| 306 | batch 306 sprint stoppage gating | التحكم بالكرة واللمسة | commit documentation | 1 |
| 307 | batch 307 kickoff contact guards | الاستئنافات والكرات الثابتة | commit documentation | 1 |
| 308 | batch 308 kick action guards | متنوع/مراجعة مصدر | commit documentation | 1 |
| 309 | batch 309 tackle stoppage guards | الالتحام والافتكاك والتصادم | commit documentation | 3 |
| 310 | batch 310 restart eligibility recovery guard | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 311 | batch 311 set-piece taker recovery | الاستئنافات والكرات الثابتة | commit documentation | 1 |
| 312 | batch 312 kickoff taker recovery | الاستئنافات والكرات الثابتة | commit documentation | 1 |
| 313 | batch 313 kickoff recovery placement safeguard | الاستئنافات والكرات الثابتة | commit documentation | 1 |
| 314 | batch 314 recovery input tracking | متنوع/مراجعة مصدر | commit documentation | 1 |
| 315 | batch 315 centralized input sampling | متنوع/مراجعة مصدر | commit documentation | 1 |
| 316 | batch 316 dribble input reset | التحكم بالكرة واللمسة | commit documentation | 1 |
| 317 | batch 317 unified movement input snapshot | متنوع/مراجعة مصدر | commit documentation | 1 |
| 318 | batch 318 ball control compile fix | التحكم بالكرة واللمسة | commit documentation | 1 |
| 319 | batch 319: clear cached stick sample on handoff | الأداء والتحسين | commit documentation | 1 |
| 320 | batch 320: align movement input deadzones | متنوع/مراجعة مصدر | commit documentation | 1 |
| 321 | batch 321: include exact mobile input threshold boundary | المدخلات واللمس المتعدد | commit documentation | 1 |
| 322 | batch 322: enforce ball action ownership and recovery eligibility | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 323 | batch 323: revalidate delayed ball contacts | متنوع/مراجعة مصدر | commit documentation | 1 |
| 324 | batch 324: stale ball-contact lock release | متنوع/مراجعة مصدر | commit documentation | 2 |
| 325 | batch 325: stale pending contact owner cleanup | متنوع/مراجعة مصدر | commit documentation | 2 |
| 326 | batch 326 throw-in cancellation fix | الاستئنافات والكرات الثابتة | commit documentation | 1 |
| 327 | batch 327 goalkeeper eligibility guards | القوائم والتبديلات والأهلية | commit documentation | 1 |
| 328 | batch 328: AI action eligibility guards | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 329 | batch 329: manual selection eligibility | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 330 | batch 330: safe manual player switching | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 331 | batch 331: exclude recovering players from manual control | متنوع/مراجعة مصدر | commit documentation | 2 |
| 332 | batch 332: clear stale controls when roster unavailable | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 333 | batch 333: validate control ownership for ball actions | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 334 | batch 334: prevent sprint and shield carryover | التحكم بالكرة واللمسة | commit documentation | 2 |
| 335 | batch 335: reset action buttons on automatic player recovery | متنوع/مراجعة مصدر | commit documentation | 2 |
| 336 | batch 336: recover control with missing ball or roster | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 337 | batch 337: reject invalid match initialization safely | سلامة الفيزياء والقيم | commit documentation | 2 |
| 338 | batch 338: retire player actions on missing ball | متنوع/مراجعة مصدر | commit documentation | 2 |
| 339 | batch 339: cleanup detached player state | متنوع/مراجعة مصدر | commit documentation | 2 |
| 340 | batch 340: reset player control history at formation | متنوع/مراجعة مصدر | commit documentation | 2 |
| 341 | batch 341: reset queued action animations at kickoff | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 342 | batch 342: clear triggers on active animator controller | متنوع/مراجعة مصدر | commit documentation | 2 |
| 343 | batch 343: clear mobile controls during stoppages | متنوع/مراجعة مصدر | commit documentation | 2 |
| 344 | batch 344: lock keyboard and mobile movement during stoppages | متنوع/مراجعة مصدر | commit documentation | 2 |
| 345 | batch 345: guard player switching during restart delay | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 346 | batch 346: gate shield state during stoppages | الالتحام والافتكاك والتصادم | commit documentation | 2 |
| 347 | batch 347: guard duel impacts during kickoff | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 348 | batch 348: gate collision touch events during stoppages | التحكم بالكرة واللمسة | commit documentation | 2 |
| 349 | batch 349: cancel keeper dives during kickoff | حارس المرمى | commit documentation | 2 |
| 350 | batch 350: cancel pending ball contacts on set-piece entry | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 351 | batch 351: reject delayed ball contacts during set pieces | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 352 | batch 352: preserve throw-in contacts during set-piece state | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 353 | batch 353: revalidate throw-in taker at animation contact | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 354 | batch 354 throw-in final eligibility guard | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 355 | batch 355 set-piece ownership validation | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 356 | batch 356 throw-in fallback launch guard | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 357 | batch 357 ball-touch ownership guard | التحكم بالكرة واللمسة | commit documentation | 2 |
| 358 | batch 358 offside callback ownership guard | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 359 | batch 359 offside whistle ownership guard | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 360 | batch 360 offside roster ownership checks | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 361 | batch 361 match-scoped possession notifications | متنوع/مراجعة مصدر | commit documentation | 2 |
| 362 | batch 362 ground reception ownership guard | التحكم بالكرة واللمسة | commit documentation | 2 |
| 363 | batch 363 opponent-touch blend ownership check | التحكم بالكرة واللمسة | commit documentation | 2 |
| 364 | batch 364: guard queued dribble and header ownership | التحكم بالكرة واللمسة | commit documentation | 2 |
| 365 | batch 365: slide-tackle match ownership guards | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 366 | batch 366: nearest teammate ownership validation | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 367 | batch 367: current-match opponent validation | متنوع/مراجعة مصدر | commit documentation | 2 |
| 368 | batch 368: validate pass and aerial receivers | متنوع/مراجعة مصدر | commit documentation | 3 |
| 369 | batch 369: validate goalkeeper distribution | حارس المرمى | commit documentation | 2 |
| 370 | batch 370: filter stale AI movement participants | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 371 | batch 371: validate opponent possession detection | متنوع/مراجعة مصدر | commit documentation | 2 |
| 372 | batch 372: validate defensive marking teammate roster | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 373 | batch 373: validate defensive screen assignment | الذكاء الاصطناعي والتمركز | commit documentation | 2 |
| 374 | batch 374 defensive marking distance refinement | الذكاء الاصطناعي والتمركز | commit documentation | 2 |
| 375 | batch 375 pass interception ranking refinement | الذكاء الاصطناعي والتمركز | commit documentation | 2 |
| 376 | batch 376 aerial reception selection optimization | التحكم بالكرة واللمسة | commit documentation | 2 |
| 377 | منع التمرير العشوائي عند غياب الخيار | متنوع/مراجعة مصدر | README_AR | 1 |
| 378 | تقييم مسارات المراوغة بالمدافعين النشطين فقط | التحكم بالكرة واللمسة | README_AR | 1 |
| 379 | اختيار مستقبل التمريرة من زملاء الفريق النشطين | متنوع/مراجعة مصدر | README_AR | 1 |
| 380 | ضبط سرعة لمسة المراوغة حسب مرمى الهجوم | التحكم بالكرة واللمسة | README_AR | 1 |
| 381 | ضبط سرعة تحرك الذكاء الاصطناعي مع الكرات الهوائية | الذكاء الاصطناعي والتمركز | README_AR | 2 |
| 382 | منع لاعبي مباراة أخرى من تشويه تمركز الدعم | القوائم والتبديلات والأهلية | README_AR | 2 |
| 383 | جعل اختيار مستقبِل الكرات الهوائية واقعيًا حسب القدرة على الوصول | متنوع/مراجعة مصدر | README_AR | 1 |
| 384 | تصحيح تقدير تسارع مستقبل الكرة الهوائية | متنوع/مراجعة مصدر | README_AR | 1 |
| 385 | توحيد فحص ضغط المهاجمين عند التقاط الحارس للكرة | حارس المرمى | README_AR | 1 |
| 386 | ضبط خط التسلل في انطلاقات المهاجمين | التحكيم والتسلل والانضباط | README_AR | 1 |
| 387 | توحيد تقييم المساحة في مسارات انطلاق المهاجمين | متنوع/مراجعة مصدر | README_AR | 1 |
| 388 | مطابقة تقدير اعتراض التمريرة لسرعة تحرك الذكاء الاصطناعي | الذكاء الاصطناعي والتمركز | README_AR | 1 |
| 389 | احتساب زخم اللاعب وتسارعه عند اختيار معترض التمريرة | القوائم والتبديلات والأهلية | README_AR | 1 |
| 390 | منع مطاردة نقاط اعتراض غير قابلة للوصول | الذكاء الاصطناعي والتمركز | README_AR | 1 |
| 391 | تحسين اعتراض المدافع للمهاجم المتحرك | الذكاء الاصطناعي والتمركز | README_AR | 1 |
| 392 | إصلاح فحص نطاق اعتراض التمريرات | الذكاء الاصطناعي والتمركز | README_AR | 1 |
| 393 | منع تصحيحات تصادم اللاعبين القادمين من مباراة أخرى | القوائم والتبديلات والأهلية | README_AR | 1 |
| 394 | الحد من اهتزاز اللاعبين وسط الزحام | القوائم والتبديلات والأهلية | README_AR | 1 |
| 395 | منع تخصيص مصفوفات تصادم جديدة كل إطار | الالتحام والافتكاك والتصادم | README_AR | 1 |
| 396 | تخزين مراجع اللاعبين لتقليل فحوص المكونات المتكررة | القوائم والتبديلات والأهلية | README_AR | 1 |
| 397 | تقليل حسابات الجذر التربيعي في تصادمات اللاعبين | القوائم والتبديلات والأهلية | README_AR | 1 |
| 398 | تثبيت التحكم اليدوي أثناء استعادة توازن اللاعب | المدخلات واللمس المتعدد | README_AR | 1 |
| 399 | منع اللاعبين غير المشاركين من التأثير على حماية الكرة | القوائم والتبديلات والأهلية | README_AR | 1 |
| 400 | عدم تعطيل المراوغة عند غياب الخصم القريب | التحكم بالكرة واللمسة | README_AR | 1 |
| 401 | منع توجيه التمريرات إلى لاعبين غير مؤهلين | القوائم والتبديلات والأهلية | README_AR | 1 |
| 402 | منع اللاعب المتعافي من تعطيل أدوار الاعتراض | القوائم والتبديلات والأهلية | README_AR | 1 |
| 403 | توحيد أهلية اللاعبين في حساب أقرب فريق للكرة | القوائم والتبديلات والأهلية | README_AR | 1 |
| 404 | تصحيح احتساب المدافعين في فرصة الهدف المحققة | متنوع/مراجعة مصدر | README_AR | 1 |
| 405 | توحيد أهلية المدافعين في حساب ضغط التسديد | القوائم والتبديلات والأهلية | README_AR | 1 |
| 406 | استبعاد اللاعبين المتعافين من خيارات التمرير والضغط | القوائم والتبديلات والأهلية | README_AR | 1 |
| 407 | تحسين اختيار مستقبلي توزيع الحارس | حارس المرمى | README_AR | 1 |
| 408 | منع اللاعبين المتعافين من حجز الأدوار الدفاعية | القوائم والتبديلات والأهلية | README_AR | 1 |
| 409 | منع لاعبي المباريات السابقة من حسم الأفضلية | القوائم والتبديلات والأهلية | README_AR | 1 |
| 410 | تقييم مساحة استقبال الكرة الهوائية بدقة | متنوع/مراجعة مصدر | README_AR | 1 |
| 411 | منع اعتبار اللاعب المتعافي حاملًا للكرة أو هدفًا للضغط | القوائم والتبديلات والأهلية | README_AR | 1 |
| 412 | توحيد قرارات الحماية والمراوغة واختيار التمرير | التحكم بالكرة واللمسة | README_AR | 1 |
| 413 | حماية منفذي ومستقبلي ضربة البداية والكرات الثابتة | الاستئنافات والكرات الثابتة | README_AR | 1 |
| 414 | منع نقل لاعبين أجانب أثناء ترتيب ضربة البداية | القوائم والتبديلات والأهلية | README_AR | 1 |
| 415 | قصر اختيار البدلاء على لاعبي المباراة الحالية | القوائم والتبديلات والأهلية | README_AR | 1 |
| 416 | منع إدخال لاعب نشط من قائمة الاحتياط | القوائم والتبديلات والأهلية | README_AR | 1 |
| 417 | إعادة فحص فريق منفذ رمية التماس عند وصول حدث الأنيميشن | الاستئنافات والكرات الثابتة | README_AR | 1 |
| 418 | batch 418 offside reception check | التحكم بالكرة واللمسة | commit documentation | 1 |
| 419 | batch 419 delayed header offside recheck | التحكيم والتسلل والانضباط | commit documentation | 1 |
| 420 | batch 420 validated kickoff contact | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 421 | batch 421 goalkeeper catch height guard | حارس المرمى | commit documentation | 1 |
| 422 | batch 422: حماية عصا التحكم من القيم غير الرقمية | المدخلات واللمس المتعدد | commit documentation | 2 |
| 423 | batch 423: تنقية إدخال لوحة المفاتيح قبل حساب الحركة | متنوع/مراجعة مصدر | commit documentation | 2 |
| 424 | batch 424: رفض التسديد والتمرير عندما تكون الكرة أسفل أرضية اللعب | متنوع/مراجعة مصدر | commit documentation | 2 |
| 425 | batch 425: رفض طلب التحام منزلق ببيانات اتجاه أو قوة غير صالحة | الالتحام والافتكاك والتصادم | commit documentation | 2 |
| 426 | batch 426: التحقق من نقطة ملامسة قدم الالتحام قبل حسم النتيجة | الالتحام والافتكاك والتصادم | commit documentation | 2 |
| 427 | batch 427: منع إطلاق الكرة بدفعة فيزيائية غير رقمية | سلامة الفيزياء والقيم | commit documentation | 2 |
| 428 | batch 428: حماية حساب نقطة عبور حدود الملعب من الإحداثيات غير الصالحة | سلامة الفيزياء والقيم | commit documentation | 2 |
| 429 | batch 429: منع إحداثيات الكرة غير الصالحة من إطلاق إعادة لعب | سلامة الفيزياء والقيم | commit documentation | 2 |
| 430 | batch 430: تصفير مدخلات اللاعب فور انتهاء المباراة | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 431 | batch 431: رفض نصف قطر مشاركة تسلل غير صالح | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 432 | batch 432: منع استقبال الكرة الأرضية بعد سقوطها أسفل الملعب | التحكم بالكرة واللمسة | commit documentation | 2 |
| 433 | batch 433: فحص دفعة الكرة قبل حجز حدث ملامسة الأنيميشن | سلامة الفيزياء والقيم | commit documentation | 2 |
| 434 | batch 434: رفض موضع إعادة لعب غير صالح قبل تغيير حالة المباراة | سلامة الفيزياء والقيم | commit documentation | 2 |
| 435 | batch 435: حماية احتساب المخالفة من اتجاه التحام غير صالح | التحكيم والتسلل والانضباط | commit documentation | 2 |
| 436 | batch 436: حماية تحديد مرشحي التسلل من موضع تمرير غير صالح | التحكيم والتسلل والانضباط | commit documentation | 2 |
| 437 | batch 437: رفض صافرة التسلل عند موضع لاعب أو كرة غير صالح | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 438 | batch 438: رفض استقبال تمريرة بسرعة فيزيائية غير صالحة | سلامة الفيزياء والقيم | commit documentation | 2 |
| 439 | batch 439: تنقية طلب المراوغة قبل حجز ملامسة الأنيميشن | التحكم بالكرة واللمسة | commit documentation | 2 |
| 440 | batch 440: حماية اللمسة النهائية للمراوغة من بيانات حركة غير صالحة | التحكم بالكرة واللمسة | commit documentation | 2 |
| 441 | batch 441: إضافة بوابة موحدة لصحة القيم العددية في مسارات الحارس والكرات الثابتة | حارس المرمى | commit documentation | 2 |
| 442 | batch 442: رفض طلب إنقاذ الحارس ذي الدفع أو التوقيت غير الصالح | حارس المرمى | commit documentation | 2 |
| 443 | batch 443: منع حدث تصدي الحارس المؤجل من إطلاق دفعة غير صالحة | حارس المرمى | commit documentation | 2 |
| 444 | batch 444: رفض مدة إمساك الحارس غير المحدودة قبل تغيير فيزياء الكرة | حارس المرمى | commit documentation | 2 |
| 445 | batch 445: حماية اختيار منفذ الكرة الثابتة من مرجع مكاني غير صالح | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 446 | batch 446: منع إعادة تعيين منفذ الكرة الثابتة من موضع كرة تالف | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 447 | batch 447: إنهاء آمن للكرة الثابتة عند فقدان الكرة أو فساد موضعها | متنوع/مراجعة مصدر | commit documentation | 2 |
| 448 | batch 448: رفض تنفيذ الكرة الثابتة من إحداثيات كرة غير صالحة | سلامة الفيزياء والقيم | commit documentation | 2 |
| 449 | batch 449: حماية حدث رمية التماس المؤجل من دفعة غير صالحة | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 450 | batch 450: منع مسار رمية التماس الاحتياطي من تطبيق دفعة غير صالحة | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 451 | batch 451: منع لاعب خارج قائمة الفريق من تولي أدوار الاستئناف | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 452 | batch 452: رفض التحام المخالفة عند مواضع لاعبين غير صالحة | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 453 | batch 453: منع تنفيذ حركة اللاعب من موضع لاعب غير صالح | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 454 | batch 454: حماية حدث رمية التماس من مصدر غير نشط أو موضع تالف | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 455 | batch 455: رفض مهلة التحام لا نهائية قبل حجز الاتصال | الالتحام والافتكاك والتصادم | commit documentation | 2 |
| 456 | batch 456: التحقق من نوع الاستئناف وإشارات الملعب قبل بدء الكرة الثابتة | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 457 | batch 457: منع تغيير منفذ الكرة الثابتة عند اتجاه لاعب غير صالح | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 458 | batch 458: حماية دفعة الكرة من مقدار متجه غير محدود | سلامة الفيزياء والقيم | commit documentation | 2 |
| 459 | batch 459: منع تنفيذ الركلة الثابتة من اتجاه لاعب غير صالح | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 460 | batch 460: حماية موضع الكرة عند إنهاء الاستئناف المؤجل | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 461 | batch 461: منع تسجيل لمسة الكرة للاعب خارج قوائم المباراة | التحكم بالكرة واللمسة | commit documentation | 2 |
| 462 | batch 462: حماية استقبال الكرة الأرضية من مواضع استقبال غير صالحة | التحكم بالكرة واللمسة | commit documentation | 2 |
| 463 | batch 463: حماية فحص التسلل من موضع لاعب رأسي غير صالح | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 464 | batch 464: منع تطبيق أفضلية اللعب عند بيانات حامل كرة غير صالحة | التحكيم والتسلل والانضباط | commit documentation | 2 |
| 465 | batch 465: رفض بدء أفضلية اللعب من نقطة مخالفة غير صالحة | التحكيم والتسلل والانضباط | commit documentation | 2 |
| 466 | batch 466: حماية تقييم فرصة الهدف المحققة من إحداثيات مهاجم غير صالحة | سلامة الفيزياء والقيم | commit documentation | 2 |
| 467 | batch 467: رفض حساب أفضلية الفريق عند موضع كرة غير صالح | التحكيم والتسلل والانضباط | commit documentation | 2 |
| 468 | batch 468: منع إعادة تمركز لاعب عند إحداثيات بداية غير صالحة | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 469 | batch 469: حماية إطلاق رمية التماس الاحتياطي من موضع إطلاق غير صالح | الاستئنافات والكرات الثابتة | commit documentation | 2 |
| 470 | batch 470: إعادة التحقق من أهلية منفذ رمية التماس قبل حجز حدث الأنيميشن | القوائم والتبديلات والأهلية | commit documentation | 2 |
| 471 | منع تنفيذ تمريرة ضربة البداية من موضع لاعب غير صالح | القوائم والتبديلات والأهلية | README_AR | 2 |
| 472 | رفض تنفيذ الرأس عند بيانات حركة أو مهلة غير صالحة | سلامة الفيزياء والقيم | README_AR | 2 |
| 473 | إلغاء حدث الرأس المؤجل إذا أصبحت الكرة أو دفعة الرأس غير صالحة | سلامة الفيزياء والقيم | README_AR | 2 |
| 474 | منع حجز التحام انزلاقي من إحداثيات لاعب أو خصم غير صالحة | القوائم والتبديلات والأهلية | README_AR | 2 |
| 475 | إعادة التحقق من أهلية طرفي الالتحام عند وصول حدث الأنيميشن | القوائم والتبديلات والأهلية | README_AR | 2 |
| 476 | حماية بدء فعل الكرة من موضع غير صالح قبل حساب مسافة الأنيميشن | سلامة الفيزياء والقيم | README_AR | 2 |
| 477 | منع اختيار منفذ كرة ثابتة ببيانات سرعة غير صالحة | الاستئنافات والكرات الثابتة | README_AR | 2 |
| 478 | استبعاد مدافع ذي إحداثيات غير صالحة من حساب خط التسلل | التحكيم والتسلل والانضباط | README_AR | 2 |
| 479 | استبعاد مهاجم ذي إحداثيات غير صالحة من لقطة التسلل | التحكيم والتسلل والانضباط | README_AR | 2 |
| 480 | منع تنفيذ التبديل من مواضع دخول أو خروج غير صالحة | القوائم والتبديلات والأهلية | README_AR | 2 |
| 481 | منع بدء المراوغة من مواضع لاعب أو كرة غير صالحة | التحكم بالكرة واللمسة | README_AR | 2 |
| 482 | إعادة فحص بيانات المراوغة عند وصول حدث الأنيميشن | التحكم بالكرة واللمسة | README_AR | 2 |
| 483 | حماية لمسة المراوغة من سرعة كرة أو حركة لاعب غير صالحة | التحكم بالكرة واللمسة | README_AR | 2 |
| 484 | منع بدء الرأس من لاعب خارج قائمة المشاركين النشطين | القوائم والتبديلات والأهلية | README_AR | 2 |
| 485 | إعادة التحقق من أهلية منفذ الرأس عند لحظة التلامس | القوائم والتبديلات والأهلية | README_AR | 2 |
| 486 | منع احتساب مخالفة ضد لاعب لم يعد مشاركًا بالمباراة | القوائم والتبديلات والأهلية | README_AR | 2 |
| 487 | حماية اختيار أقرب زميل من إحداثيات غير صالحة | سلامة الفيزياء والقيم | README_AR | 2 |
| 488 | منع احتساب خروج الكرة اعتمادًا على عينة حركة سابقة تالفة | متنوع/مراجعة مصدر | README_AR | 2 |
| 489 | التحقق من موضع واتجاه البديل قبل إعادة تعيين منفذ الكرة الثابتة | القوائم والتبديلات والأهلية | README_AR | 2 |
| 490 | استبعاد زميل ذي موضع تالف من مقارنة أقرب لاعب | القوائم والتبديلات والأهلية | README_AR | 2 |
| 491 | توحيد التحقق من انتماء اللاعب إلى قائمة المباراة الحالية | القوائم والتبديلات والأهلية | README_AR | 2 |
| 492 | ربط أهلية حارس المرمى بقائمة فريقه الحالية | القوائم والتبديلات والأهلية | README_AR | 2 |
| 493 | منع اللاعب غير المدرج من حجز تنفيذ تمريرة أو تسديدة | القوائم والتبديلات والأهلية | README_AR | 2 |
| 494 | إعادة فحص عضوية منفذ الكرة عند وصول حدث الأنيميشن | الاستئنافات والكرات الثابتة | README_AR | 2 |
| 495 | قصر أفضلية اللعب على لاعب من قائمة المباراة الحالية | القوائم والتبديلات والأهلية | README_AR | 2 |
| 496 | منع اللاعب المستبعد من إنشاء لقطة تسلل جديدة | القوائم والتبديلات والأهلية | README_AR | 2 |
| 497 | استبعاد إحداثيات اللاعبين التالفة من تقييم أفضلية اللعب | القوائم والتبديلات والأهلية | README_AR | 3 |
| 498 | حماية اختيار مستقبل تمريرة ضربة البداية من المواضع التالفة | الاستئنافات والكرات الثابتة | README_AR | 2 |
| 499 | رفض التقاط الحارس للكرة عند فساد حالة الكرة أو الموضع | حارس المرمى | README_AR | 2 |
| 500 | حماية توزيع الحارس من مستقبل أو دفع غير صالح | حارس المرمى | README_AR | 2 |
| 501 | حماية استقبال الكرة الأرضية من اللاعب الخارج عن التشكيلة | التحكم بالكرة واللمسة | README_AR | 2 |
| 502 | منع تأثير لمسة خصم قديمة على حركة لاعب غير مشارك | التحكم بالكرة واللمسة | README_AR | 2 |
| 503 | قصر اختيار اللاعب الذي يتحكم به المستخدم على التشكيلة الحالية | القوائم والتبديلات والأهلية | README_AR | 2 |
| 504 | التحقق من انتماء مستلم التمريرة إلى التشكيلة الفعلية | القوائم والتبديلات والأهلية | README_AR | 2 |
| 505 | استبعاد الخصم غير المسجل من تقييم ضغط مسار التمرير | الذكاء الاصطناعي والتمركز | README_AR | 2 |
| 506 | إعادة التحقق من أهلية مرشح التسلل وقت المشاركة | القوائم والتبديلات والأهلية | README_AR | 2 |
| 507 | ربط حجز الالتحام الانزلاقي بقائمتي الفريقين الحاليتين | الالتحام والافتكاك والتصادم | README_AR | 2 |
| 508 | منع احتساب مخالفة التحام بواسطة لاعب خارج التشكيلة | القوائم والتبديلات والأهلية | README_AR | 2 |
| 509 | إعادة فحص حالة الكرة قبل حجز حركة إنقاذ الحارس | حارس المرمى | README_AR | 2 |
| 510 | حماية تنفيذ حدث تصدي الحارس من تغيّر بيانات الكرة أثناء الأنيميشن | حارس المرمى | README_AR | 2 |
| 511 | منع اللاعب في حالة الاستشفاء من تسجيل لمسة كرة جديدة | التحكم بالكرة واللمسة | README_AR | 2 |
| 512 | استبعاد منفذ الكرة الثابتة ذي الموضع غير الصالح | الاستئنافات والكرات الثابتة | README_AR | 2 |
| 513 | حماية حساب مواقع حائط الصد من إحداثيات مدافع تالفة | الاستئنافات والكرات الثابتة | README_AR | 2 |
| 514 | إعادة فحص عضوية الخصم عند لحظة ملامسة الالتحام | الالتحام والافتكاك والتصادم | README_AR | 2 |
| 515 | منع التدخل على خصم غير مشارك أو ذي موضع تالف | القوائم والتبديلات والأهلية | README_AR | 2 |
| 516 | فحص سلامة حالة الكرة قبل بدء التدخل | متنوع/مراجعة مصدر | README_AR | 2 |
| 517 | رفض حدث التمرير إذا فسدت نقطة القدم أو موضع الكرة | متنوع/مراجعة مصدر | README_AR | 2 |
| 518 | إلغاء رمية التماس المؤجلة عند فساد حالة الكرة | الاستئنافات والكرات الثابتة | README_AR | 2 |
| 519 | قصر تقييم فرصة الهدف المحققة على لاعبي التشكيلة الحالية | القوائم والتبديلات والأهلية | README_AR | 2 |
| 520 | منع إصدار بطاقة للاعب لم يعد مشاركًا بالمباراة | القوائم والتبديلات والأهلية | README_AR | 2 |

## مناطق سبق العمل عليها بكثافة — لا تُعاد بلا حالة اختبار أو ثغرة جديدة

- 29–157: ضبط اللمسة الأولى، حمل الكرة، المراوغة، الاستلام، الجري، الانعطاف، التهدئة والتسارع؛ وهي أكبر كتلة تكرارية في العناوين.
- 158–179: عصا التحكم واللمس المتعدد والتوقف/الاستئناف وتبديل جلسة التحكم.
- 183–210: تبديل اللاعبين، حالة البديل، snapshots التسلل، تهيئة المباراة، وحالة أحداث الأنيميشن.
- 211–250: relay الأنيميشن واللمسات المؤجلة والالتحام والحارس وتنظيف الأقفال.
- 251–330: نهاية المباراة، الأهداف وضربة البداية والتشكيلات والكرات الثابتة والبدلاء ومراحل التوقف والمدخلات.
- 331–376: الذكاء الاصطناعي، التغطية، اعتراض التمريرات، اختيار مستقبلي الكرة الهوائية والأداء.
- 377–417: اختيار التمرير والتمركز وأهلية لاعبي المباراة والكرات الثابتة والاستبدال.
- 418–520: سلامة القيم والكرة والملكية والأهلية والأحداث المؤجلة والتسلل والالتحام والحارس والانضباط.

## قواعد العمل بعد هذا الجرد

1. اختر ثغرة من مسار لم يُعالج بعد أو أثبت أن الحالة الجديدة غير مغطاة في دفعة سابقة.
2. قارن التغيير المقترح بأقرب 3–5 دفعات سابقة عبر Commit diff، وليس الاسم فقط.
3. اكتب اختبارًا أو حالة تحقق محددة لكل إصلاح، ونفّذ فحص البناء عندما يتاح Unity Editor.
4. حافظ على دفعتين منفصلتين لكل إصلاح: Commit للكود وCommit للتوثيق، ولا تدمج في `main` إلا بطلب صريح.

ملاحظة: لم يُجرَ Compile شامل أو تشغيل فعلي أثناء إعداد هذا الجرد. أرقام العناوين والـCommits مستعادة من بيانات GitHub المتاحة وقت الإنشاء.

## الدفعة 646 — إتاحة تنفيذ ضربة المرمى بلا حارس متاح

**المشكلة:** كان FindSetPieceTaker يتعامل مع ضربة المرمى كأن وجود لاعب رقمه 1 شرط إلزامي. إذا طُرد حارس الفريق أو لم يعد متاحًا، كانت الدالة تعيد null، فيلغي BeginSetPiece الاستئناف بدل إتمامه.

**الإصلاح:** أبقينا الحارس المؤهل الخيار الأول، وحفظنا أقرب لاعب ميدان مؤهل كخيار بديل لضربة المرمى فقط. لم يتغير اختيار منفذي الركنيات أو رميات التماس أو الركلات الحرة.

**حالة التحقق المنطقي:** حارس مؤهل ← يختاره النظام. لا يوجد حارس مؤهل مع وجود لاعب ميدان ← يختار أقرب لاعب ميدان. لا يوجد أي لاعب مؤهل ← يستمر إلغاء الاستئناف الحالي.

**النطاق:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs` — لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 647 — استبعاد مواضع اللاعبين التالفة من تصحيح احتكاك الأجسام

**المشكلة:** كان ResolvePlayerBodyContacts يطرح مواضع كل زوج دون التحقق من صلاحيتها. موضع NaN قد يفسد مقدار المسافة ومصفوفة التصحيحات المشتركة، ثم ينتقل أثره إلى لاعب آخر.

**الإصلاح:** أضفنا فحص IsFiniteVector لموضع اللاعب الأول والثاني قبل حساب متجه الزوج، مع استمرار الحساب للأزواج ذات المواضع السليمة.

**حالة التحقق المنطقي:** زوج صالح يواصل حساب التباعد. لاعب ذو موضع NaN/Infinity لا يدخل حساب الزوج ولا يضيف تصحيحًا تالفًا.

**النطاق:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs` — لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 648 — استعادة حالة الكرة التالفة قبل محاكاة المباراة

**المشكلة:** كانت بعض حدود اللعب ترفض قيم الكرة غير الصالحة محليًا، لكن لا توجد معالجة مركزية في بداية تحديث المباراة. قد تستمر أنظمة الذكاء الاصطناعي والحساسات والأحداث المؤجلة في قراءة حالة Rigidbody تالفة.

**الإصلاح:** أضفنا RecoverInvalidBallState في بداية MatchRuntime.Update. موضع الكرة التالف يعود إلى آخر موضع سابق صالح أو نقطة الوسط الآمنة، وتُصفّر السرعة الخطية أو الزاوية فقط إذا كانت غير صالحة. كما تُلغى اتصالات الأنيميشن المؤجلة والتدخل المعلق التي تعتمد على الحالة التالفة.

**حالة التحقق المنطقي:** موضع تالف مع عينة سابقة صالحة ← استعادة آخر موضع. دون عينة صالحة ← (0, 0.35, 0). سرعة تالفة مع موضع صالح ← تصفير السرعة التالفة فقط. الحالة الطبيعية لا تتغير.

**النطاق:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs` — لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 649 — تصحيح جهة المرمى في الركلة الحرة الآلية

**الإصلاح:** تم ربط هدف تسديدة الركلة الحرة الآلية باتجاه هجوم الفريق الفعلي عبر GetAttackDirection، بدل افتراض جهة ثابتة. هذا يصحح قرار التسديد المباشر للخصم بعد تبديل الجهات بين الشوطين.

**حالة التحقق المنطقي:** قبل التبديل وبعده يُحسب المرمى المستهدف من اتجاه الهجوم الحالي، وتبقى الركلات غير المباشرة مستثناة من التسديد.

**النطاق:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs` — لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 650 — تصحيح جهة الحارس بعد تبديل الجهات

**الإصلاح:** تم جعل تمركز الحارس وقرار إنقاذه يعتمدان على جهة المرمى الذي يدافع عنه حاليًا، لا على كون اللاعب HOME أو AWAY فقط. شمل ذلك منطقة التقاط الكرة، واتجاه التسديدة القادمة، وحدّ ما قبل خط المرمى.

**حالة التحقق المنطقي:** في الشوط الأول يطابق السلوك جهة المرمى الأصلية؛ وبعد تبديل الجهات ينتقل نطاق الحارس واتجاه قراءته إلى الجهة المقابلة.

**النطاق:** `BeAlegend_Unity/Assets/Scripts/FootballerAgent.cs` — لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 651 — عزل توجيه تمريرة الذكاء الاصطناعي عن عصا اللاعب

**الإصلاح:** أصبح اتجاه عصا التحكم مؤثرًا فقط عندما يكون منفذ التمريرة هو اللاعب البشري المتحكم به؛ تمريرات لاعبي الذكاء الاصطناعي لم تعد تتأثر بحركة عصا المستخدم.

**حالة التحقق المنطقي:** تم فحص المسار المتأثر وحالة الاستخدام المقابلة، مع الحفاظ على السلوك السابق عندما لا تنطبق الحالة الجديدة.

**النطاق:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs` — لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 652 — استبعاد مستقبل التمريرة الموجود في موقف تسلل

**الإصلاح:** أضيف فحص موقف التسلل إلى أهلية مستقبل التمريرة المشتركة، حتى لا تختار التمريرات العادية أو البينية أو اختيارات الزميل المتقدم لاعبًا مسجلًا كمرشح تسلل.

**حالة التحقق المنطقي:** تم فحص المسار المتأثر وحالة الاستخدام المقابلة، مع الحفاظ على السلوك السابق عندما لا تنطبق الحالة الجديدة.

**النطاق:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs` — لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 653 — تحديد موضع رمية التماس والركنية من نقطة عبور الخط

**المشكلة:** كان النظام يضع رمية التماس عند إحداثي الكرة بعد خروجها، وقد تكون الكرة قطعت مسافة إضافية كبيرة قبل اكتشاف الخروج. كما كان يحدد جانب الركنية من موضعها المتجاوز لخط المرمى.

**الإصلاح:** استُخدمت نسبة تقاطع الحركة السابقة والحالية مع خط التماس أو خط المرمى لاستيفاء نقطة العبور الفعلية. تُستخدم قيمة X المستوفاة لرمية التماس وقيمة Z المستوفاة لتحديد جانب الركنية.

**حالة التحقق المنطقي:** خروج جانبي سريع ← موضع رمية التماس عند تقاطع خط التماس. خروج من خط المرمى قرب الركن ← جانب الركنية من موضع التقاطع. الخروج دون عينة سابقة ← يحتفظ النظام بموضع الكرة الحالي كخيار احتياطي.

**النطاق:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs` — لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 654 — احتساب الحارس ضمن المدافعين المغطين في تقييم فرصة الهدف المحققة

**المشكلة:** كان فحص منع فرصة هدف محققة يستبعد كل حارس مرمى من عدّ المدافعين الذين يقعون بين المهاجم والمرمى، رغم أن الحارس قد يكون هو المدافع الذي يغطي الموقف.

**الإصلاح:** أصبح الحارس المؤهل من الفريق المدافع يُحتسب ضمن التغطية، مع استمرار استبعاد اللاعب المخالف نفسه، واللاعب المطرود أو غير النشط أو غير المؤهل.

**حالة التحقق المنطقي:** وجود حارس مؤهل متقدم بين المهاجم والمرمى يمنع اعتبار الموقف خاليًا تمامًا من التغطية؛ وإذا كان الحارس هو المخالف فلا يُحتسب لأنه مستبعد أصلًا بمرجع اللاعب المخالف.

**النطاق:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs` — لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 655 — إعادة استخدام مخزن ترتيب المدافعين في فحص التسلل

**المشكلة:** كان MarkOffsideCandidates ينشئ List<float> جديدة في كل تمريرة لحفظ تقدم المدافعين قبل الترتيب، ما يضيف ضغطًا متكررًا على جامع القمامة في جلسات اللعب.

**الإصلاح:** أُضيف مخزن داخلي يعاد استخدامه؛ يُفرغ قبل كل لقطة تسلل ثم تُضاف إليه القيم ويُرتب كما كان سابقًا، دون تغيير حساب خط التسلل.

**حالة التحقق المنطقي:** كل تمريرة تبدأ بمخزن فارغ، ولا تختلط قيم المدافعين من اللقطة السابقة باللقطة الحالية.

**النطاق:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs` — تحسين تخصيص الذاكرة؛ لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 656 — منع تخصيص مصفوفة مسارات المراوغة في كل محاولة للذكاء الاصطناعي

**المشكلة:** كانت TryAIDribble تنشئ مصفوفة Vector3 جديدة بخمسة مسارات في كل محاولة تقييم للمراوغة تحت الضغط.

**الإصلاح:** نُقلت قوالب المسارات إلى مصفوفة Vector2 ثابتة مشتركة، ويُنشأ اتجاه كل مسار داخل الحلقة من اتجاه هجوم الفريق. بقي ترتيب المسارات وأوزان التقييم كما هما.

**حالة التحقق المنطقي:** تُقيّم المسارات الخمسة نفسها للفريقين؛ يتغير محور X وفق اتجاه الهجوم، بينما لا يُنشأ مخزن مسارات جديد مع كل استدعاء.

**النطاق:** `BeAlegend_Unity/Assets/Scripts/FootballerAgent.cs` — تحسين تخصيص الذاكرة؛ لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 657 — إعادة استخدام مخازن اختيار لاعبي حائط الصد

**المشكلة:** كان كل ركن أو ركلة حرة ينشئ مصفوفة إزاحات الحائط وHashSet جديدًا لمنع اختيار اللاعب نفسه مرتين.

**الإصلاح:** أصبحت إزاحات المقاعد الأربع ثابتة مشتركة، وأُعيد استخدام HashSet تابع للمباراة مع تفريغه قبل كل بناء لحائط جديد.

**حالة التحقق المنطقي:** يظل ترتيب الإزاحات وعدد اللاعبين المختارين كما هو، ويُفرغ سجل الاختيار قبل كل استخدام حتى لا تتسرب أسماء لاعبي حائط سابق.

**النطاق:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs` — تحسين تخصيص الذاكرة عند الاستئنافات؛ لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 658 — إصلاح فحص منفذ الكرة الثابتة وإلغاء الاستئناف بأمان

**المشكلة:** احتوى BeginSetPiece على مرجع باسم replacement غير معرّف في هذا النطاق، كما كان يحتوي return false داخل دالة void؛ وهذا يمنع ترجمة الملف البرمجي.

**الإصلاح:** أصبح الفحص يستخدم setPieceTaker الذي تم اختياره بالفعل. وعند فساد موضعه أو اتجاهه، يُلغى الاستئناف بوضوح، وتُمسح حالة الكرة الثابتة، وتُستعاد فيزياء الكرة والكاميرا بدل ترك المباراة عالقة.

**حالة التحقق المنطقي:** منفذ صالح ← يستمر إعداد الكرة الثابتة. منفذ بموضع أو اتجاه غير صالح ← إلغاء الاستئناف واستعادة الجاذبية والتصادمات وإرجاع الكاميرا إلى الكرة.

**النطاق:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs` — تم تصحيح مانع ترجمة ظاهر من قراءة المصدر؛ لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 659 — استعادة موضع اللاعب عند فساد Transform

**المشكلة:** كان ClampPitch يحدّ إحداثيات اللاعب إلى حدود الملعب، لكنه لا يعالج NaN أو Infinity؛ وقد تنتشر هذه القيم إلى الحركة والتمركز والتصادمات.

**الإصلاح:** عند اكتشاف موضع غير صالح، يعيد اللاعب إلى موضع التشكيل المحفوظ إذا كان صالحًا، وإلا إلى أصل الملعب. كما يصفر سرعة الحركة المستوية ويلغي حالة الانزلاق والغوص المعلقة قبل إكمال ضبط حدود الملعب.

**النطاق:** `BeAlegend_Unity/Assets/Scripts/FootballerAgent.cs` — مراجعة مصدرية فقط؛ لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 660 — استعادة دوران اللاعب وسرعته عند فساد القيم

**المشكلة:** عالجت الدفعة 659 فساد موضع اللاعب، لكن دوران Transform أو سرعة الحركة المستوية قد يظلان غير صالحين، ما يسمح بانتقال NaN/Infinity إلى التوجيه والحركة والأنيميشن.

**الإصلاح:** يفحص ClampPitch مركبات Quaternion الحالي ويتأكد من أن طوله غير صفري؛ وعند فساده يستعيد دوران التشكيل المحفوظ إذا كان صالحًا، وإلا يستخدم Quaternion.identity. كما يصفر planarMoveVelocity إذا احتوت أي مركبة على NaN أو Infinity.

**النطاق:** `BeAlegend_Unity/Assets/Scripts/FootballerAgent.cs` — مراجعة مصدرية فقط؛ لم يتم تشغيل Unity Editor أو Compile أو Play Mode.

## الدفعة 661 — دعم كرات المباراة ذات المصادمات المركبة في احتساب الأهداف

- عالجنا حالة وجود `BallMarker` و`Rigidbody` على جذر الكرة بينما المصادم الذي يدخل منطقة المرمى موجود على كائن ابن.
- أصبح مستشعر المرمى يبحث عن العلامة على الكائن نفسه ثم في الآباء، مع الاستمرار في اشتراط تطابق `Rigidbody` مع كرة المباراة المسجلة لدى `MatchRuntime`؛ لذلك لا تُحتسب كرات التدريب أو الكرات التابعة لمباراة أخرى.
- عند توافر مصادم على كائن العلامة، تُستخدم حدوده لقياس عبور الكرة بالكامل بدل حدود مصادم الابن وحده، لتجنب احتساب الهدف اعتمادًا على جزء صغير من الكرة.
- الملفات المعدلة: `BeAlegend_Unity/Assets/Scripts/GoalTrigger.cs`.
- التحقق: راجعنا مسار تحديد العلامة والـRigidbody وحدود المصادم في الكود. لم يتم تشغيل Unity Editor أو اختبارات Play Mode أو عملية Compile في هذه الجلسة.

## الدفعة 662 — قياس الحجم الكامل للكرة ذات المصادمات المتعددة

- استكملنا حماية احتساب الأهداف للكرات المركبة: لم يعد القياس يعتمد على مصادم واحد فقط من الكرة.
- يجمع مستشعر المرمى حدود جميع المصادمات الفيزيائية المفعّلة التابعة إلى `Rigidbody` الكرة نفسها، مع استبعاد المصادمات من نوع Trigger والمصادمات المعطلة أو الموجودة على كائنات غير نشطة.
- يظل القياس مرتبطًا بحدود الكرة الفعلية، ويمنع أن يؤدي دخول مصادم فرعي صغير وحده إلى اعتبار الكرة بأكملها قد عبرت خط المرمى.
- الملفات المعدلة: `BeAlegend_Unity/Assets/Scripts/GoalTrigger.cs`.
- التحقق: تمت مراجعة شروط تجميع الحدود وربط كل مصادم بجسم الكرة نفسه. لم يتم تشغيل Unity Editor أو Compile أو اختبارات Play Mode في هذه الجلسة.

## الدفعة 663 — إعادة استخدام مخزن مصادمات الكرة في مستشعر المرمى

- كانت الدفعة 662 تجمع مصادمات الكرة المركبة بصورة صحيحة، لكنها كانت تنشئ مصفوفة جديدة في كل فحص للمرمى، بما في ذلك الفحوص المتكررة أثناء بقاء الكرة داخل Trigger.
- استبدلنا المصفوفة بقائمة `List<Collider>` مملوكة لمستشعر المرمى ويعاد استخدامها؛ تُفرغ قبل كل جمع ثم تُملأ عبر واجهة Unity التي تستقبل قائمة موجودة.
- بقيت شروط التصفية وتجميع الحدود كما هي: مصادمات مفعّلة ونشطة وغير Trigger وتتبع `Rigidbody` الكرة نفسها.
- الملفات المعدلة: `BeAlegend_Unity/Assets/Scripts/GoalTrigger.cs`.
- التحقق: تمت مراجعة أن القائمة تُفرغ قبل إعادة التعبئة وأن حلقة التجميع تستخدمها مباشرة. لم يتم تشغيل Unity Editor أو Compile أو Play Mode في هذه الجلسة.

## الدفعة 664 — منع أهداف الخصم من زيادة إحصائيات المسيرة

- كانت دالة `Goal(bool homeScored)` تسجل هدفًا في `CareerProgression` بعد كل هدف، سواء سجله فريق المستخدم أو الفريق المنافس.
- بقية إحصائيات الأداء الفردية مرتبطة بالفعل بلاعب/فريق المستخدم، كما أن نتيجة الفوز والتعادل والخسارة تُحسب وفق نتيجة الفريق المضيف؛ لذلك كان تسجيل أهداف الخصم ضمن عداد أهداف المسيرة يرفع إحصائية المستخدم بصورة خاطئة.
- أصبح تسجيل هدف المسيرة مشروطًا بتسجيل الفريق المضيف فقط. أهداف الفريق المنافس ما زالت تُضاف إلى نتيجة المباراة وتُكمل احتفالاتها واستئناف اللعب دون زيادة أهداف مسيرة المستخدم.
- الملفات المعدلة: `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs`.
- التحقق: تمت مراجعة فرع احتساب النتيجة ومسار تحديث إحصائيات المسيرة. لم يتم تشغيل Unity Editor أو Compile أو Play Mode في هذه الجلسة.

## الدفعة 665 — تصحيح إشعار البطاقة الحمراء المباشرة بعد إنذار سابق

- كان مسار احتساب المخالفة يصدر البطاقة الحمراء المباشرة بشكل صحيح عند منع فرصة هدف محققة أو استخدام قوة مفرطة، لكن نص الإشعار المرسل مع استئناف اللعب كان يفحص وجود إنذار سابق ويعرض أحيانًا `SECOND YELLOW / RED` بدل `RED CARD`.
- أصبح الإشعار يميز سبب الطرد: البطاقة الحمراء المباشرة تعرض دائمًا `RED CARD`، والطرد الناتج عن الإنذار الثاني يعرض `SECOND YELLOW / RED`، والإنذار الأول يعرض `YELLOW CARD`.
- لم يتغير قرار الحكم أو معايير المخالفة أو الطرد؛ التعديل يصحح نص الإشعار فقط حتى يطابق القرار التأديبي الفعلي.
- الملفات المعدلة: `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs`.
- التحقق: تمت مراجعة ترتيب الحالات بعد استدعاء `IssueDisciplinaryCard`، والتأكد من أولوية البطاقة الحمراء المباشرة على عداد الإنذارات السابقة. لم يتم تشغيل Unity Editor أو Compile أو Play Mode في هذه الجلسة.

## الدفعة 666 — تسجيل الإنذار الثاني في عداد البطاقات

- كان `IssueDisciplinaryCard` يطرد اللاعب عند حصوله على إنذار سابق، لكنه لا يزيد قيمة `yellowCards` قبل الطرد؛ لذلك كانت `GetYellowCardCount` تُرجع 1 بعد الإنذار الثاني رغم أن قرار الحكم كان صحيحًا.
- أصبح النظام يسجل الإنذار الثاني (`previousYellows + 1`) قبل إضافة اللاعب إلى قائمة المطرودين وإيقافه.
- البطاقة الحمراء المباشرة لا تضيف إنذارًا؛ يظل عداد الإنذارات السابقة كما هو، مع بقاء إشعار `RED CARD` كما أصلحته الدفعة 665.
- الملفات المعدلة: `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs`.
- التحقق: تمت مراجعة مسار الإنذار الأول والإنذار الثاني والطرد المباشر وقراءة العداد. لم يتم تشغيل Unity Editor أو Compile أو اختبارات Play Mode في هذه الجلسة.


## الدفعة 667 — منع استئناف المحاكاة أثناء الاستراحة وبعد نهاية المباراة

- كان زر الإيقاف المؤقت يبدّل `Time.timeScale` مباشرةً اعتمادًا على قيمته الحالية فقط؛ لذلك كان الضغط عليه أثناء استراحة الشوطين أو بعد نهاية المباراة قادرًا على إعادة الزمن إلى 1، رغم أن هاتين الحالتين يجب أن تظلا متوقفتين حتى ينفذ مسار الاستئناف الصحيح.
- أصبح معالج زر `PAUSE` يتحقق أولًا من `game.IsHalfTime` و`game.IsMatchEnded`، ويرفض تبديل الزمن في هاتين الحالتين. يظل الإيقاف والاستئناف العاديان أثناء اللعب كما هما.
- الملفات المعدلة: `BeAlegend_Unity/Assets/Scripts/BeALegendBootstrap.cs`.
- التحقق: تمت مراجعة شرط الحماية مقابل حالتي الاستراحة ونهاية المباراة في `MatchRuntime`. تم تحديث الكود والتوثيق في فرع العمل بعمليتي Commit منفصلتين. لم يتم تشغيل Unity Editor أو Compile أو اختبارات Play Mode.


## الدفعة 668 — منع اللاعب المستبدل من العودة إلى المباراة

- كان مسار التبديل يعيد اللاعب الخارج إلى قائمة البدلاء، وكان من الممكن اختياره مرة أخرى في تبديل لاحق؛ وهذا يسمح بإعادة إدخال لاعب سبق استبداله خلال المباراة نفسها.
- أُضيفت مجموعة مستقلة لتتبع اللاعبين الذين خرجوا بالتبديل. عند خروج اللاعب يُسجل فيها، ويُستبعد من اختيار البديل ومن التحقق النهائي لقبول البديل، حتى لو ظل مرجعه موجودًا في قائمة البدلاء.
- تُمسح المجموعة عند تهيئة مباراة جديدة، لذلك لا تمنع اللاعب من المشاركة في مباراة لاحقة.
- الملفات المعدلة: `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs`.
- التحقق: تمت مراجعة تسجيل اللاعب الخارج، واستبعاده من اختيار البدلاء، ومنع قبوله كبديل، وإعادة ضبط الحالة عند بدء مباراة جديدة. إصدار Unity المسجل ما زال `6000.6.12f1`. لم يتم تشغيل Unity Editor أو Compile أو اختبارات Play Mode.


## الدفعة 669 — فصل الدور التكتيكي عن رقم القميص

- كان الذكاء الاصطناعي يستنتج بعض الأدوار من رقم القميص مباشرة؛ لذلك كان اللاعب رقم 10 في خطة 4-4-2 يُعامل كوسط هجومي رغم أنه مهاجم، كما كانت أرقام الوسط نفسها تُفسر بالطريقة ذاتها في خطط مختلفة.
- أُضيف نوع مستقل للدور التكتيكي: حارس، مدافع، وسط ارتكاز، وسط مركزي، وسط طرفي، وسط هجومي، مهاجم، ومهاجم طرفي. أصبح اختيار سلوك الحارس والوسط والهجوم في حركة الذكاء الاصطناعي وقراءة الكرات الهوائية يعتمد على الدور بدل الرقم.
- يعيّن بناء التشكيل الدور الصحيح وفق الخطة المختارة 4-3-3 أو 4-4-2 أو 4-2-3-1، مع إبقاء رقم القميص معرفًا للاعب؛ وفي 4-3-3 أُسند دور الارتكاز إلى لاعب الوسط المركزي. وعند التبديل يرث البديل الدور التكتيكي للاعب الخارج مع موضعه ودورانه.
- صححنا أيضًا تقييم أفضل مستقبل للكرة الهوائية ليقرأ دور اللاعب المرشح نفسه، لا دور اللاعب الذي ينفذ حلقة التقييم.
- الملفات المعدلة: `BeAlegend_Unity/Assets/Scripts/FootballerAgent.cs` و`BeAlegend_Unity/Assets/Scripts/BeALegendBootstrap.cs` و`BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs`.
- التحقق: مراجعة ساكنة لشروط الأدوار الثلاثة، وتعيينها في الخطط، ونقلها عبر التبديل، وفحص توازن الأقواس. لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 670 — إعادة توازن التشكيل بعد الطرد

- كان الفريق يحتفظ بأهداف تمركزه كما هي بعد طرد لاعب، فتظل فجوة خطية واضحة في المكان الذي غادره اللاعب.
- أُضيفت إعادة توزيع متسلسلة للأدوار عند الطرد: لاعب من الخط المجاور يتحرك تكتيكيًا إلى موضع اللاعب المطرود، ثم يمكن للاعب من الخط التالي ملء موضع زميله السابق. المدافعون والوسط والمهاجمون يُعاملون كخطوط منفصلة، ولا يُختار الحارس مطلقًا لشغل دور ميداني.
- التعديل يحدث على هدف التمركز دون نقل اللاعب لحظيًا إلى الموضع الجديد؛ يتحرك الذكاء الاصطناعي بصورة طبيعية نحو الهدف. كما يُستثنى اللاعب الذي أصبح تحت تحكم المستخدم من إعادة التعيين. وخلال التدقيق ظهر أن فحص ملكية التحكم بعد الطرد يفشل بطبيعته لأن اللاعب المطرود يصبح غير مؤهل للتحكم؛ لذلك حُفظت حالة امتلاك المستخدم للاعب قبل تنفيذ الطرد، ثم نُقل التحكم إلى لاعب مؤهل قبل إعادة التوازن.
- تستخدم العملية مواضع التشكيل الحالية المحفوظة؛ لذلك لا تضيف انعكاسًا جديدًا عند الطرد بعد تبديل الجهات بين الشوطين. كما أن التبديل اللاحق يواصل نقل الدور والموضع الحاليين إلى البديل.
- طرد الحارس لا يؤدي إلى ترقية لاعب ميدان تلقائيًا؛ تظل حالة المرمى كما هي بدل وضع لاعب غير حارس في دور الحارس دون نظام تبديل حارس مخصص.
- الملفات المعدلة: `BeAlegend_Unity/Assets/Scripts/FootballerAgent.cs` و`BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs`.
- التحقق: مراجعة ساكنة لتدرج الخطوط، واستبعاد المطرودين والحارس واللاعب المسيطر عليه، وعدم القفز الفوري، واستخدام مواضع التشكيل الحالية. لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 671 — توحيد قرارات الحارس على الدور التكتيكي

- كان عدد من قرارات المباراة لا يزال يستخدم رقم القميص 1 للتعرف على الحارس، رغم اعتماد الدفعة 669 على الدور التكتيكي المنفصل عن رقم القميص.
- تم تحويل فحوص أهلية التحكم اليدوي، وحيازة الحارس للكرة، واختيار منفذي/مستقبلي ضربة البداية، واختيار مستقبل التمرير، واحتساب إحصاءات المسيرة، واختيار لاعبي حائط الصد، والبحث عن الحارس إلى الخاصية `IsGoalkeeper`.
- بقيت فحوص رقم القميص 1 في ستة مواضع مرتبطة بقيود قائمة البدلاء والتبديلات، لأنها قواعد أهلية مرتبطة بتصميم أرقام القمصان الحالي وليست قرارات دور تكتيكي.
- الملف المعدل: `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs`.
- التحقق الساكن: تمت مراجعة كل مقارنات `number == 1` و`number != 1` المتبقية في الملف؛ الستة المتبقية محصورة في أهلية البدلاء والتبديل. كما تمت مراجعة شروط الحارس الجديدة في التحكم، والكرة، والاستئناف، والتمرير، والإحصاءات، وحائط الصد.
- لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 672 — منع تبديل الحارس عبر الدور التكتيكي

- كانت أهلية التبديلات تستبعد الحارس اعتمادًا على رقم القميص 1 فقط، بينما أصبحت قرارات اللعب الأخرى تعتمد على الدور التكتيكي عبر `IsGoalkeeper`. لذلك كان من الممكن نظريًا أن يمر لاعب يحمل دور الحارس ورقمًا مختلفًا من فحوص البدلاء أو اللاعب الخارج.
- أضيف فحص `IsGoalkeeper` إلى اختيار البديل التالي، والتحقق من تفرد رقم البديل، وفحص اللاعب الخارج، وفحص اللاعب الداخل، وكذلك مسار تبديل اللاعب الذي يتحكم به المستخدم.
- بقي قيد رقم القميص 1 كما هو؛ فالتعديل يضيف حماية متوافقة مع الدور التكتيكي ولا يفتح تبديل حراس المرمى، لأن نقل ملكية المرمى وتهيئة حارس بديل غير مدعومين حاليًا.
- لم تتغير مواضع التشكيل أو الأدوار الموروثة أو حدود عدد التبديلات أو آلية تبديل مراجع الدكة والملعب.
- الملف المعدل: `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs`.
- التحقق الساكن: تمت مراجعة مواضع فحوص رقم القميص 1 الستة والتأكد من اقترانها بفحص `IsGoalkeeper` في مسارات أهلية البدلاء والتبديل. لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 673 — اكتشاف خروج الكرة عند تردد الفيزياء

- **المشكلة:** كان `DetectBallOutOfPlay()` يُستدعى من `Update()`، وكانت `previousBallPosition` تُحدّث مرة واحدة لكل إطار عرض. عند اختلاف معدل العرض عن معدل الفيزياء، قد تتحرك الكرة عدة خطوات فيزيائية بين عينتين؛ وهذا يضعف تحديد أول خط خرجت منه الكرة عند السرعات العالية أو قرب الركن.
- **الإصلاح:** نُقل فحص الخروج إلى `FixedUpdate()` ليقارن موضع الكرة عبر خطوات الفيزياء المتتابعة. بعد كل فحص صالح تُحدّث نقطة العينة السابقة. أزيل استدعاء الفحص وتحديث العينة من `Update()` لمنع ازدواج المسار.
- **الحماية:** يستمر الفحص في احترام حالات الكرة غير الحركية، ونهاية المباراة، والاستراحة، وضربة البداية، والكرة الثابتة، وفترة إعادة اللعب، ووجود تلامس مؤجل. تظل مقارنة كسري عبور خط التماس وخط المرمى قائمة لاختيار الحد الذي تم عبوره أولًا عند الخروج القطري.
- **الملف المعدل:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs`.
- **التحقق:** مراجعة ساكنة لموضع `FixedUpdate()`، وإزالة الاستدعاء القديم من `Update()`، واستمرار تحديث موضع العينة بعد الفحص. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ لذلك لا ندّعي اختبارًا فعليًا لسيناريوهات السرعة العالية.


## الدفعة 674 — منع تكليف أكثر من مدافع بمراقبة المهاجم نفسه

- **المشكلة:** كان توزيع الرقابة داخل `GetDefensiveCoverTarget()` يضيف عقوبة تقييم عند وجود زميل أقرب إلى المهاجم، لكنه لا يمنع الاختيار فعليًا. إذا كان مدافعان متقاربين في المسافة (ضمن هامش 1.25 متر القديم)، فقد يختاران المهاجم نفسه، فيترك ذلك تهديدًا آخر دون مراقبة.
- **الإصلاح:** أصبحت ملكية الرقابة الأساسية حصرية: إذا وُجد زميل نشط ومؤهل أقرب بوضوح، يتجاوز المدافع هذا المهاجم ويقيّم التهديد التالي. وعند تعادل المسافة ضمن 5 سم، يحسم معرف المكوّن ترتيب المراقبة بشكل ثابت حتى لا يتخذ المدافعان القرار نفسه.
- **الحماية:** لا يدخل في الحسم لاعب من مباراة أخرى أو غير نشط أو مطرود أو مستعيد للتوازن أو حارس مرمى. لم تتغير أهلية الضغط أو التسلل أو استقبال الكرات الهوائية.
- **الملف المعدل:** `BeAlegend_Unity/Assets/Scripts/FootballerAgent.cs`.
- **التحقق الساكن:** أزيلت عقوبة التقييم اللينة، وأصبح تخطي المهاجم يحدث قبل حساب درجته؛ وبذلك لا يحتفظ مدافعان بالمراقبة الأساسية نفسها بسبب تقارب المسافة. لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 675 — إزالة مرجع متبقٍ بعد إصلاح توزيع الرقابة الدفاعية

- **المشكلة:** أزالت الدفعة 674 متغير العقوبة `assignmentPenalty` بعد تحويل قرار الرقابة إلى تخطٍ حصري للمهاجم عند وجود مدافع أقرب، لكن بقي اسم المتغير في نهاية معادلة `score`. لم يعد للمتغير تعريف محلي داخل الدالة، ما يسبب خطأ تجميع.
- **الإصلاح:** حُذف المرجع المتبقي وأُغلقت معادلة التقييم بعد آخر حد صالح. لم تتغير قاعدة اختيار المراقب الأقرب أو حسم التعادل أو حدود التهديد.
- **الملف المعدل:** `BeAlegend_Unity/Assets/Scripts/FootballerAgent.cs`.
- **التحقق الساكن:** تمت مراجعة موضع معادلة `score` والتأكد من عدم بقاء أي استخدام لـ `assignmentPenalty` في الملف. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ لذلك لا ندّعي نجاح تجميع فعلي.


## الدفعة 676 — توزيع الرقابة الدفاعية بتكليف جماعي واحد لواحد

- **المشكلة:** قاعدة الدفعة 674 كانت تجعل كل مدافع يتنازل عن المهاجم إذا كان زميل آخر أقرب إليه، لكنها لا تضمن أن الزميل الأقرب اختار هذا المهاجم فعلًا. قد ينشغل الزميل بتهديد آخر، فيبقى المهاجم الأول دون مراقبة.
- **الإصلاح:** إضافة `MatchRuntime.GetDefensiveMarkingTarget` لبناء قائمة المدافعين والمهاجمين المؤهلين من تشكيلتي المباراة، ثم تنفيذ مطابقة جشعة موحدة بأقل كلفة تكتيكية؛ كل مدافع وكل مهاجم يدخلان في تكليف واحد كحد أقصى. تستخدم الكلفة مسافة المواجهة، عرض المسار، تقدم المهاجم، وبعده عن الكرة. تُحسم التعادلات بمعرّفات المكونات لضمان إعادة إنتاج النتيجة نفسها لكل مدافع.
- **الحماية:** استبعاد الحراس والمطرودين وغير النشطين ومن يستعيدون التوازن، والتحقق من انتماء اللاعبين للمباراة وصحة المواضع، مع مخازن ثابتة بسعة 32 عنصرًا لتجنب تخصيص مصفوفات جديدة أثناء التقييم.
- **الملفات المعدلة:** `MatchRuntime.cs` و`FootballerAgent.cs`.
- **حدود الإصلاح:** هذا التعديل يعالج تكليف الرقابة على المهاجمين في اللعب الدفاعي، ولا يضيف بعدُ أدوارًا مستقلة للقائم القريب والبعيد أو تغطية منطقة الست ياردات عند العرضيات.
- **التحقق الساكن:** تمت مراجعة مسار بناء القوائم وحساب درجات الأزواج وتعيين كل مدافع ومهاجم مرة واحدة، ومراجعة استدعاء الدالة من تمركز الدفاع. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ لا ندّعي اختبارًا تشغيليًا.


## الدفعة 677 — تغطية مناطق العرضيات والقائمين

- **الفجوة:** كان لاعب واحد فقط يندفع لمنافسة الكرة الهوائية، بينما بقية المدافعين يحتفظون برقابة المهاجمين أو مواضع التشكيل دون أدوار مخصصة لحماية القائمين ومنطقة الست ياردات.
- **الإصلاح:** إضافة `MatchRuntime.TryGetDefensiveCrossCoverTarget` لاكتشاف العرضية الهوائية المتجهة نحو منطقة المرمى عبر اتجاه الكرة وتوقع نقطة هبوطها، مع رفض الكرات غير المتجهة إلى منطقة الجزاء أو الكرات المركزية التي لا تحمل سمات عرضية.
- **توزيع الأدوار:** إسناد مدافع مختلف لكل منطقة حسب أقرب تكلفة تمركزية، بالترتيب: القائم القريب، القائم البعيد، مركز الست ياردات، ثم منطقة نقطة الجزاء. اللاعبون الزائدون يحتفظون بنظام الرقابة الفردية من الدفعة 676.
- **الحماية:** استبعاد الحارس والمطرودين وغير النشطين ومن يستعيدون التوازن، والتحقق من سلامة مواضع اللاعبين والكرة. التوزيع لا يتجاوز 32 مدافعًا ويستخدم مخازن ثابتة.
- **الملفات المعدلة:** `MatchRuntime.cs` و`FootballerAgent.cs`.
- **حدود الإصلاح:** هذا مسار تمركز دفاعي للعرضيات الهوائية المتجهة للمنطقة؛ لم نضف بعد قرار خروج الحارس لالتقاط العرضية أو تنسيقًا خاصًا للكرات الأرضية والمرتدة.
- **التحقق الساكن:** تمت مراجعة شروط اكتشاف العرضية، المناطق الأربع، إسناد لاعب واحد لكل منطقة، واستدعاء المسار مع الرجوع للرقابة الفردية عند عدم انطباقه. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ لا ندّعي اختبارًا تشغيليًا.


## الدفعة 678 — تنسيق خروج الحارس لالتقاط العرضيات المركزية

- **الفجوة:** كان الحارس يقرأ التسديدات المتجهة إلى خط المرمى، لكنه لا يملك مسار اعتراض مستقلًا للعرضية الهابطة التي تدخل عمق منطقة الست ياردات؛ لذلك قد يبقى قريبًا من خط المرمى بينما يتجه المدافعون إلى مناطق التغطية.
- **الإصلاح:** إضافة `TryGetGoalkeeperCrossInterceptionTarget` في `FootballerAgent.cs`. تتوقع نقطة وصول الكرة إلى ارتفاع التقاط مناسب، ولا تسمح بالخروج إلا للكرة الهابطة المتجهة نحو المرمى، والواقعة في عمق مركزي قابل للوصول، وبعد التحقق من سلامة القيم.
- **الحركة والالتقاط:** يوجه `MoveAI` الحارس إلى نقطة الاعتراض المتوقعة بدل الاكتفاء بتمركز خط المرمى. وعندما تصبح الكرة قريبة وفي مدى زمني قصير، يحاول الحارس تنفيذ حدث `Catch` مع مهلة تمنع تكرار القرار.
- **التنسيق:** نطاق الحارس محدود بالعرضيات المركزية القابلة للوصول داخل عمق 1 إلى 8.5 متر من خط المرمى وبعرض 3.65 متر؛ العرضيات الأوسع تظل ضمن تغطية القائمين من الدفعة 677 ومسار تصدي الحارس المعتاد. المدافعون لا يُلغى تكليفهم بالمناطق.
- **الملفات المعدلة:** `FootballerAgent.cs` فقط في هذه الدفعة.
- **التحقق الساكن:** تأكد وجود استدعاء التنبؤ في حركة الحارس وفي قرار الالتقاط، مع شروط العمق والمدى والقرب وفعل الالتقاط. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ لا ندّعي اختبارًا تشغيليًا.


## الدفعة 679 — تنظيم الدفاع أمام العرضيات الأرضية والكرات المرتدة

- **الفجوة:** كانت الرقابة الجماعية السابقة تغطي العرضيات الهوائية، لكن العرضية المنخفضة والكرة المرتدة داخل منطقة الجزاء كانتا تتركان بقية المدافعين في تمركزهم العام، بينما يطارد لاعب واحد الكرة.
- **الإصلاح:** إضافة `MatchRuntime.TryGetDefensiveGroundBallCoverTarget` لتحديد العرضية الأرضية المتجهة نحو المرمى، أو الكرة المرتدة/الحرة البطيئة داخل منطقة الجزاء. يتجاهل النظام الكرات خارج العمق والعرض، ويتحقق من صلاحية اللاعب والكرة.
- **توزيع التغطية:** يوزع المدافعين المتاحين على ثلاثة ممرات أمام المرمى: جهة العرضية القريبة، الممر المركزي، والجهة البعيدة. يختار لاعبًا مختلفًا لكل ممر وفق أقرب تكلفة تمركزية مع تفضيل الدور الدفاعي، ويستخدم مخازن الدفعة 677 القابلة لإعادة الاستخدام.
- **منع التأثير الجانبي:** عند مواجهة خصم مستحوذ، يسمح المسار بتغطية العرضية الأرضية فقط حتى لا تُستبدل رقابة المهاجمين لمجرد أن الكرة بطيئة. أما تغطية الكرة المرتدة فتُفعّل فقط في فرع الكرة الحرة، حيث يطارد أقرب لاعب الكرة ويغطي الآخرون الممرات.
- **الملفات المعدلة:** `MatchRuntime.cs` و`FootballerAgent.cs`.
- **التحقق الساكن:** تمت مراجعة شروط العرضية الأرضية والكرة المرتدة، تمييز استدعاء الرقابة عن استدعاء الكرة الحرة، وتكليف لاعب واحد لكل ممر. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ لا ندّعي اختبارًا تشغيليًا.


## الدفعة 680 — ربط تصديات الحارس بتغطية الكرة المرتدة

- **الفجوة:** تغطية الكرات الحرة في الدفعة 679 كانت تسمح بسرعة أفقية حتى 9.5، بينما تصدي الحارس قد يبعد الكرة بسرعة أكبر، فتفلت بعض الكرات المرتدة القوية من توزيع المدافعين على ممرات المتابعة.
- **تسجيل التصدي:** إضافة سجل لآخر إبعاد ناجح من الحارس مع الفريق والتوقيت. يُسجل فقط عند تنفيذ مسار الإبعاد (AnimationEvent أو fallback)، ولا يُسجل عند الإمساك بالكرة.
- **نافذة التعرف:** `IsRecentGoalkeeperParryForTeam` تعتبر الإبعاد حديثًا لمدة 1.25 ثانية فقط، وتُعطّل أثناء توقف المباراة أو نهايتها.
- **توسيع التغطية:** يسمح مسار الكرة الحرة بقبول سرعة أفقية حتى 15.5 عندما تكون الكرة ناتجة عن إبعاد حديث من حارس الفريق المدافع؛ وتظل حدود السرعة الأصلية 9.5 للكرات الحرة العادية. شروط العمق والعرض وممرات التغطية في الدفعة 679 لم تتغير.
- **الملف المعدل:** `MatchRuntime.cs`.
- **التحقق الساكن:** تم التأكد من تسجيل الإبعاد في مساري AnimationEvent وfallback، وعدم تسجيل الإمساك، ومن حد النافذة الزمنية وشرط السرعة الموسع. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ لا ندّعي اختبارًا تشغيليًا.


## الدفعة 681 — اختيار مهاجم واحد لمتابعة تصدي الحارس

- **الفجوة:** بعد تسجيل إبعاد الحارس في الدفعة 680، كان المدافعون يغطون مناطقهم، لكن المهاجمين لم يكن لديهم تكليف موحد لمهاجمة نقطة الكرة المرتدة؛ فكان التحرك يعتمد على قرارات الاقتراب والدعم العامة.
- **اختيار المتابع:** إضافة `MatchRuntime.TryGetGoalkeeperReboundAttackTarget` لتحديد لاعب واحد من فريق المهاجمين (الفريق المقابل لحارس الإبعاد) لمتابعة الكرة خلال نافذة التصدي الحديثة.
- **توقع النقطة:** يُسقط التوقع على مستوى الملعب باستخدام سرعة الكرة الأفقية وزمن قصير متدرج، مع حدود لصلاحية الموضع والارتفاع والسرعة.
- **اختيار اللاعب:** تُقارن المسافة بين اللاعبين المؤهلين ونقطة المتابعة، مع أفضلية محدودة للمهاجمين ولاعبي الوسط الهجومي. يُحسم التعادل بمعرّف اللاعب، ويُستبعد الحارس والمطرود وغير النشط ومن يستعيد توازنه.
- **منع التزاحم:** لاعب واحد فقط يحصل على تكليف الهجوم على الارتداد، ويأخذ نقطة متابعة جانبية قليلًا عن مسار الكرة بدل الوقوف فوقها. بقية اللاعبين يحتفظون بمساراتهم الدفاعية/الداعمة، بما في ذلك تغطية الممرات التي أُضيفت في الدفعة 679.
- **الملفات المعدلة:** `MatchRuntime.cs` و`FootballerAgent.cs`.
- **التحقق الساكن:** تمت مراجعة ارتباط الاختيار بفريق الحارس المقابل، شروط أهلية اللاعب، حد المسافة، حسم التعادل، وأولوية فرع المتابعة داخل `MoveAI`. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ لا ندّعي اختبارًا تشغيليًا.


## الدفعة 682 — أولوية لمسة مهاجم الارتداد وتحسين قرار التسديدة الثانية

- **الفجوة:** اختيار متابع واحد في الدفعة 681 كان يوجّه حركة اللاعب نحو نقطة الارتداد المتوقعة، لكن قرار لمس الكرة داخل `TryAIPlayBall` ظل يشترط أن يكون اللاعب الأقرب إلى موضع الكرة اللحظي. قد يختلف ترتيب الأقرب للحظة عن اللاعب المختار لنقطة الارتداد، فيفقد المتابع أولوية اللمسة عند وصول الكرة.
- **توحيد الحركة واللمسة:** أصبح اللاعب الذي تعيده `TryGetGoalkeeperReboundAttackTarget` بصفته المتابع المختار مؤهلًا للمنافسة على اللمسة القريبة حتى لو كان زميل آخر أقرب بفارق لحظي؛ ويظل شرط قرب الكرة الفعلي (1.65م) قائمًا.
- **قرار التسديدة الثانية:** أضيف مسار قرار خاص بالارتداد الحديث. يسمح بالتسديد من مسافة تصل إلى 19م بدل عتبة التسديد المعتادة داخل 17م، بشرط أن يكون الممر خاليًا، والزاوية الجانبية ضمن 14م من محور الملعب، وضغط أقرب مدافع أكبر من 1.35م. لا يغيّر ذلك شروط التسديد العادي.
- **البدائل:** إذا لم تتحقق شروط التسديدة، تستمر قرارات التمرير والمراوغة المعتادة بدل إطلاق تسديدة إجبارية.
- **الملف المعدل:** `FootballerAgent.cs`.
- **التحقق الساكن:** تمت مراجعة أن أولوية اللمسة لا تلغي شرط قرب الكرة، وأن مسار التسديد الخاص لا يعمل إلا عند اختيار اللاعب لمتابعة ارتداد حديث، وأن شروط التسديد العادي بقيت منفصلة. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ لا ندّعي اختبارًا تشغيليًا.


## الدفعة 683 — تثبيت صاحب متابعة ارتداد الحارس وإعادة تقييم البديل

- **الفجوة:** كان `TryGetGoalkeeperReboundAttackTarget` يعيد ترتيب جميع المهاجمين مع كل استدعاء اعتمادًا على موضع الكرة المتغير. وبما أن `MoveAI` يستدعيه باستمرار، كان من الممكن أن يتبدل صاحب تكليف الارتداد بين لاعبين متقاربين أثناء نفس التصدي، رغم أن `nextAITouchTime` ينظم توقيت لمس الكرة ولا يثبت تكليف الحركة.
- **الإصلاح:** حفظ اللاعب المختار وارتباطه بفريقه ووقت إبعاد الحارس. يعاد تقييم الاختيار كل 0.22 ثانية، مع استمرار تحديث نقطة الارتداد المتوقعة في كل استدعاء.
- **منع التذبذب:** يحتفظ النظام باللاعب الحالي ما دام مؤهلًا وضمن 23 مترًا، ولا ينتقل إلى زميل آخر إلا إذا كان تقييم البديل أفضل بفارق لا يقل عن 2.25 متر في مقياس الاختيار. إذا أصبح اللاعب الحالي غير مؤهل أو خرج من النطاق، يُسمح باستبداله فورًا.
- **إعادة الضبط:** تسجيل إبعاد جديد من الحارس يمسح التكليف السابق ويجبر اختيارًا جديدًا للارتداد الجديد. لم تتغير شروط قرب الكرة أو أولوية اللمسة أو قواعد التسديد التي أضيفت في الدفعة 682.
- **الملف المعدل:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs`.
- **التحقق الساكن:** تمت مراجعة تخزين اللاعب المختار، وربط التخزين بفريق ووقت الإبعاد، وفترة إعادة التقييم، وهامش منع التبديل المتكرر، والاستبدال عند فقد الأهلية/الخروج من النطاق، وإعادة الضبط عند إبعاد جديد. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ لا ندّعي اختبارًا تشغيليًا.

## الدفعة 684 — إبطال تكليف متابعة الارتداد عند انتهاء صلاحية الكرة أو أهلية اللاعب

- **الفجوة:** كان المتابع المحفوظ من الدفعة 683 يُعتبر صالحًا اعتمادًا على نشاطه وانتمائه للمباراة، دون إعادة التأكد من وجوده داخل قائمة الفريق الحالية. كما أن خروج الكرة عن نطاق السرعة أو الارتفاع المقبول كان يعيد `false` دون مسح التكليف المحفوظ؛ ما قد يسمح بعودة تكليف قديم إذا تحركت الكرة مجددًا خلال نافذة الإبعاد نفسها.
- **الإصلاح:** يشترط الآن أن يظل المتابع المحفوظ عضوًا فعليًا في قائمة الفريق الحالية عبر `IsCurrentMatchRosterPlayer`. وأُضيف الشرط نفسه إلى فحص المرشحين قبل اختيار البديل.
- **إنهاء الفرصة:** عند خروج الكرة عن حدود السرعة أو الارتفاع التي تسمح بمتابعة الارتداد، يُمسح المتابع المحفوظ وتوقيت إعادة التقييم المرتبط به، بشرط تطابق الفريق وتوقيت الإبعاد الحاليين؛ فلا يؤثر ذلك على تكليف ارتداد آخر.
- **الحفاظ على السلوك السابق:** لم تتغير فترة إعادة التقييم البالغة 0.22 ثانية، أو هامش أفضلية البديل 2.25 متر، أو نقطة المتابعة الجانبية، أو أولوية اللمسة والتسديد في الدفعة 682.
- **الملف المعدل:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs`.
- **التحقق الساكن:** تمت مراجعة فحص عضوية القائمة للمتابع المحفوظ والمرشحين، ومسح التكليف عند خروج الكرة من نطاق المتابعة، وربط المسح بفريق وتوقيت الإبعاد الحاليين. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ لا ندّعي اختبارًا تشغيليًا.

## الدفعة 685 — استبعاد حالات التسلل من أولوية أقرب لاعب للكرة

- **الفجوة:** اختبار أقرب زميل كان يسمح للاعب المسجل كمرشح تسلل بأن يفوز بأولوية المنافسة على الكرة، أو أن يحجب زميلًا في موقف قانوني من الفوز بها.
- **الإصلاح:** يستبعد `IsNearestTeammate` اللاعب المطلوب إذا كان مرشح تسلل، كما يستبعد المرشحين الآخرين المتسللين عند مقارنة المسافات.
- **الأثر:** لا يتغير احتساب المسافة أو هامش التعادل للاعبين المؤهلين؛ التغيير يخص أهلية المنافسة فقط.
- **الملف المعدل:** `MatchRuntime.cs`.
- **التحقق الساكن:** فحص شرط التسلل على اللاعب المطلوب وكل منافسيه داخل اختبار الأقرب. لم يتم تشغيل Unity أو Compile أو Play Mode.

## الدفعة 686 — منع مرشح التسلل من التأثير على تقدير استحواذ الفريق

- **الفجوة:** `GetNearestTeamBallDistance` كان يحتسب اللاعب المتسلل ضمن أقرب لاعب للفريق، وقد يجعل ذلك الفريق يبدو مسيطرًا على الكرة أو يغير قرار الدعم والضغط رغم عدم أهلية هذا اللاعب للتدخل في اللعب.
- **الإصلاح:** استبعاد مرشحي التسلل من قياس أقرب لاعب للفريق، مع الحفاظ على شروط النشاط وصحة الفريق والتعافي الموجودة.
- **الأثر:** يتأثر تقدير القرب التكتيكي فقط؛ لا يتم حذف اللاعب من التشكيل أو من حسابات وجوده البدني.
- **الملف المعدل:** `FootballerAgent.cs`.
- **التحقق الساكن:** التأكد من شرط `match.IsOffsideCandidate(agent)` في قياس المسافة. لم يتم تشغيل Unity أو Compile أو Play Mode.

## الدفعة 687 — استبعاد المهاجم المتسلل من قرارات الضغط والاستحواذ التكتيكي

- **الفجوة:** فحص الخصم المتاح تكتيكيًا كان يستبعد اللاعب المصاب بالتعافي، لكنه قد يعتبر مهاجمًا متسللًا قريبًا من الكرة حاملًا قانونيًا لها؛ ما قد يوجه المدافع للضغط عليه.
- **الإصلاح:** استبعاد مرشح التسلل من `IsTacticallyAvailableOpponent`، وهي بوابة قرارات الضغط والاستحواذ والمراوغة التي تعتمد على خصم قادر قانونيًا على المنافسة.
- **الحفاظ على الحضور البدني:** التعليق يوضح أن الاستبعاد تكتيكي فقط؛ لا يغير فحوص التصادم أو خط الدفاع التي تحتاج إلى وجود اللاعب الفعلي.
- **الملف المعدل:** `FootballerAgent.cs`.
- **التحقق الساكن:** مراجعة بوابة التوفر التكتيكي وإضافة شرط التسلل. لم يتم تشغيل Unity أو Compile أو Play Mode.

## الدفعة 688 — منع اللاعب المتسلل من حجز دور استقبال العرضية الهوائية

- **الفجوة:** اختيار مستقبل العرضية الهوائية كان يستطيع توجيه لاعب مسجل كمرشح تسلل إلى نقطة الهبوط، رغم أن قرار لمس الكرة لديه سيُرفض لاحقًا بسبب التسلل.
- **الإصلاح:** رفض طلب استقبال الكرة الهوائية إذا كان اللاعب نفسه مرشح تسلل، بدل توجيهه إلى نقطة استقبال غير قانونية.
- **الملف المعدل:** `FootballerAgent.cs`.
- **التحقق الساكن:** التأكد من فحص حالة التسلل ضمن شروط أهلية طلب الاستقبال. لم يتم تشغيل Unity أو Compile أو Play Mode.

## الدفعة 689 — منع مرشحي التسلل من الفوز باعتراض التمريرات أو استقبال الكرات الهوائية

- **الفجوة:** مسارا اعتراض التمريرة واختيار مستقبل العرضية كانا يسمحان لمرشح تسلل آخر بالفوز بمقارنة الوصول، حتى لو لم يكن اللاعب الحالي متسللًا؛ كما أن اللاعب الحالي في مسار اعتراض التمريرة لم يكن يرفض تكليف الاعتراض عند تسجيله مرشح تسلل.
- **الإصلاح:** استبعاد مرشحي التسلل من قائمة المنافسين على استقبال العرضية، ورفض مسار اعتراض التمريرة للاعب الحالي إذا كان متسللًا. كما يظل فحص مرشحي التسلل في منافسة اعتراض التمريرة قائمًا.
- **الملفات المعدلة:** `FootballerAgent.cs`.
- **التحقق الساكن:** مراجعة شرط أهلية اللاعب الحالي والمرشحين في المسارين. لم يتم تشغيل Unity أو Compile أو Play Mode.


## الدفعة 690 — رفض احتساب الهدف دون حدود تصادم فعلية للكرة

- **الفجوة:** كان مستشعر المرمى يبدأ حساب حدود الكرة من مصادم الجسم الذي دخل المستشعر، ثم يستبدلها بحدود المصادمات الفيزيائية عند العثور عليها. إذا لم توجد أي مصادمات فعلية مؤهلة (مثل دخول مصادم مساعد/Trigger تابع لجسم الكرة)، كان الحساب قد يستمر باستخدام حدود المصادم الداخل، رغم أنه لا يمثل شكل الكرة الفيزيائي الكامل.
- **الإصلاح:** يبدأ الحساب دون حدود افتراضية، وبعد جمع المصادمات التابعة للـ Rigidbody المطابق للمباراة يشترط وجود مصادم واحد على الأقل مفعّل وغير Trigger وداخل التسلسل النشط. إذا لم تتوفر حدود فيزيائية موثوقة، يرفض المستشعر احتساب الهدف.
- **الحفاظ على القواعد:** لم تتغير شروط عبور خط المرمى بالكامل، أو حدود القائم والعارضة والأرض، أو اتجاه حركة الكرة، أو مطابقة Rigidbody مع كرة المباراة.
- **الملف المعدل:** `BeAlegend_Unity/Assets/Scripts/GoalTrigger.cs`.
- **التحقق الساكن:** تمت مراجعة مسار تجميع حدود المصادمات والتأكد من أن غياب أي حد فيزيائي صالح ينهي محاولة التسجيل قبل قراءة المركز والامتداد. لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 691 — حماية كاميرا البث من اتجاه نظر صفري

- **الفجوة:** `SetRestartView` يقبل نقطة تركيز وإزاحة من المستدعي. عند تساوي موضع الكاميرا الناتج مع نقطة النظر (مثل إزاحة صفرية أو إعداد كاميرا غير صالح)، كان `LateUpdate` يمرر متجه اتجاه صفريًا إلى `Quaternion.LookRotation`.
- **الإصلاح:** حساب اتجاه النظر والتحقق من أن مركباته محدودة وأن مربع طوله أكبر من حد صغير قبل إنشاء Quaternion. عند عدم صلاحية الاتجاه، تحتفظ الكاميرا بآخر دوران صالح بدل تمرير اتجاه صفري إلى Unity.
- **الحفاظ على السلوك:** لم تتغير نقطة التركيز أو إعدادات الارتفاع والإزاحة أو نعومة المتابعة؛ الدوران الطبيعي يستمر كما هو عندما يكون اتجاه النظر صالحًا.
- **الملف المعدل:** `BeAlegend_Unity/Assets/Scripts/BroadcastCamera.cs`.
- **التحقق الساكن:** مراجعة الحارس قبل `Quaternion.LookRotation` والتأكد من بقاء مسار الدوران المعتاد داخل شرط صلاحية الاتجاه. لم يتم تشغيل Unity Editor أو Compile أو Play Mode.


## الدفعة 692 — تثبيت اتجاه كاميرا البث عند المحاذاة الرأسية

- **الفجوة:** بعد حماية اتجاه النظر الصفري، بقيت حالة مختلفة: إذا كان اتجاه الكاميرا رأسيًا أو شبه رأسي، يصبح متجه `forward` موازيًا لمتجه `up` الثابت. `Quaternion.LookRotation` لا يستطيع بناء قاعدة دوران مستقرة من متجهين متوازيين، وقد يصدر تحذيرًا أو ينتج دورانًا غير موثوق.
- **الإصلاح:** التحقق أيضًا من أن مربع طول اتجاه النظر محدود، ثم تطبيع الاتجاه قبل بناء الدوران. عند اقتراب الاتجاه من المحور الرأسي، يستخدم النظام `Vector3.forward` كمتجه up بديلًا لتجنب التوازي.
- **نطاق التغيير:** يعالج محاذاة الاتجاه الرأسي فقط؛ فحص الاتجاه الصفري المضاف في الدفعة 691 ما زال قائمًا، ولا تتغير إعدادات الكاميرا أو نعومة المتابعة.
- **الملف المعدل:** `BeAlegend_Unity/Assets/Scripts/BroadcastCamera.cs`.
- **التحقق الساكن:** تمت مراجعة شرط صلاحية مربع الطول، والتطبيع، واختيار متجه up البديل قبل استدعاء `Quaternion.LookRotation`. لم يتم تشغيل Unity Editor أو Compile أو Play Mode.

## الدفعة 693 — إعادة اكتشاف Animator بعد استبداله في أثناء التشغيل

- **الفجوة:** كان `CacheContactFoot` يعتبر البحث مكتملًا بصورة دائمة عندما يصبح مرجع `cachedAnimator` مساويًا لـ`null`. إذا أُزيل Animator أو أُضيف Animator بديل لاحقًا داخل نفس جذر اللاعب، كان المسار يرجع مبكرًا ولا يعيد اكتشاف المكوّن الجديد؛ وبالتالي قد يستمر مرحّل Animation Events في استخدام مراجع عظام قديمة أو نقاط تماس احتياطية رغم وجود هيكل رسوم متحركة جديد.
- **الإصلاح:** لم يعد غياب Animator يُعامل كإصابة صالحة في الذاكرة المؤقتة. عند اكتمال البحث مع مرجع مفقود، يعيد المرحّل البحث عن Animator داخل الجذر النشط؛ وإذا لم يوجد بعد، يتوقف دون مسح نتائج البحث العظمي الحالية أو إجراء مسح كامل متكرر. عند العثور على Animator بديل، يكمل مسار إعادة بناء مراجع القدمين والتحقق من Avatar.
- **الحفاظ على الأداء والسلوك:** يظل مسار Animator الموجود وAvatar غير المتغير سريعًا عبر العودة المبكرة؛ إعادة الاكتشاف تحدث فقط عندما يكون المرجع مفقودًا، ولا تتغير أسماء العظام المدعومة أو نقاط التماس أو توقيت Animation Events.
- **الملف المعدل:** `BeAlegend_Unity/Assets/Scripts/FootballerAnimationEventRelay.cs`.
- **التحقق الساكن:** مراجعة انتقالات cache hit ومرجع Animator المفقود وظهور Animator بديل، والتأكد من أن إعادة المسح العظمي لا تحدث عند استمرار غياب Animator. لم يتم تشغيل Unity Editor أو Compile أو Play Mode.

## الدفعة 694 — استعادة مشغّل الأنيميشن بعد استبدال Animator

- **الفجوة:** كان `FootballerAnimationDriver` يحتفظ بمرجع Animator الذي اكتشفه في `Awake`. إذا دُمّر هذا المكوّن أثناء استبدال مجسم اللاعب أو هيكله، كان `IsAnimatorReady` يرجع دائمًا عند المرجع المفقود، فلا يعيد اكتشاف Animator البديل؛ وبالتالي تتوقف تحديثات الحركة وتشغيل أفعال الأنيميشن من هذا المشغّل.
- **الإصلاح:** عند فقد المرجع، يحاول المشغّل إعادة اكتشاف Animator على كائن اللاعب ثم داخل الأبناء، ويعيد بناء ذاكرة معاملات Animator عند العثور عليه. إذا لم يوجد بديل، يمسح حالة المعاملات القديمة ويؤجل المحاولة التالية نصف ثانية باستخدام الوقت غير المتأثر بإيقاف المحاكاة.
- **الحفاظ على الأداء والسلوك:** لا يحدث البحث الإضافي إلا عند فقد المرجع، وليس في كل إطار؛ ومسار Animator السليم يواصل استخدام فحص تغيّر Controller الحالي دون تغيير.
- **الملف المعدل:** `BeAlegend_Unity/Assets/Scripts/FootballerAnimationDriver.cs`.
- **التحقق الساكن:** مراجعة فقد Animator، غياب البديل، إعادة اكتشافه، وإعادة بناء المعاملات. لم يتم تشغيل Unity Editor أو Compile أو Play Mode.

## الدفعة 695 — تصفير سجل تصديات الحارس عند تهيئة مباراة جديدة

- **الفجوة:** كانت تهيئة `MatchRuntime` لمباراة جديدة تصفّر سجل اللمسة والبطاقات وحالة المباراة، لكنها لا تصفّر `lastGoalkeeperParryAt` ولا هوية الفريق صاحب آخر تصدٍ ولا مرجع المهاجم المكلّف بمتابعة الارتداد وموعد إعادة تقييمه. عند إعادة استخدام كائن المباراة، قد تبقى نافذة تصدٍ حديثة أو تكليف متابعة من المباراة السابقة، خصوصًا إذا بدأت المباراة الجديدة قبل انتهاء نافذة الـ1.25 ثانية.
- **الإصلاح:** تصفير توقيت آخر تصدٍ إلى `-10f`، وإعادة هوية الفريق إلى القيمة الافتراضية، ومسح مرجع متابع الارتداد وبيانات فريقه وتوقيت التصدي المرتبط به، وإعادة موعد التقييم إلى الصفر ضمن تهيئة المباراة الجديدة.
- **الحفاظ على السلوك:** التغيير محصور في مسار تهيئة مباراة جديدة؛ تسجيل التصديات وتوزيع متابعة الارتداد أثناء المباراة لم يتغيرا.
- **الملف المعدل:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs`.
- **التحقق الساكن:** تمت مراجعة موضع التصفير داخل مسار التهيئة بعد تنظيف حالة المباراة السابقة وقبل ربط قوائم اللاعبين والكرة الجديدة، والتحقق من أن كل حقول سجل التصدي ومتابع الارتداد يعاد ضبطها. لم يتم تشغيل Unity Editor أو Compile أو Play Mode.

## الدفعة 696 — رفض ملفات حفظ المسيرة الناقصة قبل استعادة النسخة الاحتياطية

- **الفجوة:** كان TryParseSave يتحقق من وجود أقواس JSON الخارجية فقط قبل تمرير النص إلى JsonUtility.FromJson. كائن مثل `{}` أو ملف يحتوي بعض الحقول فقط قد ينتج كائن CareerSaveData افتراضيًا غير فارغ، فيُعامل على أنه حفظ صالح ويمنع استعادة النسخة الاحتياطية السليمة.
- **الإصلاح:** إضافة تحقق بنيوي من وجود أسماء حقول بيانات المسيرة الاثني عشر المطلوبة قبل قبول الملف. أي كائن ناقص يُرفض كملف غير صالح، فيستمر مسار الاستعادة إلى النسخة الاحتياطية دون الكتابة فوقها. ويبحث التحقق عن أسماء الحقول كرموز مفاتيح JSON مقتبسة، لا كنصوص فرعية عابرة.
- **اختبار الانحدار:** توسيع AuditCareerSaveRecovery في اختبار التكامل داخل المحرر بحالة JSON فارغة ذات أقواس صحيحة (`{}`) مع نسخة احتياطية سليمة، والتحقق من استعادة المستوى وعدد المشاركات منها.
- **الحفاظ على التوافق:** لم تتغير أسماء مفاتيح PlayerPrefs أو صيغة الحفظ الحالية أو سياسة تدوير النسخة الاحتياطية؛ الحفظ الكامل الذي تنتجه JsonUtility.ToJson يظل مقبولًا.
- **الملفات المعدلة:** `BeAlegend_Unity/Assets/Scripts/CareerProgression.cs` و`BeAlegend_Unity/Assets/Editor/BeALegendPlayModeIntegrationTests.cs`.
- **التحقق الساكن:** مراجعة بوابة الحقول المطلوبة ومسار fallback إلى النسخة الاحتياطية، ومراجعة حالة الاختبار الجديدة واستعادة مفاتيح PlayerPrefs وحالة الذاكرة المؤقتة في كتلة finally. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ اختبار الانحدار أُضيف ولم يُنفذ.

## الدفعة 697 — منع تدخلات الذكاء الاصطناعي من زيادة إحصائية تدخلات مسيرة اللاعب

- **الفجوة:** مسار التوافق الاحتياطي للتدخل الانزلاقي في MatchRuntime كان يستدعي CareerProgression.RegisterSuccessfulTackle عند كل تدخل ناجح، دون التحقق من هوية اللاعب المنفذ. هذا المسار يعمل عندما لا يتوفر Relay لحدث ملامسة القدم، ويمكن أن ينفذ تدخلًا للاعب AI، فيضيف تدخلًا إلى إحصائيات مسيرة المستخدم ويمنحه خبرة دون أن يكون اللاعب البشري هو المنفذ.
- **الإصلاح:** قُيّد التسجيل في مسار التوافق بشرط وجود FootballerAgent صالح وأن يكون من فريق HOME وأن يكون هو اللاعب الخاضع للتحكم اليدوي (IsControlled)، بما يطابق بوابة الملكية الموجودة بالفعل في مسار حدث الملامسة الأساسي.
- **النطاق:** نتيجة التدخل الفيزيائية وتسجيل لمسة الكرة وسلوك الخصم لم تتغير؛ التعديل يمنع فقط احتساب إحصائية المسيرة للاعب AI أو لاعب غير خاضع للتحكم.
- **الملف المعدل:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs`.
- **التحقق:** قورِن مسارا التدخل الاحتياطي والحدثي مباشرة، وتأكد أن شرط الملكية اليدوية مطبق في كليهما. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ يلزم اختبار ميداني بتدخل AI ناجح في مسار التوافق والتأكد من عدم زيادة عداد المستخدم، ثم تكرار ذلك باللاعب البشري والتأكد من زيادة العداد مرة واحدة.

## الدفعة 698 — قصر إحصائية المراوغة على اللاعب البشري الحالي

- **الفجوة:** مسار اللمسة الناجحة للمراوغة كان يثق بعلامة `registerCareerStat` القادمة من مستدعي الإجراء أو من حدث الأنيميشن، ويسجل المراوغة دون إعادة التحقق من هوية المنفذ. مسار AI المعتاد يمرر `false` بالفعل، لكن واجهة التنفيذ عامة، وقد يصلها طلب بعلامة التسجيل مفعلة من لاعب غير خاضع للتحكم، أو يصل حدث متأخر بعد تغير مالك التحكم.
- **الإصلاح:** عند نقطة النجاح النهائية في `ApplyDribbleTouch`، لا تسجل المسيرة المراوغة إلا إذا كانت العلامة مفعلة وكان المنفذ من فريق HOME وهو اللاعب الذي تؤكده `IsControlled(source)` حاليًا.
- **الحفاظ على اللعب:** لا يُرفض التلامس الفيزيائي لمجرد أن اللاعب AI أو غير مختار؛ يظل تنفيذ المراوغة كما هو، ويُمنع فقط إسناد إحصائية المسيرة إلى المستخدم في غياب ملكية التحكم.
- **الملف المعدل:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs`.
- **التحقق الساكن:** تمت مراجعة مسار اللمسة الفورية ومسار AnimationEvent ومسار fallback، والتأكد من وجود بوابة الملكية عند نقطة تسجيل الإحصائية بعد نجاح اللمسة. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ يلزم اختبار ميداني لطلب مراوغة من AI مع علامة التسجيل مفعلة، ثم طلب من اللاعب البشري، والتأكد من أن العداد لا يزيد في الحالة الأولى ويزيد مرة واحدة في الثانية.

## الدفعة 699 — إعادة التحقق من ملكية إحصائيات التسديد والتمرير عند ملامسة الكرة

- **الفجوة:** `PlayBallContactAction` يقبل علامة `registerCareerStat` من المستدعي، وكانت العلامة تنتقل إلى مسار اللمسة الفورية أو تُخزن مع طلب AnimationEvent دون فرض أن المنفذ هو لاعب HOME المختار حاليًا. كذلك يمكن أن يتغير اللاعب المختار بعد بدء الأنيميشن وقبل ملامسة القدم للكرة؛ فحص صلاحية صاحب الحدث كان يتحقق من وجوده في قائمة المباراة، لكنه لا يعيد التحقق من ملكية التحكم قبل إحصائية المسيرة.
- **الإصلاح الأول:** بعد التحقق من صلاحية المنفذ، تُقيّد علامة التسجيل في `PlayBallContactAction` بشرط أن يكون اللاعب من HOME وأن تؤكد `IsControlled(source)` أنه المختار حاليًا. يحمي ذلك مسار التنفيذ الفوري ومسار الأنيميشن من علامة تسجيل ممررة خطأ من AI.
- **الإصلاح الثاني:** عند حل AnimationEvent الفعلي، يعاد فحص ملكية التحكم قبل تمرير علامة التسجيل إلى `ApplyBallImpulse`. إذا تبدل اللاعب المختار أثناء انتظار الأنيميشن، تظل لمسة الكرة ممكنة وفق شروطها المعتادة، لكن لا تُنسب إحصائية التسديد أو التمرير إلى المسيرة.
- **الحفاظ على اللعب:** لم يتغير توقيت اللمسة أو قوة الكرة أو تحقق التسلل أو شروط صحة التلامس. الحماية تخص تسجيل إحصائية المسيرة فقط.
- **الملف المعدل:** `BeAlegend_Unity/Assets/Scripts/MatchRuntime.cs`.
- **التحقق الساكن:** تمت مراجعة مسار التنفيذ الفوري ومسار AnimationEvent، والتأكد من وجود فحص ملكية عند قبول الطلب وفحص ثانٍ عند لحظة التلامس. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ يلزم اختبار تمريرة/تسديدة من اللاعب البشري، وطلب بعلامة تسجيل مفعلة من AI، ثم تبديل اللاعب أثناء انتظار AnimationEvent، للتحقق من عدم احتساب أي إحصائية في الحالتين غير المملوكتين.

## الدفعة 700 — التحقق من حقول الحفظ كخصائص JSON فعلية

- **الفجوة:** فحص اكتمال الحفظ في `HasRequiredSaveFields` كان يبحث عن أسماء الحقول كسلاسل نصية داخل الملف كله. يمكن أن تظهر هذه الأسماء داخل قيمة نصية مثل `note` دون وجود خصائص الحفظ الفعلية، فيُقبل الملف الأساسي غير المكتمل وتُتجاوز استعادة النسخة الاحتياطية.
- **الإصلاح:** أصبح الفحص يقرأ أسماء خصائص الكائن الجذر فقط، ويتعامل مع علامات الاقتباس المهروبة والقيم النصية والكائنات والمصفوفات المتداخلة حتى لا تُحسب الفواصل أو أسماء الحقول داخل القيم على أنها خصائص شقيقة. ويظل `JsonUtility` مسؤولًا عن فك ترميز نموذج الحفظ بعد اجتياز فحص البنية.
- **اختبار انحدار مضاف:** `AuditCareerSaveRecovery` يضع أسماء الحقول الاثني عشر داخل قيمة نصية واحدة في الملف الأساسي، ثم يتحقق من رفضه واستعادة النسخة الاحتياطية الصحيحة.
- **الملفات المعدلة:**
  - `BeAlegend_Unity/Assets/Scripts/CareerProgression.cs`
  - `BeAlegend_Unity/Assets/Editor/BeALegendPlayModeIntegrationTests.cs`
- **حدود التحقق:** تمت مراجعة الكود والاختبار المضافين ساكنًا فقط. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ لذلك يظل تشغيل اختبار استعادة الحفظ مطلوبًا داخل Unity.



## الدفعة 701 — قفل إعدادات ما قبل المباراة بعد صافرة البداية

- **الفجوة:** كانت واجهة القائمة نفسها تُستخدم قبل المباراة وكقائمة إيقاف مؤقت. عند فتحها أثناء المباراة، ظلت أزرار تغيير الفريقين والتشكيل وإدارة التشكيلة قابلة للنقر؛ وهذا يسمح بتعديل هوية الفريق أو إعدادات التشكيل/الكابتن بعد بدء اللعب، رغم أن هذه الخيارات مخصصة للإعداد السابق للركلة الأولى.
- **الإصلاح:** عند الضغط على KICK OFF، تُعطّل أزرار تغيير HOME وAWAY، وأزرار تغيير التشكيل للطرفين، وزر إدارة التشكيلة، بالإضافة إلى تعطيل منزلق مدة المباراة الموجود بالفعل. تبقى إعدادات الصوت والكاميرا متاحة من القائمة عند الإيقاف المؤقت.
- **الحفاظ على السلوك:** لم يتغير بدء المحاكاة أو إيقافها أو استئنافها، ولم تتغير إمكانية تعديل الصوت والكاميرا أثناء الإيقاف المؤقت.
- **الملف المعدل:** `BeAlegend_Unity/Assets/Scripts/BeALegendBootstrap.cs`.
- **التحقق الساكن:** تأكدت من أن جميع أزرار إعداد الفريق والتشكيل وإدارة التشكيلة تُعطّل داخل مستمع KICK OFF قبل إخفاء القائمة، وأن إعدادات الصوت والكاميرا لا تُعطّل. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ يلزم اختبار واجهة الإيقاف المؤقت داخل Unity للتأكد بصريًا من عدم إمكان تغيير إعدادات ما قبل المباراة بعد البداية.


## الدفعة 702 — تأجيل حفظ منزلقات الإعدادات حتى انتهاء التعديل

- **الفجوة:** كانت دوال ضبط الصوت وارتفاع الكاميرا وإزاحة الكاميرا ومدة المباراة تستدعي `PlayerPrefs.Save()` مباشرة. واجهة Unity Slider تستدعي مستمع `onValueChanged` أثناء السحب، ولذلك كانت كل حركة صغيرة للمنزلق تنفذ كتابة حفظ متزامنة بدل الاكتفاء بتحديث القيمة المعلقة في الذاكرة.
- **الإصلاح:** أصبحت الدوال الأربع تحدّث قيمة PlayerPrefs وتعلّم وجود تغييرات معلقة دون تنفيذ حفظ القرص في كل تحديث. أضيفت `SavePendingChanges()` لتفريغ التغييرات مرة واحدة عند إغلاق لوحة الإعدادات، أو بدء المباراة، أو انتقال التطبيق إلى الخلفية، أو إغلاق التطبيق. إذا لم توجد تغييرات معلقة فلا تنفذ عملية حفظ إضافية.
- **اختبار الانحدار:** حدّث `AuditPlayerSettingsPersistence` لاستدعاء عملية التفريغ الصريحة بعد ضبط القيم، مع الإبقاء على فحوص القراءة والتنظيف واستعادة القيم السابقة.
- **الملفات المعدلة:** `BeALegendPlayerSettings.cs` و`BeALegendBootstrap.cs` و`BeALegendPlayModeIntegrationTests.cs`.
- **التحقق الساكن:** راجعت أن الدوال الأربع لم تعد تستدعي `PlayerPrefs.Save()` مباشرة، وأن التفريغ موجود عند إغلاق لوحة الإعدادات وKICK OFF وحدثي Pause/Quit، وأن اختبار الإعدادات يستدعي التفريغ. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ اختبار التكامل أُضيف/حُدّث ولم يُنفذ.


## الدفعة 703 — تجميع شبكتي المرميين في Mesh واحد

- **الفجوة:** كان `BuildGoalNets` ينشئ خيوط الشبكتين عبر 114 كائن `LineRenderer` منفصلًا (57 لكل مرمى). هذا يضيف عناصر كثيرة إلى هرم المشهد ومرسِمات مستقلة بدل الاستفادة من تجميع هندسة الملعب.
- **الإصلاح:** استبدال الخيوط المنفصلة بمقاطع رباعية صغيرة تُجمع في Mesh واحد مزدوج الوجهين، مع `MeshFilter` و`MeshRenderer` واحد باسم `Goal Nets Combined`. يُسجل الـMesh في `generatedMeshes` ليُحرر ضمن دورة التنظيف الموجودة، وحُذف مساعد إنشاء الخطوط القديم.
- **اختبار الانحدار:** توسيع `AuditStadiumAndPitchFoundation` ليتحقق من وجود Mesh صالح وRenderer مفعل لشبكتي المرميين، وعدم وجود أي `LineRenderer` منفصل داخل الملعب.
- **الملفات المعدلة:** `BeALegendStadiumPresentation.cs` و`BeALegendPlayModeIntegrationTests.cs`.
- **التحقق الساكن:** تأكدت من إزالة إنشاء خطوط الشبكة المنفردة، ومن إضافة Mesh إلى قائمة التنظيف، ومن وجود فحص التجميع. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ الاختبار أُضيف ولم يُنفذ.


## الدفعة 704 — إعادة استخدام خامات الأجسام التي ينشئها Bootstrap

- **الفجوة:** الدالة `Mat(Color)` في `BeALegendBootstrap` كانت تنشئ `Material` جديدة عند كل طلب حتى لو تكرر اللون نفسه. تُستدعى أثناء إنشاء الكرة واللاعبين وخطوط الملعب والمرمى والعناصر المحيطة؛ كما كانت بعض المسارات تسند الخامة عبر `.material` بدل `.sharedMaterial`، ما قد يسبب نسخًا مادية إضافية.
- **الإصلاح:** إضافة مخزن مشترك ثابت يربط اللون بالخامة المنشأة، وإرجاع الخامة الموجودة عند تكرار اللون. أُضيفت بدائل Shader متدرجة، وحُولت إسنادات خامات Bootstrap إلى `sharedMaterial` حتى تشترك الأجسام في المورد نفسه.
- **اختبار الانحدار:** إضافة `AuditBootstrapMaterialReuse` إلى مشغل Play Mode، ويستدعي مصنع الخامة مرتين للون نفسه ويتأكد من تطابق مرجع الخامتين.
- **الملفات المعدلة:** `BeALegendBootstrap.cs` و`BeALegendPlayModeIntegrationTests.cs`.
- **التحقق الساكن:** تأكدت من وجود مخزن اللون والخامة، ومن عدم بقاء إسنادات `.material = Mat(...)`، ومن تسجيل اختبار تطابق المراجع. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ الاختبار أُضيف ولم يُنفذ.


## الدفعة 705 — تحميل Prefab اللاعبين مرة واحدة عند بدء المباراة

- **الفجوة:** كان `MakeTeam` يستدعي `Resources.Load<GameObject>("Players/BeALegendPlayer")` داخل حلقة إنشاء 11 لاعبًا، وكان `MakeBenchTeam` يكرر الطلب داخل حلقة البدلاء. كل العناصر تستخدم نفس أصل اللاعب.
- **الإصلاح:** تحميل Prefab مرة واحدة في `BuildGame` إلى `cachedPlayerPrefab` قبل إنشاء الفريقين والبدلاء، ثم استخدام المرجع المحمّل في حلقات الإنشاء الأربع. يظل مسار الكبسولة الاحتياطي كما هو إذا لم يوجد Prefab.
- **اختبار الانحدار:** إضافة `AuditPlayerPrefabLoadCache` إلى مشغل Play Mode للتحقق من أن Bootstrap يحتفظ بمرجع الأصل نفسه الذي تحله Resources.
- **الملفات المعدلة:** `BeALegendBootstrap.cs` و`BeALegendPlayModeIntegrationTests.cs`.
- **التحقق الساكن:** يوجد استدعاء تحميل واحد في Bootstrap قبل بناء التشكيل، ولا يوجد تحميل داخل حلقتي الفريق والبدلاء. لم يتم تشغيل Unity Editor أو Compile أو Play Mode؛ الاختبار أُضيف ولم يُنفذ.
