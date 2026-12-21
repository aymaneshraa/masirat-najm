/* كن أسطورة — حنفية الصوت لتسجيل الهدف (مسار WebCodecs): بتبعت PCM مونو للخيط الرئيسي */
'use strict';
class RecTapProcessor extends AudioWorkletProcessor{
 process(inputs){
  const inp=inputs[0];
  if(inp&&inp.length&&inp[0]&&inp[0].length){
   const n=inp[0].length,out=new Float32Array(n);
   for(const ch of inp){if(!ch)continue;for(let i=0;i<n;i++)out[i]+=ch[i];}
   const k=1/Math.max(1,inp.length);
   for(let i=0;i<n;i++)out[i]*=k;
   this.port.postMessage(out.buffer,[out.buffer]);
  }
  return true;
 }
}
registerProcessor('rectap',RecTapProcessor);
