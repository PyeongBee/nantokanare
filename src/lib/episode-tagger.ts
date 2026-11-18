/**
 * 유튜브 영상 제목 + 설명란(줄거리·해시태그)에서 에피소드 태그를 뽑는다. (순수 함수, 외부 의존 없음)
 *
 * 규칙: 제목/줄거리/해시태그 안에 기존 태그의 이름(name_ko)이나 별칭(aliases)이 나오면 그 태그를 붙인다.
 * 규칙은 예전 1~98화 태그와 비교해 검증했다. (현재 seed_episode_tags.sql 은 1~26화만 담고 있다)
 */

export interface TagVocabEntry {
  id: string;
  name_ko: string;
  aliases: string[] | null;
}

/** 모든 영상에 붙는 공통 해시태그 — 근거가 되지 않는다 */
const GENERIC_HASHTAGS = new Set(["먼작귀", "먼가작고귀여운녀석", "먼가_작고_귀여운_녀석"]);

const HEADER_RE = /^먼가 작고 귀여운 녀석/;
const squash = (s: string) => s.replace(/\s+/g, "");

export interface ParsedDescription {
  /** 영상 제목에서 '88화_' 뒤쪽 */
  title: string;
  /** 줄거리 본문 (머리말·제목 반복·해시태그 줄 제외) */
  body: string;
  hashtags: string[];
}

export function parseDescription(videoTitle: string, description: string): ParsedDescription {
  const title = /\d+화_(.+)$/.exec(videoTitle)?.[1].trim() ?? videoTitle;
  const lines = description
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const body = lines.filter((l) => !l.startsWith("#") && !HEADER_RE.test(l) && l !== title).join(" ");
  const hashtags = [...description.matchAll(/#(\S+)/g)]
    .map((m) => m[1])
    .filter((t) => !GENERIC_HASHTAGS.has(t))
    // 'aka하치와레', '먼작귀가르마' 같은 접두 제거
    .map((t) => t.replace(/^(aka|먼작귀)/, ""));
  return { title, body, hashtags };
}

export function classifyEpisodeTags(videoTitle: string, description: string, vocab: TagVocabEntry[]): Set<string> {
  const { title, body, hashtags } = parseDescription(videoTitle, description);

  // 공백은 원문 그대로 둔다. 전부 지우면 '향해 달려가던'이 '해달'로 잡히는 식의 오탐이 생긴다.
  const text = [title, body, ...hashtags]
    .join(" ")
    .replace(/\s+/g, " ")
    .replace(/해달(?=라|래|랬)/g, "") // '해달라고' 같은 동사는 해달(랏코)이 아니다
    .replace(/라멘\s*갑옷/g, ""); // 라멘 갑옷은 캐릭터 이름이지 '로우' 가게 태그의 근거가 아니다

  const matched = new Set<string>();
  for (const tag of vocab) {
    // 한 글자 별칭('밥' → '초밥')은 오탐이 많아 쓰지 않는다
    const keys = [tag.name_ko, ...(tag.aliases ?? [])].map((k) => k.trim()).filter((k) => k.length >= 2);
    // 키워드에 공백이 있으면 붙여 쓴 표기('노동갑옷')도 같은 것으로 본다
    const variants = keys.flatMap((k) => (k.includes(" ") ? [k, squash(k)] : [k]));
    if (variants.some((k) => text.includes(k))) matched.add(tag.id);
  }
  return matched;
}
