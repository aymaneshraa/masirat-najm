/* (v361–v362) طلب عمر: أحداث المسيرة + الجريدة + هتافات الجمهور + البيع والشكاوى بإعلان + صفحة «ادعم تطوير اللعبة».
   v362: تأثير الأحداث بقى حقيقي (مش رقم بيتغير وخلاص):
   - الجمهور (c.fans): بيدّيك دخل أسبوعي من صورتك وتيشيرتاتك لو فوق 50، وبيغيّر قيمتك السوقية ±10%، ولو تحت 35 بيصفّر عليك من أول فرصة تضيع.
   - العقاب بالدكة (c.punish، نفس آلية المدرب الموجودة): الخناقة، الجدال مع المدرب، والإضراب ممكن يقعدوك دكة فعلاً.
   - اللياقة (c.energy) بتنزل من السهر والتصوير وبتأثر على الماتش الجاي.
   - إيقاف القيد: الفريق الموقوف قيده قوته بتقل 2 في الدوري الموسم ده (مايقدرش يدعّم) — لو ناديك، ماتشاتك بتبقى أصعب.
   - كسب شكوى المستحقات: الفيفا بيديك حق فسخ العقد وبييجيلك عرض انتقال مجاني (من غير موافقة النادي).
   - شارة الكابتن: +10% من المرتب كل ماتش لمدة 6 ماتشات. السكوت على شائعة الانتقال أو دفع نسبة الوكيل: عرض انتقال حقيقي ممكن ييجي.
   - بعد كل اختيار بيظهر بالظبط إيه اللي اتغير (فلوس، ثقة المدرب، الجمهور، المتابعين، اللياقة).
   اللغة: كل النصوص بالعربي في الحفظ، والترجمة الإنجليزي بتتعمل وقت العرض من جدول TX تحت (قاموس + قوالب I18N). */
