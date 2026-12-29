import type { LearningQuizItem } from '../components/LearningQuizPlayer';

type Module = 'verb-forms' | 'keigo';
type Drill = [string, string, string, [string, string, string, string], number, string];
const drills: Record<Module, Drill[]> = {
  'verb-forms': [
    ['ta', 'この小説を一度＿＿＿ことがあります。', 'Tôi đã từng đọc cuốn tiểu thuyết này một lần.',
      ['読む', '読んで', '読んだ', '読もう'], 3, 'Kinh nghiệm trong quá khứ dùng Vたことがある. 読む đổi đuôi む thành んだ.'],
    ['nai', 'ここでは写真を＿＿＿でください。', 'Xin đừng chụp ảnh ở đây.',
      ['撮らない', '撮りない', '撮って', '撮る'], 1, 'Mẫu ないでください dùng thể phủ định ngắn. 撮る thuộc nhóm I nên đổi る thành らない.'],
    ['dictionary', '毎晩、＿＿＿前に歯を磨きます。', 'Tối nào tôi cũng đánh răng trước khi đi ngủ.',
      ['寝た', '寝よう', '寝て', '寝る'], 4, 'Động từ đứng trước 前に ở dạng từ điển. 寝る前に nghĩa là trước khi đi ngủ.'],
    ['volitional', '「明日の朝、駅で＿＿＿よ」「うん、そうしよう。」', 'Sáng mai mình gặp nhau ở ga nhé. Ừ, nhất trí.',
      ['会える', '会おう', '会った', '会えば'], 2, 'Lời rủ thân mật dùng thể ý chí. 会う chuyển thành 会おう（あおう）.'],
    ['imperative', '監督が選手に「最後まで＿＿＿！」と命令した。', 'Huấn luyện viên ra lệnh cho vận động viên chạy đến cùng.',
      ['走ろう', '走るな', '走れ', '走れば'], 3, '走る thuộc nhóm I. Thể mệnh lệnh là 走れ（はしれ）, còn 走るな là cấm chạy.'],
    ['prohibitive', '「危ない！そこに＿＿＿！」', 'Nguy hiểm! Đừng vào đó!',
      ['入るな', '入れ', '入ろう', '入った'], 1, 'Lời cấm trực tiếp dùng động từ dạng từ điển đi với な. 入るな đọc là はいるな.'],
    ['passive', '弟に大切なカメラを＿＿＿、とても困りました。', 'Tôi rất khổ sở vì bị em trai làm hỏng chiếc máy ảnh quý.',
      ['壊して', '壊させて', '壊れて', '壊されて'], 4, 'Người chịu ảnh hưởng làm chủ đề, người gây ra hành động đi với に. 壊す chuyển sang bị động là 壊される rồi nối bằng て.'],
    ['causative', '母は弟に自分の部屋を＿＿＿。', 'Mẹ bắt em trai tôi tự dọn phòng mình.',
      ['掃除しました', '掃除させました', '掃除されました', '掃除できました'], 2, 'Người được yêu cầu làm việc đi với に. Thể sai khiến của 掃除する là 掃除させる.'],
    ['potential', '練習のおかげで、今は一人でプールで＿＿＿ようになった。', 'Nhờ luyện tập, giờ tôi đã có thể tự bơi ở bể bơi. Chọn thể khả năng của 泳ぐ.',
      ['泳がせる', '泳げる', '泳いだ', '泳ごう'], 2, '泳ぐ thuộc nhóm I. Đổi ぐ thành げる để diễn tả khả năng bơi.'],
    ['ba', 'このボタンを＿＿＿、切符が出ます。', 'Nếu bấm nút này, vé sẽ được in ra. Dùng điều kiện ば.',
      ['押した', '押して', '押せば', '押そう'], 3, '押す đổi す thành せ rồi thêm ば. Vế sau nêu kết quả khi bấm nút.'],
    ['ta', '京都に＿＿＿とき、駅で友達に会った。', 'Khi đã đến Kyoto, tôi gặp bạn ở ga. Chọn thể た của 着く.',
      ['着いた', '着いて', '着こう', '着けば'], 1, '着く thuộc nhóm I, đuôi く đổi thành いた. 着いた biểu thị đã đến nơi.'],
    ['nai', '明日は早いから、今夜は夜更かしを＿＿＿つもりだ。', 'Mai phải dậy sớm nên tối nay tôi định không thức khuya.',
      ['する', 'して', 'しよう', 'しない'], 4, 'Dùng ないつもりだ cho dự định không làm gì. Thể phủ định của する là しない.'],
    ['dictionary', '私の趣味は山に＿＿＿ことです。', 'Sở thích của tôi là leo núi. Chọn thể từ điển.',
      ['登った', '登る', '登って', '登ろう'], 2, 'Danh từ hóa hành động bằng động từ dạng từ điển và こと. 登る nghĩa là leo.'],
    ['volitional', '今日は早く＿＿＿と思っています。', 'Hôm nay tôi định về sớm. Dùng thể ý chí của 帰る.',
      ['帰って', '帰れば', '帰ろう', '帰れ'], 3, '帰る thuộc nhóm I. Thể ý chí 帰ろう kết hợp với と思っています để nói về dự định.'],
    ['imperative', '隊長が「全員、すぐにここから＿＿＿！」と命令した。', 'Đội trưởng ra lệnh cho tất cả lập tức chạy khỏi đây. Dùng thể mệnh lệnh.',
      ['逃げろ', '逃げるな', '逃げれば', '逃げた'], 1, '逃げる thuộc nhóm II. Bỏ る rồi thêm ろ để ra lệnh trực tiếp.'],
    ['prohibitive', '工場の壁に「機械に＿＿＿」と書いてある。', 'Trên tường nhà máy có ghi “Cấm chạm vào máy”.',
      ['触れ', '触ろう', '触った', '触るな'], 4, 'Thêm な sau dạng từ điển 触る để cấm chạm vào vật.'],
    ['passive', '私は帰り道で犬に手を＿＿＿。', 'Trên đường về, tôi bị chó cắn vào tay.',
      ['かませた', 'かまれた', 'かんだ', 'かめた'], 2, 'かむ chuyển sang bị động là かまれる. Dùng 犬に để nêu tác nhân.'],
    ['causative', '先生は生徒に教科書を声に出して＿＿＿。', 'Giáo viên yêu cầu học sinh đọc to sách giáo khoa.',
      ['読めました', '読まれました', '読ませました', '読みました'], 3, '読む chuyển sang sai khiến là 読ませる. Người thực hiện việc đọc được đánh dấu bằng に.'],
  ],
  keigo: [
    ['teineigo', '初対面の人に丁寧に話します。「私は毎朝七時に＿＿＿。」', 'Bạn nói lịch sự với người mới gặp rằng sáng nào mình cũng dậy lúc bảy giờ.',
      ['起きる', '起きろ', '起きます', '起きよう'], 3, '丁寧語 dùng đuôi ます để nói lịch sự với người nghe. 起きる bỏ る rồi thêm ます.'],
    ['uchisoto', '取引先に自社の部長のことを話す。「部長の田中は午後に＿＿＿。」', 'Nói với đối tác rằng trưởng phòng Tanaka bên mình sẽ quay về vào buổi chiều.',
      ['お戻りになる', 'お戻りになります', '戻られます', '戻ります'], 4, 'Khi nói với người ngoài, dùng cách nói lịch sự trung tính cho hành động của cấp trên bên mình.'],
    ['sonkeigo', '先生、この資料をもう＿＿＿か。', 'Thưa thầy, thầy đã xem tài liệu này chưa ạ? Dùng tôn kính ngữ.',
      ['ご覧になりました', '拝見しました', '見せました', 'お目にかかりました'], 1, 'Chủ thể xem là thầy giáo. Tôn kính ngữ của 見る là ご覧になる.'],
    ['special-verbs', '社長は会議で何と＿＿＿か。', 'Giám đốc đã nói gì trong cuộc họp? Chọn động từ tôn kính đặc biệt của 言う.',
      ['申しました', 'おっしゃいました', '伺いました', 'いたしました'], 2, '言う ở dạng tôn kính là おっしゃる. Dạng quá khứ lịch sự là おっしゃいました.'],
    ['teineigo', '受付で丁寧に答えます。「会議室は二階に＿＿＿。」', 'Ở quầy tiếp tân, bạn trả lời một cách lịch sự rằng phòng họp ở tầng hai.',
      ['ある', 'いる', 'あります', 'います'], 3, 'Dùng ある cho vị trí của phòng họp. Dạng lịch sự hiện tại là あります.'],
  ],
};

