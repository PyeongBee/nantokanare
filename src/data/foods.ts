/**
 * 치이카와 먹방: 음식 소개 콘텐츠.
 * 어떤 화에 나왔는지는 DB 의 음식 태그(category = 'food')에서 읽고, 여기에는 읽을거리만 둔다.
 * 키는 태그의 한글 이름(name_ko). 새 소개를 쓰려면 항목 하나를 추가하면 된다.
 */

export type FoodOrigin = "japanese" | "adopted" | "foreign" | "unsorted";

export const ORIGIN_LABEL: Record<FoodOrigin, string> = {
  japanese: "일본 음식",
  adopted: "일본식으로 자리 잡은 음식",
  foreign: "다른 나라 음식",
  unsorted: "분류 전",
};

const ORIGIN_NAMES: Record<Exclude<FoodOrigin, "unsorted">, string[]> = {
  japanese: [
    "주먹밥", "흰쌀밥", "타코야키", "유부우동", "후리카케", "단팥죽", "메밀국수", "시메사바", "초밥",
    "밤만쥬", "찹쌀떡", "경단", "작은경단", "어묵탕", "다시마과자",
  ],
  adopted: [
    "라멘", "푸딩", "까르메라", "카레", "오므라이스", "함박스테이크", "크로켓", "야키소바",
    "케첩파스타", "멜론소다",
  ],
  foreign: ["탕후루", "타코스", "데킬라", "부리토", "달고나"],
};

export function originOf(name: string): FoodOrigin {
  for (const [origin, names] of Object.entries(ORIGIN_NAMES)) {
    if (names.includes(name)) return origin as FoodOrigin;
  }
  return "unsorted";
}

export interface FoodGuide {
  nameJp: string;
  reading: string;
  emoji: string;
  /** 목록 카드와 메인 띠에 보이는 한 줄 */
  hook: string;
  inChiikawa?: string;
  history: string[];
  today: string[];
  /** 순서가 있는 먹는 법 (있을 때만) */
  howTo?: { title: string; body: string }[];
  videos: { youtubeId: string; title: string }[];
  sources: { label: string; url: string }[];
}