(function(){'use strict';
const $=id=>document.getElementById(id);
const CL=(v,a,b)=>Math.max(a,Math.min(b,v));
const PK=a=>a[Math.floor(Math.random()*a.length)];
const ES=s=>String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const M$=n=>typeof money==='function'?money(n):'$'+Math.round(n);
const TS=t=>{try{toast(t);}catch(e){}};
const SV=()=>{try{store();}catch(e){}};
const EN=()=>{try{return!!(window.I18N&&I18N.en);}catch(e){return false;}};
function E(c){if(!c.ev)c.ev={};const v=c.ev;if(!v.q)v.q=[];if(!v.seen)v.seen={};if(!v.sup)v.sup={n:0,sum:0};if(v.cd==null)v.cd=0;if(v.wdCd==null)v.wdCd=0;return v;}
const W=c=>Math.max(100,(c.contract&&c.contract.wage)||700);
const LN=c=>{try{return lastName(c.name);}catch(e){return c.name;}};
const CLUB=c=>(c.club&&c.club.name)||'النادي';

/* ---------- النصوص: [عربي, إنجليزي] — {1} {2} {3} أماكن الأسماء/الأرقام ---------- */
const TX={
 adLoad:['بيحمّل الإعلان…','Loading ad…'],adCancel:['لازم تكمّل الإعلان للآخر','You need to watch the ad to the end'],adNa:['مفيش إعلان متاح دلوقتي — جرّب كمان شوية','No ad available right now. Try again in a bit'],
 season:['الموسم {1}','Season {1}'],seasonMd:['الموسم {1} · الجولة {2}','Season {1} · Matchday {2}'],breaking:['خبر عاجل','Breaking'],
 dMoney:['💰 {1}','💰 {1}'],dCoach:['ثقة المدرب {1}','Coach trust {1}'],dFans:['الجمهور {1}','Fans {1}'],dFol:['المتابعين {1}','Followers {1}'],dEn:['اللياقة {1}','Fitness {1}'],dBench:['🪑 هتبدأ على الدكة','🪑 You will start on the bench'],
 ad_t:['عرض إعلان تجاري','Commercial deal'],ad_b:['شركة مشروبات رياضية عايزاك وش إعلانها الجديد. التصوير يوم كامل قبل الماتش الجاي.','A sports drink brand wants you as the face of its new campaign. The shoot takes a full day before the next match.'],
 ad_y:['وافق (مرتب أسبوعين)','Accept (two weeks of wages)'],ad_n:['ارفض وركّز في الكورة','Decline and focus on football'],
 ad_r1:['قبضت — بس المدرب مش مبسوط إنك ضيعت يوم تمرين','Paid. But the coach is not happy you missed a training day'],ad_r2:['المدرب عجبه تركيزك','The coach liked your focus'],
 ad_h:['{1} وجه إعلاني جديد','{1} lands a new ad campaign'],ad_hb:['تعاقدت شركة مشروبات رياضية مع {1} لبطولة حملتها الإعلانية الجديدة، وسط أنباء عن مقابل مادي مجزي.','A sports drink brand has signed {1} as the star of its new campaign, reportedly for a handsome fee.'],
 tv_t:['برنامج رياضي عايز يستضيفك','A sports show wants you as a guest'],tv_b:['أشهر برنامج رياضي في البلد عايزك ضيف الحلقة الجاية على الهوا. الحلقة متأخرة بالليل.','The country\'s biggest sports show wants you live on the next episode. It airs late at night.'],
 tv_y:['روح البرنامج','Go on the show'],tv_n:['اعتذر بأدب','Politely decline'],tv_r1:['الحلقة كسرت الدنيا — بس سهرت','The episode was a hit. But you stayed up late'],tv_r2:['اعتذرت… ولا حد زعل','You declined. No hard feelings'],
 tv_h:['{1} على الهوا: «هدفي الكرة الذهبية»','{1} live on air: "My goal is the Ballon d\'Or"'],tv_hb:['في لقاء تلفزيوني مطوّل تكلم {1} عن طموحاته وعن علاقته بجمهور {2}.','In a long TV interview {1} spoke about his ambitions and his bond with the {2} fans.'],
 fi_t:['خناقة في التمرين','Training ground fight'],fi_b:['زميلك في الفريق دخل عليك بعنف في التقسيمة وحصل شد وجذب قدام المدرب.','A teammate went in hard on you in a training game and it turned into a shoving match in front of the coach.'],
 fi_y:['اعتذر واقفل الموضوع','Apologise and move on'],fi_n:['ردّ عليه بنفس الطريقة','Give it back to him'],fi_r1:['المدرب قدّر هدوءك','The coach appreciated your calm'],fi_r2:['غرامة من الإدارة والمدرب زعلان','A club fine, and the coach is angry'],
 fi_h:['مشادة في مران {1} والإدارة تعاقب {2}','Bust-up at {1} training, club punishes {2}'],fi_hb:['شهد مران الفريق مشادة بين {1} وأحد زملائه، والإدارة قررت خصم {2} من اللاعب.','Training saw a bust-up between {1} and a teammate, and the club fined the player {2}.'],
 ho_t:['زيارة مستشفى أطفال','Children\'s hospital visit'],ho_b:['جمعية خيرية بتطلب منك تزور مستشفى أطفال وتوزع هدايا.','A charity asks you to visit a children\'s hospital and hand out gifts.'],
 ho_y:['روح وادفع الهدايا من جيبك','Go and pay for the gifts yourself'],ho_n:['ابعت تيشيرت موقّع بس','Just send a signed shirt'],ho_r1:['الجمهور حبك أكتر','The fans love you even more'],ho_r2:['لفتة لطيفة','A nice gesture'],
 ho_h:['لفتة إنسانية من {1}','A touching gesture from {1}'],ho_hb:['زار {1} مستشفى الأطفال ووزع الهدايا على المرضى في زيارة خطفت قلوب الجماهير.','{1} visited the children\'s hospital and handed out gifts, winning the fans\' hearts.'],
 ru_t:['شائعة انتقال','Transfer rumour'],ru_b:['جريدة كتبت إنك اتفقت مع نادي تاني وهتمشي في الصيف. الصحفيين مستنيين ردك.','A paper claims you have agreed to join another club in the summer. Reporters want your answer.'],
 ru_y:['انفي وقول إنك مبسوط هنا','Deny it and say you are happy here'],ru_n:['اسكت وسيب الكلام يكبر','Stay silent and let it grow'],ru_r1:['الإدارة والجمهور مرتاحين','The club and the fans are reassured'],ru_r2:['اسمك في كل حتة… والأندية بدأت تسأل عليك','Your name is everywhere… and clubs are asking about you'],
 ru_h1:['{1} ينفي: «مستمر مع {2}»','{1} denies it: "I am staying at {2}"'],ru_hb1:['نفى {1} كل ما تردد عن رحيله، مؤكداً تركيزه الكامل مع فريقه.','{1} denied all talk of leaving and said he is fully focused on his team.'],
 ru_h2:['صمت {1} يشعل شائعات رحيله','{1}\'s silence fuels exit rumours'],ru_hb2:['لم يرد {1} على أنباء رحيله، وهو ما فتح باب التكهنات حول مستقبله.','{1} did not respond to reports of his exit, opening the door to speculation about his future.'],
 cr_t:['ناقد بيهاجمك','A pundit attacks you'],cr_b:['ناقد رياضي معروف قال في التلفزيون إن مستواك «أقل من قيمة {1}».','A well-known pundit said on TV that your level is "below what {1} deserves".'],
 cr_y:['ردّ عليه على السوشيال','Reply on social media'],cr_n:['خليك ساكت وردّ في الملعب','Stay quiet and answer on the pitch'],cr_r1:['الموضوع ولّع على السوشيال','Social media is on fire'],cr_r2:['المدرب عجبه ردك الهادي','The coach liked your calm answer'],
 cr_h:['{1} يرد على منتقديه','{1} hits back at his critics'],cr_hb:['دخل {1} في سجال مع ناقد رياضي عبر حساباته، وانقسم الجمهور بين مؤيد ومعارض.','{1} got into a row with a pundit online, and the fans are split.'],
 po_t:['المدرب عايزك في مركز تاني','The coach wants you in a new position'],po_b:['المدرب بيفكر يجربك في مركز مختلف الماتش الجاي عشان ظروف الفريق.','The coach is thinking of trying you in a different position next match because of the squad situation.'],
 po_y:['موافق — مصلحة الفريق','Sure, the team comes first'],po_n:['قوله إنك بتحب مركزك','Tell him you prefer your position'],po_r1:['المدرب شايفك لاعب فريق','The coach sees you as a team player'],po_r2:['المدرب احترم رأيك… على مضض','The coach respected your view… reluctantly'],
 bd_t:['عيد ميلاد زميلك','Teammate\'s birthday'],bd_b:['زميلك عامل حفلة كبيرة بالليل، والماتش الجاي بعد بكرة.','A teammate is throwing a big party tonight, and the next match is the day after tomorrow.'],
 bd_y:['روح ساعة وارجع بدري','Go for an hour and leave early'],bd_n:['ارتاح في البيت','Rest at home'],bd_r1:['قضيت وقت حلو — بس اللياقة نزلت شوية','Good night out, but your fitness dropped a little'],bd_r2:['ارتحت — لياقتك أحسن','You rested. Your fitness is better'],
 hm_t:['نادي حيّك القديم','Your old neighbourhood club'],hm_b:['النادي اللي اتربيت فيه محتاج تبرع عشان يجدد الملعب.','The club where you grew up needs a donation to renovate its pitch.'],
 hm_y:['اتبرع بمرتب أسبوع','Donate a week\'s wages'],hm_n:['ابعت كور وتيشيرتات','Send balls and shirts'],hm_r1:['ابن الحتة الأصيل','A true local hero'],hm_r2:['الولاد فرحوا','The kids are happy'],
 hm_h:['{1} لا ينسى بدايته','{1} never forgets his roots'],hm_hb:['تبرع {1} بمبلغ {2} لتجديد ملعب النادي الذي بدأ فيه مشواره.','{1} donated {2} to renovate the pitch of the club where his journey began.'],
 gm_t:['لعبة فيديو عايزة صورتك','A video game wants your face'],gm_b:['شركة ألعاب عايزة تحطك على غلاف النسخة المحلية من لعبتها.','A game studio wants you on the cover of the local edition of its game.'],
 gm_y:['وافق على الغلاف','Accept the cover'],gm_n:['ارفض الغلاف','Turn down the cover'],gm_r1:['قبضت وصورتك في كل محل ألعاب','Paid, and your face is in every game shop'],gm_r2:['رفضت العرض','You turned it down'],
 gm_h:['{1} على غلاف لعبة فيديو','{1} on a video game cover'],gm_hb:['اختارت شركة ألعاب {1} ليكون وجه النسخة المحلية من لعبتها الجديدة.','A game studio picked {1} as the face of the local edition of its new game.'],
 ag_t:['وكيلك عايز نسبة أكبر','Your agent wants a bigger cut'],ag_b:['وكيل أعمالك بيطلب يزوّد نسبته، ووعدك يجيبلك عرض انتقال قريب لو وافقت.','Your agent wants a bigger percentage, and promises to bring you a transfer offer soon if you agree.'],
 ag_y:['ادفعله (مرتب أسبوع)','Pay him (a week\'s wages)'],ag_n:['ارفض طلب الوكيل','Refuse your agent'],ag_r1:['الوكيل هيدوّرلك على عرض','Your agent is now hunting for an offer'],ag_r2:['الوكيل زعلان… بس فلوسك في جيبك','Your agent is upset… but you kept your money'],
 ag_h:['خلاف بين {1} ووكيل أعماله','Rift between {1} and his agent'],ag_hb:['تشهد العلاقة بين {1} ووكيله توتراً بسبب الخلاف على النسب المالية.','Relations between {1} and his agent are tense over money.'],
 so_t:['حملة على السوشيال','Social media backlash'],so_b:['بعد آخر نتيجة، هاشتاج ضدك بقى تريند.','After the last result, a hashtag against you is trending.'],
 so_y:['اكتب اعتذار للجمهور','Post an apology to the fans'],so_n:['اقفل التعليقات','Turn off comments'],so_r1:['الجمهور قدّر اعتذارك','The fans appreciated your apology'],so_r2:['خسرت شوية متابعين بس ارتحت','You lost some followers but found some peace'],
 am_t:['سفير لمنظمة خيرية','Charity ambassador'],am_b:['منظمة عالمية لرعاية الأطفال عايزاك سفير ليها.','A global children\'s charity wants you as its ambassador.'],
 am_y:['وافق تبقى سفير','Accept the role'],am_n:['اعتذر لضيق الوقت','Decline, no time'],am_r1:['شرف كبير','A great honour'],am_r2:['اعتذرت','You declined'],
 am_h:['{1} سفيراً للنوايا الحسنة','{1} named goodwill ambassador'],am_hb:['اختارت منظمة دولية لرعاية الأطفال {1} سفيراً لها.','An international children\'s charity has named {1} its ambassador.'],
 la_t:['اتأخرت على التمرين','Late for training'],la_b:['الطريق كان واقف واتأخرت نص ساعة على التمرين.','Traffic was terrible and you were half an hour late for training.'],
 la_y:['اعتذر وادفع الغرامة','Apologise and pay the fine'],la_n:['جادل المدرب','Argue with the coach'],la_r1:['دفعت الغرامة — والمدرب قدّر إنك ماجادلتش','You paid the fine, and the coach appreciated you did not argue'],la_r2:['المدرب مش ناسيها','The coach will not forget this'],
 ca_t:['شارة القيادة','The captain\'s armband'],ca_b:['الكابتن مصاب والمدرب عايزك تلبس الشارة لحد ما يرجع (6 ماتشات، و+10% من المرتب كل ماتش).','The captain is injured and the coach wants you to wear the armband until he is back (6 matches, +10% of your wage each match).'],
 ca_y:['اقبل الشارة','Accept the armband'],ca_n:['اعتذر — ركّز في لعبك','Decline, focus on your game'],ca_r1:['إنت الكابتن!','You are the captain!'],ca_r2:['المدرب فهمك','The coach understood'],
 ca_h:['{1} كابتن {2}','{1} named {2} captain'],ca_hb:['قرر الجهاز الفني منح شارة القيادة لـ{1} خلال غياب القائد.','The coaching staff has handed the armband to {1} while the captain is out.'],
 vi_h:['فيديو مهارة لـ{1} يكتسح السوشيال','{1}\'s skill video goes viral'],vi_hb:['انتشر فيديو لمهارة من {1} في التمرين وحصد ملايين المشاهدات.','A training skill video of {1} spread fast and got millions of views.'],vi_r:['فيديو ليك انتشر — متابعين جداد!','Your video went viral. New followers!'],
 ta_h:['مشجع يرسم اسم {1} تاتو على دراعه','Fan gets {1} tattooed on his arm'],ta_hb:['في لفتة غريبة، رسم أحد مشجعي {1} اسم {2} وشماً على ذراعه.','In an odd tribute, a {1} fan had {2}\'s name tattooed on his arm.'],ta_r:['مشجع عمل تاتو باسمك 😅','A fan got your name tattooed 😅'],
 st_h:['نجم عالمي يتابع {1} على إنستجرام','World star follows {1} on Instagram'],st_hb:['لاحظ الجمهور أن أحد نجوم الكرة العالميين بدأ متابعة حساب {1}.','Fans noticed that a global football star started following {1}.'],st_r:['نجم عالمي بيتابعك!','A world star follows you!'],
 bo_h:['مكافأة استثنائية للاعبي {1}','Special bonus for {1} players'],bo_hb:['قرر رئيس النادي صرف مكافأة استثنائية للاعبين بعد سلسلة الانتصارات.','The club president paid the players a special bonus after the winning run.'],bo_r:['مكافأة من رئيس النادي','A bonus from the club president'],
 oc_h:['ناديك الأول يكرّم {1}','Boyhood club honours {1}'],oc_hb:['أقام النادي الذي بدأ فيه {1} حفل تكريم صغير لابنه البار.','The club where {1} started held a small ceremony for its favourite son.'],oc_r:['ناديك الأول كرّمك','Your first club honoured you'],
 wd_h:['أزمة مالية في {1}: اللاعبون بلا رواتب','Money crisis at {1}: players unpaid'],wd_hb:['كشفت مصادر داخل {1} أن الإدارة تأخرت في صرف رواتب اللاعبين، وسط حالة من الغضب داخل غرفة الملابس.','Sources at {1} say the board has stopped paying wages, and the dressing room is angry.'],
 wd_mt:['النادي مادفعش المرتب','The club has not paid you'],wd_mb:['الإدارة بتقول عندها أزمة سيولة ومش هتصرف المرتبات دلوقتي. لو الموضوع عدّى أسبوعين تقدر تشتكيهم في الفيفا من تليفونك، ولو كسبت هتاخد فلوسك وتعويض وحق فسخ العقد.','The board says it has no cash and will not pay wages for now. If it goes past two weeks you can file a FIFA complaint from your phone. Win it and you get your money, compensation and the right to end your contract.'],
 wd_mt3:['3 أسابيع من غير مرتب','Three weeks unpaid'],wd_mb3:['ده كده كتير. الفيفا بتاخد الموضوع ده جد. افتح ركن الفيفا في التليفون واشتكي.','That is too long. FIFA takes this seriously. Open the FIFA corner on your phone and file a complaint.'],
 wd_line:['المرتب ماتصرفش — النادي مديون لك {1}','Wage not paid. The club owes you {1}'],
 wd_ph:['{1} تصرف المستحقات المتأخرة','{1} pays the overdue wages'],wd_phc:['{1} تصرف المستحقات المتأخرة + تعويض','{1} pays the overdue wages + compensation'],
 wd_pb:['صرفت إدارة {1} رواتب {2} المتأخرة بقيمة {3}.','{1} paid {2}\'s overdue wages of {3}.'],wd_pbc:['بقرار من الفيفا صرفت إدارة {1} رواتب {2} المتأخرة بقيمة {3} بالإضافة إلى تعويض {4}.','On FIFA\'s orders {1} paid {2}\'s overdue wages of {3} plus {4} in compensation.'],
 wd_pbs:['بعد إضراب {1}، صرفت إدارة {2} رواتبه المتأخرة بقيمة {3}.','After {1}\'s strike, {2} paid his overdue wages of {3}.'],
 wd_toast:['النادي صرف المستحقات: +{1}','The club paid what it owes: +{1}'],
 wd_ch:['أزمة مستحقات','Unpaid wages'],wd_cb:['إدارة {1} اتأخرت في صرف مرتبك. هتعمل إيه؟','{1} is late paying your wages. What do you do?'],
 wd_c1:['استنى — الإدارة وعدت تدفع','Wait, the board promised to pay'],wd_c2:['اضرب عن التمرين لحد ما تقبض','Strike until you are paid'],wd_c3:['اشتكي في الفيفا 📺','Complain to FIFA 📺'],
 wd_r1:['صبرت… نشوف هيدفعوا إمتى','You waited… let\'s see when they pay'],wd_r2:['الإدارة متضايقة — ونص الفرصة تدفع الأسبوع الجاي','The board is annoyed, and there is a 50% chance they pay next week'],
 wd_sh:['{1} يضرب عن التدريب بسبب المستحقات','{1} goes on strike over unpaid wages'],wd_sb:['غاب {1} عن مران {2} احتجاجاً على تأخر صرف مستحقاته المالية.','{1} skipped {2} training in protest at his unpaid wages.'],
 ff_t:['مستحقات متأخرة — {1}','Unpaid wages: {1}'],ff_owes:['النادي مديون لك','The club owes you'],ff_wk:['({1} أسبوع)','({1} weeks)'],
 ff_can:['لو كسبت الشكوى: الفلوس كلها + تعويض 25% + حق فسخ العقد وعرض انتقال مجاني، وممكن الفيفا يوقف قيد النادي (قوته تقل في الدوري).','If you win: all your money + 25% compensation + the right to end your contract with a free transfer offer, and FIFA may ban the club from registering players (weaker in the league).'],
 ff_wait:['الشكوى بتتقبل بعد أسبوعين تأخير.','A complaint is accepted after two weeks of delay.'],ff_btn:['اشتكي النادي في الفيفا 📺','Complain to FIFA 📺'],
 ff_win:['كسبت الشكوى! الفلوس رجعت + تعويض','You won! Money back + compensation'],ff_winb:['كسبت الشكوى! الفلوس رجعت + تعويض — والنادي اتوقف قيده','You won! Money back + compensation, and the club is banned from registering players'],
 ff_note:['كسبت شكوى المستحقات','Won the unpaid wages case'],ff_noteb:['كسبت شكوى المستحقات — والنادي اتوقف قيده','Won the unpaid wages case. The club was banned from registering players'],
 ff_lose:['الفيفا إدى النادي مهلة — هيدفعوا قريب','FIFA gave the club more time. They will pay soon'],
 ff_wh:['الفيفا ينصف {1} في شكوى المستحقات','FIFA rules for {1} in wages case'],ff_whb:['ألزم الفيفا نادي {1} بسداد مستحقات {2} كاملة مع تعويض مالي، ومنح اللاعب حق فسخ عقده.','FIFA ordered {1} to pay {2} in full with compensation and gave the player the right to end his contract.'],
 ff_lh:['الفيفا يمهل {1} لسداد مستحقات {2}','FIFA gives {1} more time to pay {2}'],ff_lhb:['منح الفيفا إدارة {1} مهلة إضافية لسداد مستحقات اللاعب قبل توقيع أي عقوبات.','FIFA gave {1} extra time to pay the player before any sanctions.'],
 ban_h:['الفيفا يوقف قيد {1} 3 فترات انتقالات','FIFA bans {1} from registering players for 3 windows'],ban_hb:['أصدر الفيفا قراراً بإيقاف قيد {1} لثلاث فترات بسبب عدم سداد مستحقات {2}. الفريق لن يستطيع التدعيم وتراجعت قوته.','FIFA has banned {1} from registering players for three windows over unpaid wages owed to {2}. The team cannot strengthen and is weaker now.'],
 free_mt:['الفيفا: إنت حر','FIFA: you are free to go'],free_mb:['بعد قرار الفيفا تقدر تفسخ عقدك مع {1}. {2} ({3}) عايزك ببلاش ومن غير موافقة ناديك: {4} في الأسبوع. تحب نفتح التفاوض؟','After FIFA\'s ruling you can end your contract with {1}. {2} ({3}) wants you on a free transfer, no club approval needed: {4} a week. Open talks?'],
 offer_mt:['عرض من {1}','Offer from {1}'],offer_mb:['الكلام اللي في الجرايد وصل. {1} ({2}) عايزك: {3} في الأسبوع. تحب نفتح التفاوض؟','The newspaper talk paid off. {1} ({2}) wants you: {3} a week. Open talks?'],
 offer_mb2:['زي ما وعدتك: {1} ({2}) عايزك: {3} في الأسبوع. تحب نفتح التفاوض؟','As promised: {1} ({2}) wants you: {3} a week. Open talks?'],
 offer_h:['عاجل: {1} يقدّم عرض رسمي لضم {2}','Breaking: {1} make a formal offer for {2}'],
 agentFrom:['وكيلك','Your agent'],
 in_t:['الإدارة رفضت تبيعك','The board refused to sell you'],in_h:['أزمة انتقال','Transfer row'],in_b:['إدارة {1} رفضت عرض {2} ليك. إنت عايز تمشي… هتعمل إيه؟','{1} rejected {2}\'s offer for you. You want to leave… what do you do?'],
 in_c1:['اقبل وكمّل هنا','Accept it and stay'],in_c2:['صمّم على الرحيل وصرّح للإعلام','Insist on leaving and tell the press'],in_c3:['اشتكي النادي في الفيفا 📺','Complain to FIFA 📺'],
 in_r1:['قررت تكمّل — المدرب مبسوط','You chose to stay. The coach is pleased'],in_r2:['موقفك في الفيفا بقى أقوى — بس الجمهور والمدرب زعلانين','Your FIFA case is stronger now, but the fans and the coach are upset'],
 in_hh:['{1}: «عايز أمشي ومحدش هيوقفني»','{1}: "I want to leave and nobody will stop me"'],in_hb:['خرج {1} عن صمته وأعلن رغبته الصريحة في الرحيل عن {2} بعد رفض الإدارة للعرض.','{1} broke his silence and said openly he wants to leave {2} after the board rejected the offer.'],
 tban_h:['الفيفا يوقف قيد {1} فترة انتقالات بسبب تعنّت الإدارة مع {2}','FIFA bans {1} for one window over its stance on {2}'],tban_hb:['عاقب الفيفا إدارة {1} بإيقاف القيد لفترة انتقالات واحدة بعد رفضها غير المبرر لرحيل {2}.','FIFA banned {1} from registering players for one window after it blocked {2}\'s exit without reason.'],
 tban_n:['والنادي اتوقف قيده فترة انتقالات','And the club was banned from registering players for one window'],
 fifaGo:['اشتكي من ركن الفيفا — الشكوى بتتقدم بعد إعلان','File it in the FIFA corner. The complaint goes in after an ad'],
 img_line:['دخل صورتك من الجمهور (تيشيرتات وإعلانات): +{1}','Image income from the fans (shirts and ads): +{1}'],
 cr_chant:['الجمهور غنّى باسمك في المدرجات 🎶','The fans sang your name 🎶'],cr_boo:['الجمهور هتف ضدك بعد الفرص الضايعة','The fans turned on you after the missed chances'],
 cr_ch:['مدرجات {1} تهتف باسم {2}','{1} stands chant {2}\'s name'],cr_chb:['لم تتوقف جماهير {1} عن الغناء باسم {2} طوال المباراة.','The {1} fans sang {2}\'s name all match long.'],
 cr_bh:['صافرات استهجان ضد {1}','{1} booed by his own fans'],cr_bhb:['لم تتحمل جماهير {1} إهدار {2} لفرص محققة، فأطلقت صافرات الاستهجان.','The {1} fans lost patience with {2}\'s missed chances and booed him.'],
 b_sing:['🎶 الجمهور بيغني باسمك','🎶 The fans are singing your name'],b_forgive:['الجمهور سامحك! 🎶','The fans forgive you! 🎶'],
 b_ag1:['😡 الجمهور بيهتف ضدك','😡 The fans are chanting against you'],b_ag1s:['«مش عايزينك! مش عايزينك!»','"We don\'t want you! We don\'t want you!"'],b_ag2:['😡 المدرجات قلبت عليك','😡 The stands have turned on you'],b_ag2s:['صفارات في كل حتة','Whistles everywhere'],
 b_bo1:['😤 صفارات وهتاف ضدك','😤 Whistles and chants against you'],b_bo1s:['«فين الجون يا {1}؟»','"Where\'s the goal, {1}?"'],b_bo2:['😤 صفارات استهجان','😤 Boos from the stands'],b_bo2s:['الجمهور فقد صبره','The fans have lost patience'],
 b_mi1:['😩 آآآه… الجمهور مش مصدق','😩 Aaah… the fans can\'t believe it'],b_mi1s:['فرصة ماتضيعش','That had to go in'],b_mi2:['😬 همهمة في المدرجات','😬 Groans in the stands'],b_mi2s:['الجمهور مستني منك أكتر','The fans expect more from you'],
 paper:['الكورة اليوم','Football Today'],issue:['العدد {1}','Issue {1}'],afterMd:['الموسم {1} · بعد الجولة {2}','Season {1} · after matchday {2}'],
 t_all:['العدد كامل','Full issue'],arch:['أعداد سابقة','Back issues'],empty:['لسه مافيش أخبار… العب ماتشات وخلّي الجرايد تكتب عنك','No news yet… play matches and get the papers writing about you'],
 sec_news:['أخبار','News'],ai:['م{1} · ج{2}','S{1} · MD{2}'],ai0:['م{1}','S{1}'],
 sp_t:['ادعم تطوير اللعبة','Support the game'],sp_btn:['♥ ادعم تطوير اللعبة','♥ Support the game'],
 sp_p:['شكراً إنك بتلعب «كن أسطورة» ❤️ اللعبة معمولة بمجهود فردي، وكل إعلان بتتفرج عليه بيساعد المطور يكمّل ويضيف ماتشات ودوريات وأحداث جديدة.','Thank you for playing Be a Legend ❤️ The game is made by one developer, and every ad you watch helps him keep going and add new matches, leagues and events.'],
 sp_rw:['كل إعلان = مرتب يوم في رصيدك (+{1}) — من غير حد','Every ad = one day of wages in your account (+{1}), no limit'],sp_nc:['ابدأ مسيرة عشان تاخد مرتب يوم مع كل إعلان','Start a career to get a day of wages with every ad'],
 sp_w:['▶ شاهد إعلان وادعم المطور','▶ Watch an ad and support the developer'],sp_n:['إعلان اتفرجت عليه','ads watched'],sp_sum:['كسبتهم من الدعم','earned from support'],sp_bal:['رصيدك','your balance'],
 sp_ty:['شكراً على دعمك! ♥ +{1}','Thanks for your support! ♥ +{1}'],sp_ty0:['شكراً على دعمك! ♥','Thanks for your support! ♥'],back:['رجوع','Back'],sp_tab:['♥ ادعم','♥ Support']
};
const fill=(s,a)=>a.length?s.replace(/\{(\d)\}/g,(_,n)=>a[+n-1]):s;
/* عربي (للحفظ: الأخبار والرسايل بتتحفظ عربي وبتتترجم وقت العرض) */
const A=(k,...a)=>fill((TX[k]||[k])[0],a);
/* للعرض حالاً (توست/زرار/كارت): إنجليزي لو اللغة إنجليزي */
const T=(k,...a)=>fill(EN()?(TX[k]||[k,k])[1]:(TX[k]||[k])[0],a);
/* تسجيل الترجمة: القوالب بتتسجل كأنماط I18N ({x1} بيتحوّل لـ (.+?) والإنجليزي {1} بترتيب الظهور في العربي) */
(function reg(){try{if(!window.I18N||!I18N.add)return;const ex={},pat=[];
 for(const k in TX){if(k==='ai'||k==='ai0')continue;/* «م{1}» نمط عام جداً كان بيبلع أسماء أندية زي «موج …» — دول بيتعرضوا بـ T() بس */const ar=TX[k][0],en=TX[k][1];const nums=ar.match(/\{\d\}/g);
  if(!nums){ex[ar]=en;continue;}
  const order=nums.map(x=>x[1]);if(new Set(order).size!==order.length)continue;
  pat.push([ar.replace(/\{(\d)\}/g,'{x$1}'),en.replace(/\{(\d)\}/g,(_,n)=>'{'+(order.indexOf(n)+1)+'}')]);}
 /* الأطول الأول عشان نمط قصير مايبلعش نص أطول */
 pat.sort((a,b)=>b[0].length-a[0].length);I18N.add(ex,pat);/* I18N.add بيصفّر القاموس بس؛ الأنماط المبنية قبل كده لازم تتبني تاني وإلا الترجمة الجزئية بتقف */I18N.pr=null;I18N.re=null;}catch(e){}})();

function story(c,k,h,b,big){try{addNews(c,k,h,big);const n=c.news[0];if(n){n.h=h;if(b)n.b=b;}}catch(e){}}

async function adGate(btn,idle){if(btn){btn.disabled=true;btn.dataset.lbl=btn.dataset.lbl||btn.innerHTML;btn.textContent=T('adLoad');}
 let r='na';try{r=window.__adStub?await window.__adStub():await Ads.reward();}catch(e){r='na';}
 if(r==='ok')return true;
 if(btn){btn.disabled=false;btn.innerHTML=idle||btn.dataset.lbl;}
 TS(T(r==='cancel'?'adCancel':'adNa'));return false;}
window.adGate=adGate;

/* ---------- تأثيرات حقيقية ---------- */
function bench(c){if(!(c.punish>0))c.punish=1;}
function offerMail(c,kind){try{if(typeof makeOfferW!=='function')return false;const tier=Math.min(7,((c.path&&c.path.tier)||0)+(Math.random()<.35?1:0));const of=makeOfferW(c,tier,'');if(!of||!of.club)return false;
  if(kind==='free'){of.fee=0;of.ask=0;of.clubOk=true;of.free=true;mail(c,'agent',A('agentFrom'),A('free_mt'),A('free_mb',CLUB(c),of.club.name,of.tierName,M$(of.wage)),{k:'offer',offer:of});}
  else{mail(c,'agent',A('agentFrom'),A('offer_mt',of.club.name),A(kind==='agent'?'offer_mb2':'offer_mb',of.club.name,of.tierName,M$(of.wage)),{k:'offer',offer:of});story(c,'transfer',A('offer_h',of.club.name,c.name),'',true);}
  return true;}catch(e){return false;}}
/* إيقاف القيد: الفريق ده في دوري الموسم الحالي قوته بتقل 2 (مش هيقدر يدعّم) */
function banClub(c,name){try{const v=E(c);v.ban=v.ban||{};v.ban[name]=c.season;const t=c.league&&c.league.teams&&c.league.teams.find(x=>x.name===name);if(t&&!t.ban){t.ban=1;t.R=Math.max(1,(t.R||50)-2);}}catch(e){}}
/* القيمة السوقية: الجمهور ±10% */
if(typeof window.marketValue==='function'&&!window.marketValue._ev){const oMV=window.marketValue;window.marketValue=function(c){const v=oMV.apply(this,arguments);try{if(c&&c.fans!=null){const f=.9+CL(c.fans,0,100)/500;const r=v<1e5?1e3:v<1e6?1e4:v<1e7?1e5:1e6;return Math.max(5000,Math.round(v*f/r)*r);}}catch(e){}return v;};window.marketValue._ev=1;}

function snap(c){return{m:c.money,co:c.coach,f:c.fans,fo:c.followers,en:c.energy||0,pu:c.punish||0};}
const sg=n=>(n>0?'+':'')+n;
function diff(c,a){const b=snap(c),out=[];
 if(Math.round(b.m-a.m))out.push(T('dMoney',(b.m>a.m?'+':'-')+M$(Math.abs(b.m-a.m))));if(b.co!==a.co)out.push(T('dCoach',sg(b.co-a.co)));if(b.f!==a.f)out.push(T('dFans',sg(b.f-a.f)));
 const df=Math.round(b.fo-a.fo);if(df)out.push(T('dFol',(df>0?'+':'-')+(typeof num==='function'?num(Math.abs(df)):Math.abs(df))));const de=Math.round(b.en-a.en);if(de)out.push(T('dEn',sg(de)));if(b.pu>a.pu)out.push(T('dBench'));return out.join(' · ');}

/* ---------- الأحداث ---------- */
const nm=c=>LN(c);
const EV={
 ad:{w:3,cond:c=>c.followers>3000,t:'ad_t',b:'ad_b',ch:[['ad_y',c=>{c.money+=W(c)*2;c.coach=CL(c.coach-3,0,100);c.energy=CL((c.energy||0)-5,0,100);c.followers+=Math.round(400+c.followers*.02);story(c,'me',A('ad_h',nm(c)),A('ad_hb',c.name));return'ad_r1';}],['ad_n',c=>{c.coach=CL(c.coach+3,0,100);return'ad_r2';}]]},
 tv:{w:3,t:'tv_t',b:'tv_b',ch:[['tv_y',c=>{c.followers+=Math.round(600+c.followers*.04);c.fans=CL(c.fans+2,0,100);c.energy=CL((c.energy||0)-4,0,100);story(c,'me',A('tv_h',nm(c)),A('tv_hb',c.name,CLUB(c)));return'tv_r1';}],['tv_n',c=>'tv_r2']]},
 fight:{w:2,t:'fi_t',b:'fi_b',ch:[['fi_y',c=>{c.coach=CL(c.coach+2,0,100);return'fi_r1';}],['fi_n',c=>{c.coach=CL(c.coach-6,0,100);const f=Math.round(W(c)*.25);c.money-=f;if(Math.random()<.45)bench(c);story(c,'me',A('fi_h',CLUB(c),nm(c)),A('fi_hb',c.name,M$(f)));return'fi_r2';}]]},
 hosp:{w:2,t:'ho_t',b:'ho_b',ch:[['ho_y',c=>{c.money-=Math.round(W(c)*.3);c.fans=CL(c.fans+5,0,100);c.followers+=Math.round(300+c.followers*.02);story(c,'me',A('ho_h',nm(c)),A('ho_hb',c.name));return'ho_r1';}],['ho_n',c=>{c.fans=CL(c.fans+1,0,100);return'ho_r2';}]]},
 rumor:{w:3,cond:c=>c.ss&&c.ss.apps>=3,t:'ru_t',b:'ru_b',ch:[['ru_y',c=>{c.coach=CL(c.coach+4,0,100);c.fans=CL(c.fans+2,0,100);story(c,'transfer',A('ru_h1',nm(c),CLUB(c)),A('ru_hb1',c.name));return'ru_r1';}],['ru_n',c=>{c.followers+=Math.round(500+c.followers*.03);c.coach=CL(c.coach-3,0,100);E(c).lead={k:'rumor',n:3};story(c,'transfer',A('ru_h2',nm(c)),A('ru_hb2',c.name));return'ru_r2';}]]},
 critic:{w:3,cond:c=>c.ss&&c.ss.apps>=2&&c.ss.rs/c.ss.apps<6.6,t:'cr_t',b:'cr_b',bA:c=>[CLUB(c)],ch:[['cr_y',c=>{c.followers+=Math.round(300+c.followers*.02);c.coach=CL(c.coach-2,0,100);c.fans=CL(c.fans+1,0,100);story(c,'me',A('cr_h',nm(c)),A('cr_hb',c.name));return'cr_r1';}],['cr_n',c=>{c.coach=CL(c.coach+3,0,100);return'cr_r2';}]]},
 pos:{w:2,t:'po_t',b:'po_b',ch:[['po_y',c=>{c.coach=CL(c.coach+6,0,100);return'po_r1';}],['po_n',c=>{c.coach=CL(c.coach-3,0,100);return'po_r2';}]]},
 bday:{w:2,t:'bd_t',b:'bd_b',ch:[['bd_y',c=>{c.energy=CL((c.energy||0)-6,0,100);c.fans=CL(c.fans+1,0,100);return'bd_r1';}],['bd_n',c=>{c.energy=CL((c.energy||0)+6,0,100);return'bd_r2';}]]},
 home:{w:2,t:'hm_t',b:'hm_b',ch:[['hm_y',c=>{const v=W(c);c.money-=v;c.fans=CL(c.fans+6,0,100);story(c,'me',A('hm_h',nm(c)),A('hm_hb',c.name,M$(v)));return'hm_r1';}],['hm_n',c=>{c.money-=Math.round(W(c)*.2);c.fans=CL(c.fans+2,0,100);return'hm_r2';}]]},
 game:{w:2,cond:c=>c.followers>8000,t:'gm_t',b:'gm_b',ch:[['gm_y',c=>{c.money+=W(c)*3;c.followers+=Math.round(800+c.followers*.03);story(c,'me',A('gm_h',nm(c)),A('gm_hb',c.name));return'gm_r1';}],['gm_n',c=>'gm_r2']]},
 agent:{w:2,t:'ag_t',b:'ag_b',ch:[['ag_y',c=>{c.money-=W(c);E(c).lead={k:'agent',n:4};return'ag_r1';}],['ag_n',c=>{story(c,'transfer',A('ag_h',nm(c)),A('ag_hb',c.name));return'ag_r2';}]]},
 social:{w:2,cond:c=>c.ss&&c.ss.apps>=2,t:'so_t',b:'so_b',ch:[['so_y',c=>{c.fans=CL(c.fans+3,0,100);return'so_r1';}],['so_n',c=>{c.followers=Math.max(0,c.followers-Math.round(c.followers*.02));return'so_r2';}]]},
 amb:{w:1,cond:c=>c.followers>15000,t:'am_t',b:'am_b',ch:[['am_y',c=>{c.fans=CL(c.fans+5,0,100);c.followers+=Math.round(1000+c.followers*.04);story(c,'me',A('am_h',nm(c)),A('am_hb',c.name),true);return'am_r1';}],['am_n',c=>'am_r2']]},
 late:{w:2,t:'la_t',b:'la_b',ch:[['la_y',c=>{c.money-=Math.round(W(c)*.1);c.coach=CL(c.coach+1,0,100);return'la_r1';}],['la_n',c=>{c.coach=CL(c.coach-7,0,100);if(Math.random()<.35)bench(c);return'la_r2';}]]},
 captain:{w:1,cond:c=>c.coach>=80&&c.ss&&c.ss.apps>=5&&!(E(c).cap>0),t:'ca_t',b:'ca_b',ch:[['ca_y',c=>{c.coach=CL(c.coach+4,0,100);c.fans=CL(c.fans+4,0,100);E(c).cap=6;story(c,'me',A('ca_h',nm(c),CLUB(c)),A('ca_hb',c.name),true);return'ca_r1';}],['ca_n',c=>'ca_r2']]},
 viral:{w:2,auto:c=>{c.followers+=Math.round(1200+c.followers*.05);c.fans=CL(c.fans+1,0,100);story(c,'me',A('vi_h',nm(c)),A('vi_hb',c.name));return'vi_r';}},
 tattoo:{w:1,cond:c=>c.fans>=60,auto:c=>{c.fans=CL(c.fans+2,0,100);story(c,'me',A('ta_h',nm(c)),A('ta_hb',CLUB(c),c.name));return'ta_r';}},
 star:{w:1,cond:c=>c.followers>20000,auto:c=>{c.followers+=Math.round(3000+c.followers*.05);story(c,'world',A('st_h',nm(c)),A('st_hb',c.name));return'st_r';}},
 bonus:{w:1,cond:c=>c.world&&c.world.streak>=3,auto:c=>{c.money+=Math.round(W(c)*.5);story(c,'me',A('bo_h',CLUB(c)),A('bo_hb'));return'bo_r';}},
 oldclub:{w:1,cond:c=>c.season>=2,auto:c=>{c.fans=CL(c.fans+2,0,100);story(c,'me',A('oc_h',nm(c)),A('oc_hb',c.name));return'oc_r';}}
};

/* ---------- أزمة المستحقات ---------- */
function wdTick(c,o){const v=E(c);
 if(v.wdCd>0)v.wdCd--;
 if(!v.wd){const tier=(c.path&&c.path.tier)||0,p=tier<=1?.05:tier<=3?.03:.012;
  if(v.wdCd<=0&&c.si>3&&Math.random()<p){v.wd={club:CLUB(c),amt:0,w:0,si:c.si,fifa:false};
   story(c,'me',A('wd_h',CLUB(c)),A('wd_hb',CLUB(c)),true);
   try{mail(c,'agent',A('agentFrom'),A('wd_mt'),A('wd_mb'));}catch(e){}
   v.q.push({id:'wd'});}else return;}
 const d=v.wd;if(d.club!==CLUB(c))return;
 const wage=W(c);c.money-=wage;d.amt+=wage;d.w++;if(o&&o.news)o.news.push(A('wd_line',M$(d.amt)));
 if(d.strike){d.strike=0;if(Math.random()<.5){wdPaid(c,0,'strike');return;}}
 if(d.w>=2&&!d.fifa&&Math.random()<.22){wdPaid(c,0);return;}
 if(d.w===3)try{mail(c,'agent',A('agentFrom'),A('wd_mt3'),A('wd_mb3'));}catch(e){}}
function wdPaid(c,comp,why){const v=E(c),d=v.wd;if(!d)return;const extra=comp?Math.round(d.amt*.25):0;c.money+=d.amt+extra;
 story(c,'me',A(extra?'wd_phc':'wd_ph',d.club),extra?A('wd_pbc',d.club,c.name,M$(d.amt),M$(extra)):why==='strike'?A('wd_pbs',nm(c),d.club,M$(d.amt)):A('wd_pb',d.club,c.name,M$(d.amt)));
 TS(T('wd_toast',M$(d.amt+extra)));v.wd=null;v.wdCd=8;}

/* ---------- بعد كل ماتش ---------- */
function afterMatch(c,o){const v=E(c);if(o&&o.info&&o.info.nat)return;
 wdTick(c,o);crowdNews(c,o);
 /* دخل صورتك: الجمهور فوق 50 = لحد +25% من المرتب كل ماتش (مش وقت أزمة المستحقات) */
 if(c.fans>50&&!(v.wd&&v.wd.club===CLUB(c))){const g=Math.round(W(c)*CL((c.fans-50)/200,0,.25));if(g>0){c.money+=g;if(o&&o.news)o.news.push(A('img_line',M$(g)));}}
 if(v.cap>0){v.cap--;c.money+=Math.round(W(c)*.1);}
 if(v.lead){v.lead.n--;const pr=v.lead.k==='agent'?.4:.3;if(Math.random()<pr){offerMail(c,v.lead.k);v.lead=null;}else if(v.lead.n<=0)v.lead=null;}
 if(v.cd>0){v.cd--;return;}
 if(v.q.length>=2)return;
 if(Math.random()>.42)return;
 const pool=Object.keys(EV).filter(k=>{const e=EV[k];if(e.cond&&!e.cond(c))return false;const last=v.seen[k];return last==null||c.si-last>=10;});
 if(!pool.length)return;let tot=0;for(const k of pool)tot+=EV[k].w;let r=Math.random()*tot,k=pool[0];for(const x of pool){r-=EV[x].w;if(r<=0){k=x;break;}}
 v.seen[k]=c.si;v.cd=1;const e=EV[k];
 if(e.auto){const res=e.auto(c);if(o&&o.news)o.news.push(A(res));}else v.q.push({id:k});}

function crowdNews(c,o){const m=App&&App.match;if(!m||!m._crowd)return;const C=m._crowd;m._crowd=null;
 if(C.chant){c.fans=CL(c.fans+1,0,100);if(o&&o.news)o.news.push(A('cr_chant'));if(C.chant>=2||Math.random()<.5)story(c,'me',A('cr_ch',CLUB(c),nm(c)),A('cr_chb',CLUB(c),c.name));}
 if(C.boo){c.fans=CL(c.fans-1-(C.boo>=2?1:0),0,100);if(o&&o.news)o.news.push(A('cr_boo'));if(C.boo>=2)story(c,'me',A('cr_bh',nm(c)),A('cr_bhb',CLUB(c),c.name));}}

const CSS=`
#evBox{position:fixed;inset:0;z-index:9000;background:rgba(12,11,7,.72);display:flex;align-items:center;justify-content:center;padding:14px}
#evBox .evc{width:min(560px,96vw);max-height:92vh;overflow:auto;border-radius:18px;background:#f6f1e4;color:#141414;box-shadow:0 18px 50px rgba(0,0,0,.5);font-family:inherit}
#evBox .evh{background:#141414;color:#f6f1e4;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;font-size:12px;letter-spacing:.5px}
#evBox .evh b{font-size:15px;color:#F4BD32}
#evBox .evt{font-size:24px;font-weight:900;line-height:1.25;padding:14px 16px 4px}
#evBox .evb{font-size:15px;line-height:1.75;padding:0 16px 12px;color:#333}
#evBox .evo{display:flex;flex-direction:column;gap:8px;padding:0 16px 16px}
#evBox .evo button{border:none;border-radius:12px;min-height:46px;font:inherit;font-weight:800;font-size:15px;cursor:pointer;background:#141414;color:#f6f1e4;padding:6px 12px}
#evBox .evo button.alt{background:#e2dac6;color:#141414}
#evBox .evo button.ad{background:#0f766e;color:#fff}
#nwBody.nwpaper{background:#f3eddc;color:#151515;border-radius:14px;padding:12px 14px 16px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}
#nwBody .mast{text-align:center;border-bottom:3px double #151515;padding-bottom:6px;margin-bottom:6px}
#nwBody .mast .pn{font-size:34px;font-weight:900;letter-spacing:1px;line-height:1.1}
#nwBody .mast .ml{display:flex;justify-content:space-between;font-size:11px;color:#555;border-top:1px solid #151515;margin-top:4px;padding-top:3px}
#nwBody .lead{border-bottom:1px solid #151515;padding:6px 0 10px;margin-bottom:8px}
#nwBody .lead .kk{display:inline-block;background:#b3261e;color:#fff;font-size:11px;font-weight:800;padding:1px 8px;border-radius:3px}
#nwBody .lead h2{font-size:28px;font-weight:900;line-height:1.2;margin:6px 0 4px}
#nwBody .lead p{font-size:15px;line-height:1.7;margin:0;color:#2a2a2a}
#nwBody .cols{column-count:2;column-gap:18px;column-rule:1px solid rgba(0,0,0,.25)}
@media (min-width:900px){#nwBody .cols{column-count:3}}
#nwBody .st{break-inside:avoid;padding:4px 0 10px;border-bottom:1px dashed rgba(0,0,0,.25);margin-bottom:8px}
#nwBody .st .kk{font-size:10px;font-weight:800;color:#b3261e;letter-spacing:.4px}
#nwBody .st h3{font-size:17px;font-weight:900;line-height:1.3;margin:2px 0 3px}
#nwBody .st p{font-size:13px;line-height:1.6;margin:0;color:#333}
#nwBody .st.bg h3{font-size:19px}
#nwBody .arch{margin-top:10px;border-top:3px double #151515;padding-top:6px}
#nwBody .arch .at{font-weight:900;font-size:14px;margin-bottom:4px}
#nwBody .arch .ai{font-size:13px;padding:3px 0;border-bottom:1px dotted rgba(0,0,0,.25);display:flex;gap:8px}
#nwBody .arch .ai span{color:#777;white-space:nowrap;font-size:11px}
#nwBody .empty{font-size:15px;color:#444;text-align:center;padding:24px 6px}
#supAd{position:fixed;inset:0;z-index:9500;background:radial-gradient(ellipse at top,#373226,#16130E 70%);color:#fff;display:flex;align-items:center;justify-content:center;padding:14px}
#supAd .sc{width:min(560px,96vw);max-height:94vh;overflow:auto;text-align:center;padding:16px 18px;border-radius:20px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
#supAd .ht{font-size:44px;line-height:1}
#supAd h2{font-size:24px;font-weight:900;margin:8px 0 6px}
#supAd p{font-size:15px;line-height:1.8;color:#d7def5;margin:0 0 10px}
#supAd .rw{font-size:14px;color:#F4BD32;font-weight:800;margin:4px 0 12px}
#supAd .bt{display:block;width:100%;border:none;border-radius:14px;min-height:54px;font:inherit;font-weight:900;font-size:17px;cursor:pointer;background:#F4BD32;color:#16130E;margin-bottom:8px}
#supAd .bt:disabled{opacity:.6}
#supAd .bk{background:transparent;color:#d7def5;box-shadow:inset 0 0 0 1px rgba(255,255,255,.25);font-size:15px;min-height:44px}
#supAd .stt{display:flex;gap:8px;justify-content:center;margin:2px 0 12px}
#supAd .stt div{flex:1;background:rgba(255,255,255,.06);border-radius:12px;padding:6px}
#supAd .stt b{display:block;font-size:20px;color:#fff}#supAd .stt span{font-size:12px;color:#aab4d6}
.supAdBtn{margin-top:6px}
html[dir=ltr] #evBox .evc,html[dir=ltr] #nwBody.nwpaper{text-align:left}
#toast{white-space:pre-line}
`;
function css(){if($('evCss'))return;const s=document.createElement('style');s.id='evCss';s.textContent=CSS;document.head.appendChild(s);}

function choicesFor(c,it){if(it.id==='wd'){const d=E(c).wd;if(!d)return null;
  return{t:T('wd_mt'),h:T('wd_ch'),b:T('wd_cb',d.club),ch:[[T('wd_c1'),c=>{c.coach=CL(c.coach+2,0,100);return'wd_r1';}],
   [T('wd_c2'),c=>{c.coach=CL(c.coach-8,0,100);c.fans=CL(c.fans-2,0,100);bench(c);const d2=E(c).wd;if(d2)d2.strike=1;story(c,'me',A('wd_sh',nm(c)),A('wd_sb',c.name,CLUB(c)));return'wd_r2';}],
   [T('wd_c3'),null,'fifa']]};}
 if(it.id==='insist'){const F=c.fifa,Tr=F&&F.tr;if(!Tr)return null;const on=(Tr.of&&Tr.of.club&&Tr.of.club.name)||'';
  return{t:T('in_t'),h:T('in_h'),b:T('in_b',CLUB(c),on),ch:[[T('in_c1'),c=>{c.coach=CL(c.coach+4,0,100);try{c.fifa.tr=null;}catch(e){}return'in_r1';}],
   [T('in_c2'),c=>{c.coach=CL(c.coach-8,0,100);c.fans=CL(c.fans-4,0,100);const T2=c.fifa&&c.fifa.tr;if(T2)T2.p=CL((T2.p||.3)+.15,.15,.85);story(c,'transfer',A('in_hh',nm(c)),A('in_hb',c.name,CLUB(c)),true);return'in_r2';}],
   [T('in_c3'),null,'fifa']]};}
 const e=EV[it.id];if(!e||!e.ch)return null;return{t:T(e.t),h:T('breaking'),b:T(e.b,...(e.bA?e.bA(c):[])),ch:e.ch.map(x=>[T(x[0]),x[1]])};}

let open=false;
function showNext(){const c=App&&App.c;if(!c||open)return;const v=E(c);if(!v.q.length)return;if($('rwPop')){setTimeout(showNext,1200);return;}if(!document.querySelector('#scr-hub.on'))return;
 while(v.q.length){const it=v.q[0];const d=choicesFor(c,it);if(!d){v.q.shift();continue;}render(c,it,d);return;}}
function render(c,it,d){css();open=true;const box=document.createElement('div');box.id='evBox';
 box.innerHTML=`<div class="evc" role="dialog" aria-modal="true"><div class="evh"><b>${ES(d.h)}</b><span>${ES(c.league&&c.league.md?T('seasonMd',c.season,c.league.md):T('season',c.season))}</span></div>
  <div class="evt">${ES(d.t)}</div><div class="evb">${ES(d.b)}</div>
  <div class="evo">${d.ch.map((x,i)=>`<button data-i="${i}" class="${x[2]==='fifa'?'ad':i?'alt':''}">${ES(x[0])}</button>`).join('')}</div></div>`;
 document.body.appendChild(box);
 box.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const x=d.ch[+b.dataset.i];const v=E(c);v.q.shift();box.remove();open=false;
  if(x[2]==='fifa'){SV();try{show('fifa');}catch(e){}TS(T('fifaGo'));return;}
  const s0=snap(c);let res='';try{res=x[1](c)||'';}catch(e){}SV();const df=diff(c,s0);TS(T(res)+(df?'\n'+df:''));
  try{if(typeof renderHub==='function'&&document.querySelector('#scr-hub.on'))renderHub();}catch(e){}setTimeout(showNext,350);});}

