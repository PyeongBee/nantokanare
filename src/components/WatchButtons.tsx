import { ExternalLink } from "lucide-react";
import { withTimestamp } from "@/lib/episodes";

interface Props {
  koUrl: string | null;
  jpUrl: string | null;
  /** 시작 시점(초). 지정하면 링크에 &t= 가 붙는다 */
  startSec?: number;
}

function WatchLink({
  url,
  label,
  color,
  startSec,
}: {
  url: string | null;
  label: string;
  color: string;
  startSec?: number;
}) {
  if (!url) {
    return (
      <span
        aria-disabled="true"
        title="링크 준비 중"
        className="pill-btn cursor-not-allowed !border-dashed !border-ink/30 bg-white/60 text-ink/40 !shadow-none"
      >
        {label}
      </span>
    );
  }
  return (
    <a
      href={withTimestamp(url, startSec)}
      target="_blank"
      rel="noopener noreferrer"
      className={`pill-btn ${color}`}
    >
      {label}
      <ExternalLink size={14} aria-hidden />
    </a>
  );
}

export default function WatchButtons({ koUrl, jpUrl, startSec }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      <WatchLink url={koUrl} label="한국판" color="bg-yellow" startSec={startSec} />
      <WatchLink url={jpUrl} label="일본판" color="bg-sky" startSec={startSec} />
    </div>
  );
}
