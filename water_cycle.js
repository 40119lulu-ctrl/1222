// 國小四年級水循環主線設定（12 題不重複、3 位 Boss、三階段地圖）
const WC_STAGES = [
  {
    key: 'cracked',
    label: '乾裂',
    mapTitle: '第一階段：乾裂大地',
    bossName: '烈日炎魔',
    bossColor: '#ef4444',
    hp: 2,
    intro: '水滴王國連續無雨，土地龜裂、枯樹低垂。「烈日炎魔」把湖水烤乾了！答對 2 題水循環考驗，喚回第一道水氣。',
    clearText: '烈日炎魔化作熱氣消散！水蒸氣升空，裂縫開始出現水窪與嫩芽，地圖進入「修復」階段！'
  },
  {
    key: 'repair',
    label: '修復',
    mapTitle: '第二階段：修復萌芽',
    bossName: '暴風雲怪',
    bossColor: '#64748b',
    hp: 2,
    intro: '小草冒出頭了，但「暴風雲怪」把水氣困在半空不讓它凝結成雲！答對 2 題，幫雲朵聚集起來。',
    clearText: '暴風雲怪被淨化了！厚實的白雲聚攏並降下甘霖，地圖邁向最後的「回歸正常」！'
  },
  {
    key: 'normal',
    label: '回歸正常',
    mapTitle: '第三階段：回歸正常',
    bossName: '乾旱石像',
    bossColor: '#a16207',
    hp: 2,
    intro: '最後的守護者「乾旱石像」堵住了山谷溪流！答對 2 題，讓雨水順著河流回到大海，完成循環。',
    clearText: '乾旱石像碎裂成清泉！河流奔騰、森林翠綠、彩虹高掛，水滴王國徹底回歸正常！'
  }
];

const WC_QUESTIONS = [
  { q: '太陽照在海洋與湖泊上，液態水變成水蒸氣升到空中，叫做什麼？', o: ['凝結', '蒸發', '降水', '融化'], a: 1, h: '受熱變氣體往上跑。' },
  { q: '植物葉子把水分變成水蒸氣散發到空氣中，這叫做什麼？', o: ['蒸散', '滲透', '結冰', '沉澱'], a: 0, h: '和植物葉片有關的水氣散發。' },
  { q: '水蒸氣升到高空遇冷，變成小水滴聚集成雲，叫做什麼？', o: ['蒸發', '凝結', '沸騰', '昇華'], a: 1, h: '氣體遇冷變回小水滴。' },
  { q: '雲裡的小水滴變重後掉回地面（如雨、雪、冰雹），統稱什麼？', o: ['蒸發', '凝結', '降水', '蒸散'], a: 2, h: '從天空落下的水。' },
  { q: '下列哪一種現象「不是」降水？', o: ['下雨', '下雪', '起霧', '下冰雹'], a: 2, h: '霧是懸浮在近地面的小水滴。' },
  { q: '推動地球水循環最主要的能量來源是什麼？', o: ['太陽的熱能', '月亮的引力', '地震', '潮汐發電'], a: 0, h: '沒有它，水就很難蒸發。' },
  { q: '雨水降落後順著山坡流進溪流、再回到大海，叫做什麼？', o: ['蒸散', '地表徑流', '凝結', '凍結'], a: 1, h: '在地面流動匯集的過程。' },
  { q: '冰冷飲料杯外壁冒出水珠，是水循環中的哪一種現象？', o: ['蒸發', '降水', '凝結', '融化'], a: 2, h: '空氣中水氣碰到冰面變水珠。' },
  { q: '放晴後操場水窪慢慢變乾，水主要去了哪裡？', o: ['蒸發到空氣中', '變成石頭', '全部消失不見', '被風吹成沙'], a: 0, h: '變成了看不見的水蒸氣。' },
  { q: '高山氣溫在 0°C 以下時，雲中水滴較可能以什麼形式降落？', o: ['水蒸氣', '雪或冰雹', '露水', '彩虹'], a: 1, h: '低溫會讓水結冰。' },
  { q: '雨水滲入土壤與岩縫後，儲存在地底下的水叫做什麼？', o: ['地下水', '雲海', '冰川', '海嘯'], a: 0, h: '藏在地底的水層。' },
  { q: '水循環對地球生命最重要的意義是什麼？', o: ['讓海洋乾涸', '讓水能重複利用', '讓氣溫永遠不變', '阻止下雨'], a: 1, h: '循環更新、生生不息。' }
];

const WC_EVENT_BONUS = 150;
let wcDeck = [], wcCursor = 0, wcStage = 0, wcBossHp = 2, wcCurQ = null, wcStoryMode = 'intro', wcFeedback = '', wcFeedbackOk = false, wcAnswered = 0;
let wcEventCompleted = false, wcEventClaimed = false;
const WC_PROLOGUE_SCRIPT = [
  { phase: 'self_0', speaker: '你', text: '這個用的零用錢全花完了...', btn: '下一句', color: '#3b6fd8' },
  { phase: 'self_1', speaker: '你', text: '糟糕,這個月還有5天,我的人生到此為止了嗎...', btn: '下一句', color: '#3b6fd8' },
  { phase: 'self_2', speaker: '你', text: '嗯?前面的人在討論什麼?', btn: '和雲朵姊姊對話', color: '#3b6fd8' },
  { phase: 'cloud_q', speaker: '雲朵姊姊', text: '想要知道我在聊什麼?先回答我的問題吧!', btn: '開始答題', color: '#8e5bd1' },
  { phase: 'cloud_tip', speaker: '雲朵姊姊', text: '最近教學樓那邊有活動,完成後主辦方會給錢,聽說可以一直拿!', btn: '下一句', color: '#8e5bd1' },
  { phase: 'hero_go', speaker: '你', text: '納尼 , 哪有這麼好的事,但不去白不去 ,還是去看看吧', btn: '前往教學樓', color: '#e8833a' }
];
let wcPrologueIdx = 0;
let wcInPrologueQuiz = false;

function wcShuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function wcStartCampaign() {
  wcDeck = wcShuffle(WC_QUESTIONS);
  wcCursor = 0;
  wcStage = 0;
  wcBossHp = WC_STAGES[0].hp;
  wcAnswered = 0;
  wcFeedback = '';
  wcStoryMode = 'intro';
  if (typeof syncStageVisuals === 'function') syncStageVisuals(0);
}

function wcNextQuestion() {
  if (wcCursor >= wcDeck.length) return null;
  wcCurQ = wcDeck[wcCursor++];
  return wcCurQ;
}

function wcQuestBannerText() {
  if (!wcEventCompleted) {
    return '主線活動：教學樓「水循環特展」進行中！擊敗 3 位 Boss 可拿 ' + WC_EVENT_BONUS + ' 金幣';
  }
  if (!wcEventClaimed) {
    return '主線完成！快回教學樓門口按 F 領取 ' + WC_EVENT_BONUS + ' 金幣獎勵';
  }
  return '主線已通關（可隨時回教學樓再挑戰練功）';
}