const oFA=window.fifaAfterMatch;
window.fifaAfterMatch=function(c,o){const r=oFA?oFA.apply(this,arguments):undefined;try{afterMatch(c,o);}catch(e){try{console.warn('events',e);}catch(_){}}return r;};
const oFR=window.fifaRefused;
window.fifaRefused=function(c,of,ch){const r=oFR?oFR.apply(this,arguments):undefined;try{const v=E(c);v.q=v.q.filter(x=>x.id!=='insist');v.q.unshift({id:'insist'});}catch(e){}return r;};
const oShow=window.show;
if(typeof oShow==='function'){window.show=function(id){const r=oShow.apply(this,arguments);if(id==='hub')setTimeout(showNext,250);return r;};}
/* phone.js: لما شكوى الانتقال تتكسب والفيفا يوقف قيد النادي — الوقف حقيقي (قوة الفريق في الدوري) */
window.evTransferBan=function(c){banClub(c,CLUB(c));story(c,'transfer',A('tban_h',CLUB(c),c.name),A('tban_hb',CLUB(c),c.name),true);try{fifaNote(c,A('tban_n'));}catch(e){}};

const oRF=window.renderFifa;
window.renderFifa=function(){const r=oRF?oRF.apply(this,arguments):undefined;try{fifaWage();}catch(e){}return r;};
function fifaWage(){const c=App&&App.c,el=$('fifaBody');if(!c||!el)return;const d=E(c).wd;const old=$('ffWd');if(old)old.remove();if(!d)return;
 const can=d.w>=2||d.club!==CLUB(c);const box=document.createElement('div');box.id='ffWd';box.className='ivc';
 box.innerHTML=`<div class="ttl">${ES(T('ff_t',d.club))}</div><div class="row"><span>${ES(T('ff_owes'))}</span> <b>${M$(d.amt)}</b> <span>${ES(T('ff_wk',d.w))}</span></div>
  <div style="font-size:12px;color:var(--mut)">${ES(T(can?'ff_can':'ff_wait'))}</div>
  ${can?`<button class="btn" id="ffWdB" style="margin-top:6px">${ES(T('ff_btn'))}</button>`:''}`;
 el.insertBefore(box,el.children[1]||null);
 const b=$('ffWdB');if(b)b.onclick=async()=>{if(!await adGate(b,ES(T('ff_btn'))))return;const d2=E(c).wd;if(!d2)return;d2.fifa=true;
  if(Math.random()<.78){const ban=Math.random()<.5,club=d2.club;wdPaid(c,1);
   if(ban){banClub(c,club);story(c,'transfer',A('ban_h',club),A('ban_hb',club,c.name),true);}
   else story(c,'me',A('ff_wh',nm(c)),A('ff_whb',club,c.name));
   if(club===CLUB(c))offerMail(c,'free');
   try{fifaNote(c,A(ban?'ff_noteb':'ff_note'));}catch(e){}TS(T(ban?'ff_winb':'ff_win'));}
  else{d2.w=Math.max(0,d2.w-1);story(c,'me',A('ff_lh',d2.club,nm(c)),A('ff_lhb',d2.club));TS(T('ff_lose'));}
  SV();window.renderFifa();};}