export const FOOD_GUIDES: Record<string, FoodGuide> = {
  라멘: {
    nameJp: "ラーメン",
    reading: "라-멘",
    emoji: "🍜",
    hook: "산더미 숙주와 마늘, 치이카와의 '郎'",
    inChiikawa:
      "작중 라멘 가게 '郎'은 주문 방식과 간판 색 때문에 도쿄의 '라멘 지로'가 모티브로 알려져 있어요. 작가 나가노가 지로 카메이도점에 그림 색지를 선물하기도 했어요.",
    history: [
      "중국식 면 요리가 일본에 들어와 지역마다 다른 음식으로 자랐어요.",
      "라멘 지로는 1968년 도쿄에서 야마다 타쿠미가 시작했어요. 진한 돼지뼈 간장 국물, 굵은 면, 두꺼운 고기, 산처럼 쌓은 채소가 특징이에요.",
      "가게에서 배워 독립한 직계점 말고도, 스타일을 따라 한 '지로계' 가게가 전국에 많아요.",
    ],
    today: [
      "양이 많기로 유명해서 처음이라면 작은 사이즈를 고르는 게 안전해요.",
      "파르코의 공식 콜라보 가게 'ちいかわラーメン 豚'에서는 미니·소·대 사이즈로 즐길 수 있어요. 2026년 4월 기사 기준 이케부쿠로·시부야·나고야·신사이바시·히로시마 5곳이며, 방문 전 공식 안내를 확인하세요.",
    ],
    howTo: [
      { title: "식권 사기", body: "가게에 들어가 식권을 먼저 사요." },
      { title: "콜 하기", body: "면이 나올 때쯤 \"ニンニク入れますか？\"(마늘 넣을까요?)라고 물으면 토핑을 말해요." },
      { title: "토핑 고르기", body: "ヤサイ(채소) · ニンニク(마늘) · アブラ(비계) · カラメ(간장 진하게). 더 많이는 'マシ'." },
      { title: "남기지 않고, 닦고 나가기", body: "먹을 만큼만 올리고, 다 먹으면 자리를 닦아요." },
    ],
    videos: [
      { youtubeId: "1uGtL5OsJ68", title: "라멘 지로 초보자 공략 (시나가와점)" },
      { youtubeId: "2ktgonUyFBQ", title: "첫 지로계 라멘 도전" },
    ],
    sources: [
      { label: "KAI-YOU: 콜라보와 '郎'의 모티브", url: "https://kai-you.net/article/82609" },
      { label: "KAI-YOU: 작가의 색지 선물", url: "https://kai-you.net/article/88993" },
      { label: "DIME: 지로계의 역사", url: "https://dime.jp/genre/1933797/" },
      { label: "aumo: 주문 방법과 가게 규칙", url: "https://aumo.jp/articles/427449" },
      { label: "いこーよ: ちいかわラーメン 豚", url: "https://report.iko-yo.net/articles/30807" },
    ],
  },
  푸딩: {
    nameJp: "プリン",
    reading: "푸린",
    emoji: "🍮",
    hook: "단단해야 맛있다? 일본식 '프린'",
    history: [
      "뿌리는 영국의 찜 요리 '푸딩'이에요. 메이지 시대에 커스터드 푸딩이 들어온 뒤 일본식 디저트 'プリン'으로 따로 발전했어요.",
      "1972년 글리코가 컵 푸딩을 내놓았고, 1974년 '푸치(プッチン) 프린'으로 이름을 바꿔 국민 간식이 됐어요.",
    ],
    today: [
      "부드러운 푸딩이 오래 유행하다가, 요즘은 옛 다방풍의 '단단한 푸딩(固めプリン)'이 다시 인기예요. 편의점에도 모서리가 선 제품이 나왔어요.",
    ],
    videos: [
      { youtubeId: "xhe9buLR0kk", title: "다방 맛 레트로 푸딩 만들기" },
      { youtubeId: "e1QCU7rGTSI", title: "옛날식 단단한 푸딩 만들기" },
    ],
    sources: [
      { label: "現代ビジネス: 일본 푸딩의 흐름", url: "https://gendai.media/articles/-/164724" },
      { label: "サライ: 푸치 프린의 역사", url: "https://serai.jp/?p=1040914" },
      { label: "PRESIDENT: 단단한 푸딩 유행", url: "https://president.jp/articles/-/48127" },
    ],
  },
  까르메라: {
    nameJp: "チャルメラ",
    reading: "차루메라",
    emoji: "🍜",
    hook: "하치와레가 이름을 잘못 읽은 그 봉지라멘",
    inChiikawa:
      "5화에서 하치와레가 봉지라멘을 가져와 이름을 '까리메라(チャリメラ)'라고 잘못 읽어요. 치이카와는 고쳐 줄지 망설이고, 둘은 끓여서 같이 먹어요. 후편에서 하치와레가 쑥스러워하며 진짜 이름 '까르메라(チャルメラ)'를 말하고 함께 웃어요.",
    history: [
      "일본 묘조식품(明星食品)이 1966년에 내놓은 인스턴트 봉지라멘이에요. 포장마차 라멘 맛을 집에서 즐긴다는 컨셉이에요.",
      "이름은 포장마차 라멘 장수가 불던 피리 '차루메라'에서 왔어요. 포르투갈어 charamela가 어원이에요.",
    ],
    today: [
      "가리비 육수와 따로 넣는 '나무열매 스파이스(木の実のスパイス)'가 대표 특징이에요.",
      "치이카와와는 2023년부터 콜라보 패키지와 TV 광고를 했고, 미니컵 라면도 나왔어요. 콜라보 상품은 기간에 따라 구하기 어려울 수 있어요.",
    ],
    videos: [
      { youtubeId: "PyIPtKpds3w", title: "치이카와 콜라보 광고 '차리메라' 편" },
      { youtubeId: "A2Sx4H1mf5A", title: "콜라보 광고 2탄 '가리비 삼중주' 편" },
      { youtubeId: "8dxyZHb3xmg", title: "치이카와 콜라보 라면 끓여 먹어 보기" },
    ],
    sources: [
      { label: "appbank: 5화 내용", url: "https://www.appbank.net/2023/01/25/chiikawa/2384282.php" },
      { label: "All About: 차루메라의 역사", url: "https://news.allabout.co.jp/articles/o/128197/" },
      { label: "bestcalendar: 발매일과 이름의 유래", url: "https://bestcalendar.jp/dates/kinenbi/129665" },
      { label: "アニメ!アニメ!: 치이카와 콜라보", url: "https://anime.eiga.com/news/120509/" },
    ],
  },
  주먹밥: {
    nameJp: "おにぎり",
    reading: "오니기리",
    emoji: "🍙",
    hook: "천 년 넘게 손에 쥐고 먹은 밥",
    history: [
      "8세기 초 『常陸国風土記』에 '握飯'이라는 기록이 있어요.",
      "헤이안 시대의 '돈지키(屯食)'를 거쳐, 전국 시대에는 병사의 식량으로 쓰였어요.",
    ],
    today: [
      "편의점 대표 메뉴이고, 최근에는 갓 쥔 오니기리를 파는 전문점이 늘고 해외에서도 인기를 얻고 있어요.",
    ],
    videos: [],
    sources: [
      { label: "GetNavi: 오니기리의 역사", url: "https://getnavi.jp/cuisine/1001193/" },
      { label: "All About: 오니기리 전문점", url: "https://allabout.co.jp/gm/gc/488569/" },
    ],
  },
};
