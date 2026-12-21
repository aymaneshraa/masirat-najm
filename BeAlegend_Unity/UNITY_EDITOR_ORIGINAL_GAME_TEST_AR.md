# اختبار اللعبة الأصلية من Unity Editor

## لماذا توجد أداة Preview منفصلة؟

مضيف Android الموجود في `Assets/Scripts/OriginalGameWebViewHost.cs` يستخدم Android WebView الأصلي، ولذلك لا يعمل داخل Windows Unity Editor كما يعمل على الهاتف. Unity Editor لا يوفّر مكوّن WebView محليًا عامًا على Windows.

أداة الاختبار هذه تشغّل خادم HTTP محليًا على `127.0.0.1` من داخل Unity Editor، ثم تفتح صفحة اللعبة الأصلية في المتصفح الافتراضي. المتصفح يقرأ نفس ملفات المصدر المحفوظة في:

`Assets/StreamingAssets/OriginalGame/www`

هذا يختبر HTML وJavaScript وWebGL والموارد المحلية الفعلية، وليس مشهد الـUnity prototype.

## الخطوات

## Validate the original source before previewing

From Unity's top menu choose:

`Tools > Masiret Nagm > Validate Original Game Source`

This new command reads `Assets/StreamingAssets/OriginalGame/IMPORT_SOURCE_MANIFEST.json`, checks all imported files against their expected size and SHA-256 hash, and confirms that the original V143 entry page loads the Unity compatibility shim and original menu module. A successful result should report 297 of 297 imported files verified.

Then choose:

`Tools > Masiret Nagm > Preview Original Game in Browser`

This runs the original b143 HTML/JavaScript/WebGL game in the system browser using the same files bundled into the Android APK.

The `Unity prototype Animator parameters` audit is separate. It checks the optional native Unity prototype player's Animator Controller (22 player instances). It is not a test of the original b143 WebGL rig, which is implemented in the original JavaScript game source.


1. افتح Unity Hub.
2. أضف مجلد `BeAlegend_Unity` كمشروع.
3. استخدم Unity `6000.6.12f1`.
4. انتظر انتهاء Import وCompile.
5. من القائمة العلوية اختر:
   `Tools > Masiret Nagm > Preview Original Game in Browser`
6. سيفتح المتصفح الافتراضي على عنوان محلي `http://127.0.0.1:<port>/index.html`.
7. اختبر القائمة، المباراة السريعة، الكاميرا، التحكم، والحفظ. أبقِ Unity Editor مفتوحًا أثناء الاختبار حتى يظل الخادم المحلي يعمل.
8. لإيقاف الخادم اختر:
   `Tools > Masiret Nagm > Stop Original Game Preview`

## تفسير النتائج

- إذا ظهرت القائمة الأصلية وبدأت المباراة: مصدر اللعبة الأصلي يعمل على بيئة Chromium/Windows، وننتقل بعدها لاختبار Android WebView.
- إذا ظهرت صفحة فارغة أو خطأ: افتح أدوات المطور في المتصفح (F12)، وانسخ أول JavaScript error وأي طلب محلي يرجع 404.
- إذا لم تظهر قائمة Tools: راجع Unity Console؛ أداة Preview لم تُحمّل بسبب خطأ C# أو لم يكتمل Compile.

## حدود هذا الاختبار

- هذه المعاينة تفتح المتصفح خارج نافذة Game View، لكنها تُشغّل من قائمة Unity وتقرأ ملفات المشروع نفسها.
- اختبار المتصفح لا يثبت وحده نجاح Android WebView أو Android JNI أو صلاحية APK.
- خدمات Google Play Games وأي خدمة Cordova native غير موصولة هنا؛ طبقة التوافق المحلية لا تدّعي تسجيل دخول Google Play.
- لا يتم تعديل أو استبدال ملفات محرك المباراة الأصلية أثناء هذا الاختبار.

## Windows source validation note

Some Windows Git configurations convert text files from LF to CRLF on checkout. The original import manifest stores canonical LF byte counts and SHA-256 hashes. The Unity source validator therefore accepts a text file only when converting its CRLF/lone-CR line endings back to LF reproduces both the exact manifest byte count and SHA-256 hash. It does not relax validation for binary files or for other content changes.

The Unity project now includes `BeAlegend_Unity/.gitattributes` to keep text source files under `Assets/StreamingAssets/OriginalGame` in LF form on future checkouts. Binary media, meshes, images and font assets are deliberately excluded from line-ending conversion.

A browser may cancel requests it no longer needs while loading or navigating. Such client disconnects are logged as informational preview messages; missing files, unsafe paths, and unexpected server errors remain visible as warnings/errors.
