/**
 * 음식 사진. 모두 위키미디어 커먼스의 파일이며, 저작자와 라이선스를 화면에 표시해야 한다.
 * 첫 번째 사진이 목록 카드의 대표 사진이 된다. 키는 태그의 한글 이름(name_ko).
 */
export interface FoodPhoto {
  /** 커먼스 파일 이름 ("File:" 제외) */
  file: string;
  author: string;
  license: string;
  caption: string;
}

export const photoUrl = (p: FoodPhoto, width = 640) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.file)}?width=${width}`;

export const photoPage = (p: FoodPhoto) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.file)}`;

export const FOOD_PHOTOS: Record<string, FoodPhoto[]> = {
  "라멘": [
    { file: "Ramen Jiro 02.jpg", author: "Douglas Perkins", license: "CC BY 4.0", caption: "라멘 지로의 라멘" },
    { file: "Ramen.tokyo.Jiro.png", author: "Tkoramen", license: "CC0", caption: "숙주를 걷어 올린 지로 라멘" },
  ],
  "푸딩": [
    { file: "Pudding - プリン - Flickr - Kanko.jpg", author: "Kanko*", license: "CC BY 2.0", caption: "캐러멜을 얹은 푸딩" },
    { file: "Ezaki Glico Pucchin Pudding.jpg", author: "Tokumeigakarinoaoshima", license: "CC BY-SA 4.0", caption: "글리코 푸치 프린" },
  ],
  "까르메라": [
    { file: "カルメ焼き Pcs34560 IMG8048.jpg", author: "pcs34560", license: "Public domain", caption: "포장해 파는 카루메야키" },
    { file: "Karume-yaki stall by Another side of yukita in Asakusa.jpg", author: "Another side of yukita", license: "CC BY 2.0", caption: "아사쿠사의 카루메야키 노점" },
  ],
  "주먹밥": [
    { file: "Onigiri 001.jpg", author: "Ocdp", license: "CC0", caption: "김을 두른 삼각 오니기리" },
    { file: "Onigiri 002.jpg", author: "Ocdp", license: "CC0", caption: "둥글게 쥔 오니기리" },
  ],
  "흰쌀밥": [
    { file: "Ceramic bowl full of white rice.jpg", author: "epSos.de", license: "CC BY 2.0", caption: "흰쌀밥" },
  ],
  "탕후루": [
    { file: "Tanghulu sold in Yokohasma Chinatown.jpg", author: "Yoshi Canopus", license: "CC0", caption: "요코하마 차이나타운의 탕후루" },
  ],
  "경단": [
    { file: "Mitarashi Dango at Kyoto.jpg", author: "Kykk wiki", license: "CC0", caption: "교토의 미타라시 당고" },
  ],
  "타코야키": [
    { file: "Takoyaki dish.jpg", author: "sayo ts", license: "CC0", caption: "타코야키" },
  ],
  "카레": [
    { file: "Beef curry rice 003.jpg", author: "Ocdp", license: "CC0", caption: "비프 카레라이스" },
  ],
  "야키소바": [
    { file: "Yakisoba Houhi.jpg", author: "Kykk wiki", license: "CC0", caption: "야키소바" },
  ],
  "오므라이스": [
    { file: "Omurice with Demi-glace Sause in Osaka, Japan.jpg", author: "高砂の浦", license: "CC0", caption: "오사카의 오므라이스" },
  ],
  "소고기 전골": [
    { file: "Gyu-nabe.jpg", author: "UE-PON2600", license: "CC BY-SA 3.0", caption: "소고기 전골(규나베)" },
  ],
  "팬케이크": [
    { file: "Fluffy Japanese Pancake - Shibuya (41950827231).jpg", author: "Ajay Suresh", license: "CC BY 2.0", caption: "시부야의 수플레 팬케이크" },
  ],
  "초밥": [
    { file: "Nigiri Moriawase (Sushi Sei) (42217840971).jpg", author: "Asok5", license: "CC BY-SA 2.0", caption: "모둠 초밥" },
  ],
};
