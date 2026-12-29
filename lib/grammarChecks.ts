import { questionsFor, type GrammarLesson, type Question } from './grammar';

// One original pair per review sheet. The star index is zero-based.
// Anchor each item to the point so review links still work after a reordering.
type Exercise = [
  source:string, point:string, before:string, pieces:string[], star:number, after:string, translation:string, reason:string,
  secondPoint:string, context:string, blank:string, vi:string, choices:[string,string][]
];
const exercises:Exercise[]=[
  ['01–02','tell','先生に、',['明日は','遅れない','ように','言われた'],2,'。','Tôi được thầy dặn ngày mai đừng đến trễ.','明日は mở nội dung được dặn. 遅れない nối với ように rồi đến động từ thuật lời ở bị động.',
    'tara','友達を駅まで迎えに行きます。着いてから連絡してほしいです。','駅に着い_、電話してください。','Khi tới ga thì hãy gọi điện cho tôi.',
    [['たら','Mốc đến ga phải xảy ra trước yêu cầu gọi điện.'],['ても','Dù đến ga không nêu đúng điều kiện gọi.'],['たり','Dạng liệt kê không kết nối một mốc với lời nhờ.'],['たまま','Giữ nguyên trạng thái không phù hợp với chỉ dẫn về thời điểm.']]],
  ['05–06','as','この箱は',['説明書','の','とおりに','組み立てて'],2,'ください。','Xin hãy lắp chiếc hộp này theo sách hướng dẫn.','説明書 là danh từ nên thêm の trước とおりに. 組み立てて nối với ください.',
    'source','朝のニュースで天気予報を見ました。','予報_、午後から雪だそうです。','Theo dự báo thì nghe nói từ chiều sẽ có tuyết.',
    [['によると','予報 là nguồn của thông tin kết thúc bằng そうです.'],['に対して','Không có thái độ hướng tới bản dự báo.'],['のために','Bản dự báo không làm tuyết rơi.'],['について','Không phải bàn về bản dự báo mà là dẫn nguồn tin.']]],
  ['07–08','only','弟は',['ゲーム','を','して','ばかり'],1,'いる。','Em trai tôi cứ chơi game suốt.','ゲーム là tân ngữ của する nên theo sau là を. してばかりいる chỉ lặp đi lặp lại.',
    'recall','さっき集合時間を聞いたのに、もう忘れてしまいました。友達にもう一度聞きます。','「明日は何時に集まるんだ_？」','Mai mình tập trung mấy giờ ấy nhỉ?',
    [['っけ','Người hỏi từng biết giờ nhưng đã quên.'],['みたい','Sau んだ không nối trực tiếp với みたい.'],['っていう店','Không giới thiệu tên quán.'],['たって','Không có quan hệ nhượng bộ ở đây.']]],
  ['09–10','less','この町の冬は',['北海道','ほど','寒く','ない'],1,'。','Mùa đông ở thị trấn này không lạnh bằng Hokkaido.','北海道 là mốc, ほど đứng sau mốc. 寒くない khép lại so sánh phủ định.',
    'without','朝は寝坊しました。パンもご飯も口にしませんでした。','朝食を食べ_家を出ました。','Tôi ra khỏi nhà mà không ăn sáng.',
    [['ずに','食べる bỏ る, thêm ずに diễn tả bỏ qua bữa sáng.'],['たまま','Hàm ý đã ăn, trái với câu trước.'],['切って','Nghĩa là ăn sạch, trái với thông tin không đụng tới đồ ăn.'],['始めて','Nghĩa là bắt đầu ăn.']]],
  ['11–12','each','私たちは',['この橋','を','渡る','たびに'],2,'海を見る。','Cứ mỗi lần đi qua cây cầu này chúng tôi lại ngắm biển.','橋を là nơi đi qua. 渡る giữ thể từ điển trước たびに.',
    'thanks','道に迷った時、近所の方が駅まで案内してくれました。','その方_、電車に間に合いました。','Nhờ người đó tôi đã kịp chuyến tàu.',
    [['のおかげで','Người nói ghi nhận sự giúp đỡ đem lại kết quả tốt.'],['のせいで','Quy lỗi không hợp lời cảm ơn.'],['の間に','Người đó không phải khoảng thời gian.'],['のたびに','Không có dịp lặp đi lặp lại.']]],
  ['13–14','chance','この料理は',['熱い','うちに','食べて','みて'],1,'ください。','Hãy thử ăn món này lúc còn nóng.','熱い bổ nghĩa trực tiếp cho うち. Sau に là 食べてみてください, lời mời thử món.',
    'recent','今朝、新しいパソコンが届きました。まだ使い方が分かりません。','今朝届いた_です。','Máy mới được giao sáng nay.',
    [['ばかり','届いた là dạng quá khứ, mốc giao máy còn rất gần.'],['ながら','ながら cần gốc ます và hai việc song song.'],['ように','Không có lời dặn hoặc mục tiêu theo sau.'],['たびに','Không có việc lặp lại, cần Vる trước たびに.']]],
  ['15–16','audience','これは',['日本語','の','初心者','向けの'],2,'本です。','Đây là cuốn sách cho người mới học tiếng Nhật.','日本語の bổ nghĩa cho 初心者. Cụm 初心者向けの đứng trước 本.',
    'middle','発表はまだ終わっていませんでした。突然、会場が暗くなりました。','発表の_、停電したのです。','Đúng giữa buổi trình bày thì mất điện.',
    [['最中に','Buổi trình bày đang diễn ra khi có sự cố.'],['あとで','Buổi trình bày chưa kết thúc.'],['前に','Phát biểu đã bắt đầu.'],['かわりに','Mất điện không phải việc thay thế bài trình bày.']]],
  ['17–18','notalways','値段が',['高い','商品が','必ずしも','良いとは'],2,'限らない。','Sản phẩm giá cao chưa chắc đã tốt.','値段が高い bổ nghĩa cho 商品. Sau 商品が là 必ずしも, đi cùng 良いとは限らない.',
    'noother','終電はもう出ました。バスもタクシーもありません。','家まで歩く_。','Chỉ còn cách đi bộ về nhà.',
    [['しかない','Các cách đi khác đã bị loại trừ.'],['っこない','Không gắn sau 歩く và mang nghĩa phủ nhận khả năng.'],['くせに','Không trách ai hành xử trái dự kiến.'],['気味だ','Không diễn tả tình trạng hơi có dấu hiệu gì.']]],
];
export function checksFor(unit:GrammarLesson):Question[]{
  const bank=questionsFor(unit);
  const result:Question[]=[];
  for(const [source,id,before,pieces,star,after,vi,reason,id2,context,blank,translation,choices] of exercises){
    const first=bank.find(q=>q.point===id);
    const second=bank.find(q=>q.point===id2);
    if(first){
      const ja=before+pieces.join('')+after;
      const answer=pieces[star];
      const order=pieces.map((_,i)=>'Vị trí '+(i+1)+' · '+reason);
      result.push({...first,id:id+'-star',kind:'star',star,answer,order:pieces,usage:reason,
        context:'Ôn '+source+'\n'+before+pieces.map((_,i)=>i===star?'★':'＿＿').join(' ')+after,
        example:{ja,vi,answer,ruby:ja,offset:before.length+pieces.slice(0,star).join('').length},
        options:[2,0,3,1].map(i=>({text:pieces[i],reason:order[i]}))});
    }
    if(second){
      const answer=choices[0][0];
      const ja=blank.replace('_',answer);
      const shift=(result.length+Number(source.slice(0,2))+1)%4;
      result.push({...second,id:id2+'-passage',kind:'passage',context:'Ôn '+source+'\n'+context,
        answer,usage:choices[0][1],example:{ja,vi:translation,answer,offset:blank.indexOf('_'),ruby:ja},
        options:choices.slice(shift).concat(choices.slice(0,shift)).map(([text,reason])=>({text,reason}))});
    }
  }
  return result;
}
export function lessonBank(unit:GrammarLesson){
  return questionsFor(unit).concat(checksFor(unit));
}