const oRI=window.renderInvest;
if(typeof oRI==='function'){window.renderInvest=function(){const r=oRI.apply(this,arguments);try{sellGate();}catch(e){}return r;};}
function sellGate(){document.querySelectorAll('[data-sell]').forEach(b=>{if(b._evG)return;const f=b.onclick;if(!f)return;b._evG=1;const lbl=b.textContent.replace(/\s*📺$/,'');b.textContent=lbl+' 📺';
 b.onclick=async function(ev){if(!await adGate(b,ES(lbl)+' 📺'))return;f.call(b,ev);};});}

const SEC={me:'عنك',league:'الدوري',transfer:'انتقالات',world:'العالم'};
let tab='all';
window.renderNews=function(){const c=App&&App.c;if(!c)return;try{wInit(c);}catch(e){}css();
 const Tb=$('nwTabs'),B=$('nwBody');if(!Tb||!B)return;
 Tb.innerHTML=[['all',T('t_all')],['me','عنك'],['league','الدوري'],['transfer','انتقالات'],['world','العالم']].map(([k,n])=>`<button data-t="${k}" class="${tab===k?'on':''}">${n}</button>`).join('');
 Tb.querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;window.renderNews();});
 const L=(c.news||[]).filter(n=>tab==='all'||n.k===tab);B.classList.add('nwpaper');
 const md=c.league&&c.league.md||0;const issue=(c.season-1)*60+md+1;
 const mast=`<div class="mast"><div class="pn">${ES(T('paper'))}</div><div class="ml"><span>${ES(T('issue',issue))}</span><span>${ES(c.tierShort||c.tierName||'')}</span><span>${ES(md?T('afterMd',c.season,md):T('season',c.season))}</span></div></div>`;
 if(!L.length){B.innerHTML=mast+`<div class="empty">${ES(T('empty'))}</div>`;return;}
 const key=n=>n.s+'/'+(n.md||0);const k0=key(L[0]);const cur=L.filter(n=>key(n)===k0),rest=L.filter(n=>key(n)!==k0);
 const bi=cur.findIndex(n=>n.big),mi=cur.findIndex(n=>n.k==='me');const leadI=bi>=0?bi:mi>=0?mi:0;const lead=cur[leadI],others=cur.filter((_,i)=>i!==leadI);
 const sec=n=>SEC[n.k]||'أخبار';
 let h=mast+`<div class="lead"><span class="kk">${ES(sec(lead))}</span><h2>${ES(lead.h||lead.txt)}</h2>${lead.b?`<p>${ES(lead.b)}</p>`:''}</div>`;
 const colItems=others.concat(rest.slice(0,Math.max(0,8-others.length)));const used=new Set(colItems);
 if(colItems.length)h+=`<div class="cols">${colItems.map(n=>`<div class="st ${n.big?'bg':''}"><div class="kk"><span>${ES(sec(n))}</span> · <span>${ES(n.md?T('ai',n.s,n.md):T('ai0',n.s))}</span></div><h3>${ES(n.h||n.txt)}</h3>${n.b?`<p>${ES(n.b)}</p>`:''}</div>`).join('')}</div>`;
 const arch=rest.filter(n=>!used.has(n)).slice(0,40);
 if(arch.length)h+=`<div class="arch"><div class="at">${ES(T('arch'))}</div>${arch.map(n=>`<div class="ai"><span>${ES(n.md?T('ai',n.s,n.md):T('ai0',n.s))}</span><div>${ES(n.h||n.txt)}</div></div>`).join('')}</div>`;
 B.innerHTML=h;};

