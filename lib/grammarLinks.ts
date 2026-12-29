import { pointUrl } from './grammar';

export const examGrammar:Record<string,[string,string,string]>={
  'n3-2010-12-gra-002':['05','reason','ために'],
  'n3-2010-12-gra-009':['extra','device','ようになっています'],
  'n3-best-moshi-01-gr-001':['12','view','にとって'],
  'n3-best-moshi-01-gr-008':['10','stage','向かっているところだ'],
  'n3-best-moshi-01-gr-010':['14','chance','うちに'],
  'n3-best-moshi-01-gr-021':['06','source','によると'],
  'n3-best-moshi-02-gr-013':['04','refuse','しようとしない'],
  'n3-best-moshi-02-gr-023':['10','stage','ところです'],
  'n3-best-moshi-03-gr-005':['02','tara','なったら'],
  'n3-best-moshi-03-gr-010':['01','tell','食べるように'],
  'n3-best-moshi-03-gr-011':['12','more','ほど'],
  'n3-best-moshi-03-gr-020':['05','target','に対して'],
};
export const translationGrammar:Record<number,[string,string,string]>={
  2:['05','purpose','ために'],
  6:['11','thanks','おかげで'],
};
export function examLesson(qid:string,attempt:string){
  const match=examGrammar[qid];
  if(!match)return '';
  const [unit,key]=match;
  return pointUrl(unit,key).replace('#','?attempt='+encodeURIComponent(attempt)+'&question='+qid+'#');
}
export function translationUrl(point:string){
  const match=Object.entries(translationGrammar).find(([,p])=>p[1]===point);
  return match?'/learn/translation?lesson=kyoto-bus&direction=vi-ja&sentence='+match[0]:'';
}
export const comparisons:[string,string,string,string,string][]=[
  ['start','burst','雨が降り始めた。','雨が降り出した。','Cả hai đều tự nhiên. Câu đầu đánh dấu mốc bắt đầu, câu sau gợi mưa đổ xuống đột ngột.'],
  ['finish','complete','本を読み終わった。','本を読み切った。','Cả hai có thể chỉ đã đọc xong. 切る nhấn vào việc đọc hết cả cuốn, thường gợi nỗ lực.'],
  ['target','view','先生は学生に対して厳しい。','学生にとって先生は厳しい。','Câu đầu nêu đối tượng bị đối xử nghiêm. Câu sau đánh giá thầy từ góc nhìn sinh viên.'],
  ['during','within','子供が寝ている間、本を読んでいた。','子供が寝ている間に、本を一冊読んだ。','Câu đầu nhìn vào hoạt động kéo dài. Câu sau xác nhận đã đọc xong một cuốn trong khoảng đó.'],
  ['chance','gradual','明るいうちに帰ろう。','歩いているうちに暗くなった。','Một bên là tranh thủ về khi trời sáng, bên kia là nhận ra trời đã tối trong lúc đi.'],
  ['recent','stage','今、駅に着いたばかりだ。','今、駅に着いたところだ。','Cả hai đều được lúc vừa tới ga. ばかり cho phép độ trễ theo cảm nhận, ところ nhấn vào sát mốc.'],
  ['wanthelp','wantpermit','説明してもらいたい。','説明させてもらいたい。','Câu đầu nhờ người kia giải thích, câu sau xin để chính mình giải thích.'],
  ['choose','arranged','転勤することにした。','転勤することになった。','Câu đầu nhấn vào quyết định của mình. Câu sau báo kết quả đã được sắp xếp.'],
  ['make','become','部屋を暖かくした。','部屋が暖かくなった。','Câu đầu có người chủ động làm ấm phòng. Câu sau nhìn vào căn phòng đã ấm lên.'],
  ['look','typical','子供っぽい話し方だ。','子供らしい話し方だ。','Câu đầu có thể chê cách nói non nớt. Câu sau nói cách nói đúng với lứa tuổi trẻ em.'],
  ['unchanged','neglect','ドアを開けたままにした。','ドアを開けっぱなしにした。','Cả hai diễn tả cửa để mở. Câu sau thường gợi sự lơ là.'],
];
