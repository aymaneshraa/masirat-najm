/* مسيرة نجم V141 — ضربات الجزاء والكرات الحرة بتنفيذ اللاعب البشري
   المشكلة (اتأكدت بالقياس): المحرك بيختار منفّذ الجزاء/الفاول لوحده (أحسن مسدد أو النجم)،
   بينما التحكم البشري بيفضل على لاعب تاني. فالنتيجة إن المنفّذ واقف بالكورة واللاعب البشري
   مايقدرش يشحن ولا يسدد — الضربة بتتعلق. في المسيرة بيشتغل بالصدفة لأن النجم هو المنفّذ.
   الإصلاح: بعد أي restart('pen'|'fk') لفريق اللاعب البشري، التحكم بيتنقل للمنفّذ نفسه.
   ده تغيير محرك (مش تدريب): بيخلّي اللاعب ينفّذ جزاءه وفاوله بنفس تقنية الماتش.
   ملف مستقل بعد v140. */
(function () {
  'use strict';
  function install() {
    var proto = (typeof Match !== 'undefined' && Match && Match.prototype) ? Match.prototype : null;
    if (!proto || proto.__v141) return false;
    var orig = proto.restart;
    if (typeof orig !== 'function') return false;
    var w = function (kind, ti) {
      var r = orig.apply(this, arguments);
      try {
        if ((kind === 'pen' || kind === 'fk') && this.human && this.ball && this.ball.owner) {
          var h = this.human;
          if ((h.team | 0) === (ti | 0)) {
            h.ctrl = this.ball.owner;
            h.auto = false;
            h.lock = false;
            h.charge = -1;
            h.crossCharge = -1;
            window.__v141SetPiece = { kind: kind, taker: this.ball.owner.name };
          }
        }
      } catch (e) {}
      return r;
    };
    w.__v141 = 1;
    proto.restart = w;
    return true;
  }
  if (!install()) {
    document.addEventListener('DOMContentLoaded', install);
    window.addEventListener('load', install);
    setTimeout(install, 600);
    setTimeout(install, 2000);
  }
  window.__V141 = { install: install };
})();