function crowdTick(m){if(!m||!m.human||!m.shotLog||m.phase==='end')return;const st=m.t&&m.t[0]&&m.t[0].star;if(!st)return;
 const C=m._crowdS||(m._crowdS={i:0,miss:0,q:null});const fans=App&&App.c&&App.c.fans!=null?App.c.fans:50;
 for(;C.i<m.shotLog.length;C.i++){const r=m.shotLog[C.i];if(!r.out)break;if(r.out==='saved'&&m.time-(r.tEnd||0)<2.6)break;if(r.by!==st||r.out==='superseded'||r.out==='retained'||r.out==='own_goal')continue;
  const L0=typeof L!=='undefined'?L:105,CY0=typeof CY!=='undefined'?CY:34;const d=r.sx!=null?Math.hypot(L0-r.sx,(r.sy||CY0)-CY0):20;const n=LN({name:st.name||''})||'';
  if(r.out==='goal'){const red=C.miss>=1;C.miss=0;if(red||Math.random()<.45+fans/400){C.q={t:T(red?'b_forgive':'b_sing'),s:'«'+n+'! '+n+'! '+n+'!»',life:2.8,small:true,at:m.time+2.4,snd:'chant'};(m._crowd=m._crowd||{}).chant=(m._crowd.chant||0)+1;}}
  else if((r.pen||d<13)&&(r.out==='off_target'||r.out==='saved')){C.miss++;const k=C.miss+(fans<35?1:0);(m._crowd=m._crowd||{}).boo=(m._crowd.boo||0)+(k>=2?1:0);
   const AA=k>=3?[['b_ag1','b_ag1s'],['b_ag2','b_ag2s']]:k===2?[['b_bo1','b_bo1s'],['b_bo2','b_bo2s']]:[['b_mi1','b_mi1s'],['b_mi2','b_mi2s']];
   const x=PK(AA);if(k>=2||Math.random()<.7)C.q={t:T(x[0]),s:T(x[1],n),life:2.6,small:true,at:m.time+1.6};}}
 if(C.q&&m.time>=C.q.at&&!m.banner&&!m.bq){const q=C.q;C.q=null;m.banner={t:q.t,s:q.s,life:q.life,small:q.small};try{if(q.snd==='chant'&&SFX.chant)SFX.chant();}catch(e){}}}