function revise(q: LearningQuizItem): LearningQuizItem {
  if (q.editedContent) return q;
  const replaceOption = (id: string, text: string) => q.options.map(o => o.id === id ? { ...o, text } : o);
  switch (q.id) {
    case 'q-verb-001': return { ...q, promptVi: 'Xin lỗi, cho tôi mượn cây bút đó một chút nhé.',
      distractorReasonsVi: { ...q.distractorReasonsVi, '2': '貸す kết thúc bằng す. Dạng って thường gặp ở động từ nhóm I đuôi う, つ, る và ngoại lệ 行く.' } };
    case 'q-verb-003': return { ...q, promptJa: '田中さんは刺身が＿＿＿でしょうか。',
      promptVi: 'Liệu anh Tanaka có ăn được sashimi không? Chọn thể khả năng chuẩn trong văn viết.',
      options: replaceOption('3', '食べる (たべる)') };
    case 'q-verb-005': return { ...q, promptJa: '私は先生に命じられ、みんなの前で失敗の理由を無理に＿＿＿。',
      promptVi: 'Thầy bắt tôi phải nói trước cả lớp về lý do mình thất bại.' };
    case 'q-keigo-001': return { ...q, topicId: 'kenjougo', promptVi: 'Thưa quý khách, để tôi xách hành lý giúp ạ.' };
    case 'q-keigo-002': return { ...q, promptJa: '（取引先からの電話で）申し訳ございません。山田はただいま席を＿＿＿。',
      promptVi: 'Khi đối tác gọi đến, bạn trả lời rằng anh Yamada bên công ty mình hiện không có ở bàn làm việc.' };
    case 'q-keigo-003': return { ...q, options: replaceOption('2', '拝見しました'),
      explanationVi: 'Người xem là học trò. Dùng khiêm nhường ngữ 拝見する của 見る, chia quá khứ lịch sự thành 拝見しました.' };
    default: return q;
  }
}

export function reviewGrammar(module: Module, source: LearningQuizItem[]): LearningQuizItem[] {
  const counts = new Map<string,number>();
  const extra = drills[module].map(([topic, promptJa, promptVi, answers, number, explanationVi]) => {
    const count = (counts.get(topic) ?? 0) + 1;
    counts.set(topic, count);
    return {
      id: 'practice-' + module + '-' + topic + (count > 1 ? '-' + count : ''),
      ...(module === 'keigo' ? { topicId: topic } : { formId: topic }),
      promptJa, promptVi, explanationVi, correctOptionId: String(number),
      options: answers.map((text, i) => ({ id: String(i + 1), text })),
    };
  });
  const ids = new Set(source.map(q => q.id));
  return [...source.map(revise), ...extra.filter(q => !ids.has(q.id))];
}
