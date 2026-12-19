/** 영상 썸네일·음식 사진. 이미지를 못 받으면 뒤의 이모지가 그대로 보인다 */
export default function Thumb({ url, emoji, className = "" }: { url?: string; emoji: string; className?: string }) {
  return (
    <div aria-hidden className={`relative grid place-items-center overflow-hidden bg-yellow/50 ${className}`}>
      <span className="text-3xl">{emoji}</span>
      {url && (
        <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${url}")` }} />
      )}
    </div>
  );
}