function hookMatch(){if(typeof Match==='undefined'||!Match.prototype||Match.prototype._evH)return;const P=Match.prototype;P._evH=1;const oT=P.fxTick;
 P.fxTick=function(dt){const r=oT.apply(this,arguments);try{crowdTick(this);}catch(e){}return r;};}
hookMatch();

function dayPay(c){return c?Math.max(100,Math.round(W(c)/7)):0;}
function openSupport(){css();const old=$('supAd');if(old)old.remove();const c=App&&App.c;const v=c?E(c):null;const box=document.createElement('div');box.id='supAd';
 const draw=()=>{const pay=dayPay(c);box.innerHTML=`<div class="sc"><div class="ht">♥</div><h2>${ES(T('sp_t'))}</h2>
  <p>${ES(T('sp_p'))}</p>
  <div class="rw">${ES(c?T('sp_rw',M$(pay)):T('sp_nc'))}</div>
  <button class="bt" id="supAdW">${ES(T('sp_w'))}</button>
  ${c?`<div class="stt"><div><b>${v.sup.n}</b><span>${ES(T('sp_n'))}</span></div><div><b>${M$(v.sup.sum)}</b><span>${ES(T('sp_sum'))}</span></div><div><b>${M$(c.money)}</b><span>${ES(T('sp_bal'))}</span></div></div>`:''}
  <button class="bt bk" id="supAdX">${ES(T('back'))}</button></div>`;
  box.querySelector('#supAdX').onclick=()=>{box.remove();try{if(typeof renderHub==='function'&&document.querySelector('#scr-hub.on'))renderHub();}catch(e){}};
  const w=box.querySelector('#supAdW');w.onclick=async()=>{if(!await adGate(w,ES(T('sp_w'))))return;
   if(c){const p=dayPay(c);c.money+=p;v.sup.n++;v.sup.sum+=p;SV();TS(T('sp_ty',M$(p)));}else TS(T('sp_ty0'));draw();};};
 document.body.appendChild(box);draw();}
window.openSupportAds=openSupport;
function addButtons(){const nav=document.querySelector('#cmTabs');const ph=nav&&nav.querySelector('button[data-t="phone"]');if(nav&&ph&&!$('supTab')){const b=document.createElement('button');b.id='supTab';b.type='button';b.className='supTab';b.textContent=T('sp_tab');b.addEventListener('click',openSupport);ph.parentNode.insertBefore(b,ph.nextSibling);}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(addButtons,0));else setTimeout(addButtons,0);
window.__ev={E,EV,TX,A,T,afterMatch,showNext,choicesFor,crowdTick,openSupport,wdPaid,story,banClub,offerMail};
})();
