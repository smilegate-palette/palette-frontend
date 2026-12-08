import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import siteText from "@/content/siteText.json";

// Figma 실제 시안 반영 (node 109:2, "ABOUT PALETTE", 1440px 데스크탑 전용 - 모바일/풀스크린 시안은 아직 안 나왔어요).
// 구조: 히어로(소개 문구 + 일러스트) + "팔레트가 만드는 창의환경" 4개 카테고리 탭 섹션.
// 시안엔 카테고리 4개(창의 콘텐츠/커뮤니티/조력자/파트너십)를 각각 클릭했을 때의 상태가
// 프레임 5장(선택 안 함 1장 + 카테고리별 선택 상태 4장)으로 따로따로 그려져 있는데,
// 실제로는 "탭 4개 중 하나를 클릭하면 그 아래에 상세 목록이 나타나는" 인터랙션 하나로 합쳐지는 구조라
// 코드에서는 activeCategory state 하나로 그 5장을 전부 표현했어요.
//
// ⚠️ 히어로 섹션의 일러스트(돌봄/학습활동/문화체험 등을 원형으로 배치한 그림)는
// 팔레트 자체 제작 일러스트라서 코드로 재현하지 않고 실제 이미지 파일이 필요해요.
// Figma에서 내보낸 이미지 URL이 7일 후 만료되는 임시 링크라 이 세션에서 바로 저장은 못 했어요 -
// public/images/about-palette.png 자리에 그 이미지 파일만 넣어주시면 바로 반영돼요 (아래 <img> 참고).

interface CategoryDetail {
  role?: string; // 있으면 title 위에 작은 글씨로 표시 (예: "청년 창작 멘토" + "Hope Creator")
  title: string;
  image?: string; // 항목 사진 (public/images/about/)
  description: string;
}

interface Category {
  key: string;
  label: string;
  summary: string;
  color: string; // 강조 테두리/포인트 컬러
  bg: string; // 선택됐을 때 카드 배경
  icon: string; // 실제 시안엔 커스텀 일러스트 아이콘인데, 프로젝트에서 이미 쓰고 있는 이모지 방식으로 대체
  details: CategoryDetail[];
}

const CATEGORIES: Category[] = siteText.about.categories as Category[];

// ---- 2026.10 시안 추가분: 팔레트 프로그램 / IMPACT / 성장 지표 + 후기 ----
// 디자이너 메모: "모든 수치/참여자 후기는 관리자 페이지에서 수정 가능하도록 개발 필요".
// 백엔드 API가 아직 없어서 아래 상수에 고정값으로 넣어뒀고, API 생기면 이 상수만 fetch 결과로 교체하면 돼요.
// 사진/아이콘은 public/images/about/ 에 있어요(디자인팀 전달 파일).

interface Program {
  name: string;
  image: string;
  period: string;
  subtitle: string;
  description: string;
  filter?: string; // '창작 프로젝트 보기'를 눌렀을 때 PROJECT 목록에 걸 프로그램 값(서버 program_name)
  storyUrl?: string; // 'Story 보기' 이동 주소(희망스튜디오 스토리). 비어 있으면 버튼이 비활성(준비중)
  hasProjects: boolean; // 시안: 아하!/드림 온 페스타는 'Story 보기'만, 나머지는 '창작 프로젝트 보기'도 있음
}

const PROGRAMS: Program[] = siteText.about.programs as Program[];

// 2026.10 IMPACT 개편 시안 반영: 큰 카드 2개 + 작은 지표 4개 + 색 카드 성장 지표. 숫자는 화면에 보일 때 카운트업.
const BIG_STATS = siteText.about.bigStats;

const SMALL_STATS = siteText.about.smallStats;

const CHILD_GROWTH = siteText.about.childGrowth;

const MENTOR_GROWTH = siteText.about.mentorGrowth;

// 경로(/images/...)면 이미지로, 아니면 이모지 텍스트로 표시
function Icon({ src, className }: { src: string; className: string }) {
  return src.startsWith("/") ? (
    <img src={src} alt="" className={className} />
  ) : (
    <span aria-hidden className={className}>
      {src}
    </span>
  );
}

// 화면에 보이면 0에서 목표값까지 올라가는 숫자. "움직임 줄이기" 설정이면 애니메이션 없이 바로 표시.
function CountUp({ value, decimals = 0, duration = 1400 }: { value: number; decimals?: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const startAt = performance.now();
        const tick = (now: number) => {
          const t = Math.min((now - startAt) / duration, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          setDisplay(value * eased);
          if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);

  const text = display.toLocaleString("ko-KR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return <span ref={ref}>{text}</span>;
}

const CHILD_REVIEWS = siteText.about.childReviews;

const MENTOR_REVIEWS = siteText.about.mentorReviews;

function GrowthRow({ items }: { items: { icon: string; label: string; value: number; bg: string }[] }) {
  return (
    <div className="grid grid-cols-3 gap-2 md:gap-6">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl p-3 md:rounded-2xl md:p-6" style={{ backgroundColor: item.bg }}>
          <div className="flex items-start justify-between gap-1">
            <p className="text-xs font-bold md:text-xl">{item.label}</p>
            <Icon src={item.icon} className="h-8 w-8 object-contain text-base md:h-16 md:w-16 md:text-3xl" />
          </div>
          <p className="mt-2 text-right md:mt-4">
            <span className="text-2xl font-extrabold md:text-6xl">
              <CountUp value={item.value} decimals={2} />
            </span>
            <span className="ml-1 text-xs font-bold md:text-2xl">점</span>
          </p>
        </div>
      ))}
    </div>
  );
}

function ReviewCard({ text, author }: { text: string; author: string }) {
  return (
    <div className="rounded-2xl bg-[#fffced] p-4 md:p-8">
      <div className="flex gap-2 md:gap-4">
        <span className="text-3xl font-black leading-none text-[#ffd400] md:text-6xl">“</span>
        <p className="flex-1 pt-1 text-sm font-semibold leading-relaxed md:pt-3 md:text-xl md:leading-[1.7]">{text}</p>
        <span className="self-end text-3xl font-black leading-none text-[#ffd400] md:text-6xl">”</span>
      </div>
      <p className="mt-3 text-right text-xs text-palette-muted md:mt-4 md:text-lg">– {author}</p>
    </div>
  );
}

export default function AboutPalettePage() {
  // null = 시안 기본 상태(카드 4개만 보이고 아무것도 펼쳐지지 않은 상태)
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const activeCategory = CATEGORIES.find((c) => c.key === activeKey) ?? null;
  // public/images/about-palette.png 파일이 아직 없어서 로드 실패하면 안내 문구만 보여줌
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const update = () => setZoom(window.innerWidth >= 2000 ? Math.min(window.innerWidth / 1600, 1.6) : 1);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return (
    // 풀스크린(2560px) 시안은 데스크탑(1440px) 시안을 약 1.78배로 키운 것과 같은 구성이라,
    // 2000px 이상(풀스크린)에서는 화면 폭에 비례해서 페이지 전체를 확대(zoom)해요. 2560px에서 1.6배 = 풀스크린 시안 비율이고, 그보다 넓은 화면(4K 등)에서는 1.6배에서 멈춰요(시안이 2560px까지라 더 키우면 다른 페이지보다 훨씬 커 보여요).
    // (예전엔 무조건 1.6배라서 2000~2300px 모니터에서는 내용이 화면보다 커졌어요)
    <div className="break-keep px-4 py-6 md:px-6 md:py-10" style={zoom === 1 ? undefined : ({ zoom } as CSSProperties)}>
      {/* 히어로 */}
      <section className="mx-auto mb-10 max-w-[1290px] 3xl:max-w-[1494px] md:mb-20">
        {/* Figma(node 109:2): 제목+소개글은 가운데 정렬이 아니라 왼쪽 정렬이고, 소개글은 PC에서 정해진 3줄로 끊겨 있어요.
            1280px 이상에서는 그 3줄 그대로(줄바꿈 없이) 보여주고, 그보다 좁으면 자연스럽게 줄바꿈돼요. */}
        {/* 2026.11 새 시안(데스크탑 109:2 / 모바일 136:286 / 풀스크린 127:2): 제목·본문 모두 가운데 정렬,
            시안 글자 크기(제목 36px/본문 26px)는 코드 헤더(시안의 약 0.55배)와 비율을 맞추려고 다른 섹션 제목(md:text-2xl)과 같은 크기로 줄여 썼어요. 모바일 12px, 소개 일러스트는 화면 폭 전체가 아니라 가운데에 963px(모바일 265px) 크기로 */}
        <h1 className="mb-3 whitespace-nowrap text-center text-[min(4.6vw,18px)] font-bold leading-snug md:mb-5 md:text-2xl">
          나의 색깔을 찾아가는 창의 커뮤니티 팔레트
        </h1>

        {/* 모바일: 시안에서 정해둔 줄바꿈 7줄(가운데 빈 줄 포함), 12px / 줄간격 20px */}
        <div className="whitespace-pre text-center text-[min(3.08vw,12px)] font-medium leading-[1.67] text-palette-text md:hidden">
          <p>팔레트는 미래세대가 관심사 기반의 AI 디지털 창작 경험을 통해</p>
          <p>미래역량을 키워갈 수 있도록 돕는 창의 커뮤니티입니다.</p>
          <p>&nbsp;</p>
          <p>2019년부터 시작된 팔레트는 '방과 후 돌봄시설'에</p>
          <p>창의환경을 조성하여 아이들이 자신만의 색깔을 발견하고</p>
          <p>관심사에서 출발한 프로젝트를 만들어가며 자기주도성, 협업능력,</p>
          <p>문제해결능력을 기를 수 있도록 지원하고 있습니다.</p>
        </div>

        {/* 데스크탑·풀스크린: 3줄, 가운데 정렬. 좁은 화면에서는 자연스럽게 줄바꿈 */}
        <div className="hidden text-center font-medium leading-relaxed text-palette-text md:block md:text-base md:leading-[1.75]">
          <p>팔레트는 미래세대가 관심사 기반의 AI 디지털 창작 경험을 통해 미래역량을 키워갈 수 있도록 돕는 창의 커뮤니티입니다.</p>
          <p>2019년부터 시작된 팔레트는 '방과 후 돌봄시설'에 창의환경을 조성하여 아이들이 자신만의 색깔을 발견하고</p>
          <p>관심사에서 출발한 프로젝트를 만들어가며 자기주도성, 협업능력, 문제해결능력을 기를 수 있도록 지원하고 있습니다.</p>
        </div>

        {/* 소개 일러스트: 원본 비율(911:981) 그대로. 아래 섹션들과 같은 폭(데스크탑 1100px / 풀스크린 1250px)으로 양옆 여백을 맞춤, 모바일은 시안 그대로 68% */}
        <div className="mx-auto mt-6 flex w-full justify-center md:mt-[5vw] md:max-w-[1100px] 3xl:mt-[74px] 3xl:max-w-[1250px]">
          {heroImageFailed ? (
            <div className="flex aspect-[911/981] w-[68%] items-center justify-center rounded-2xl bg-palette-section text-sm text-palette-muted md:w-full">
              일러스트 이미지 준비중
            </div>
          ) : (
            <img
              src="/images/about-palette.png"
              alt="팔레트가 만드는 창의환경 일러스트"
              className="h-auto w-[68%] md:w-full"
              onError={() => setHeroImageFailed(true)}
            />
          )}
        </div>
      </section>

      {/* 팔레트가 만드는 창의환경 - 카테고리 4개 탭 + 클릭 시 하단에 상세 목록 등장 */}
      <section className="mx-auto max-w-[1100px] 3xl:max-w-[1250px]">
        <h2 className="mb-4 text-base font-bold md:mb-8 md:text-2xl">팔레트가 만드는 창의환경</h2>

        {/* 모바일 시안(138:286)도 카드 4개를 한 줄에 작게 보여줘서 모바일에서도 4열 유지 */}
        <div className="grid grid-cols-4 gap-1.5 md:gap-6">
          {CATEGORIES.map((category) => {
            const isActive = category.key === activeKey;
            return (
              <button
                key={category.key}
                type="button"
                onClick={() => setActiveKey(isActive ? null : category.key)}
                className="flex flex-col items-center rounded-lg border-2 bg-white p-1.5 text-center transition-colors md:rounded-3xl md:border-4 md:p-6"
                style={{
                  boxShadow: "0px 4px 10px 0px rgba(0,0,0,0.25)",
                  borderColor: isActive ? category.color : "transparent",
                  backgroundColor: isActive ? category.bg : "#ffffff",
                }}
              >
                <p className="text-xl md:text-5xl">{category.icon}</p>
                <p className="mt-1 text-[10px] font-semibold leading-tight md:mt-3 md:text-2xl">{category.label}</p>
                <p className="mt-0.5 whitespace-pre-line text-[7px] leading-tight text-palette-muted md:mt-2 md:text-base">{category.summary}</p>
              </button>
            );
          })}
        </div>

        {activeCategory && (
          <div
            className="mt-2 rounded-xl bg-white p-2.5 md:mt-6 md:rounded-[20px] md:p-8"
            style={{ boxShadow: "0px 4px 10px 0px rgba(0,0,0,0.25)" }}
          >
            {/* 항목 수(2~3개)만큼 한 줄로 나눠 보여줌 - 모바일 시안도 한 줄 유지 */}
            <ul
              className="grid gap-2 md:gap-8"
              style={{ gridTemplateColumns: `repeat(${activeCategory.details.length}, minmax(0, 1fr))` }}
            >
              {activeCategory.details.map((detail, i) => (
                <li key={detail.title} className="flex flex-col items-center gap-1 text-center md:gap-1.5">
                  {detail.image && (
                    <img src={detail.image} alt={detail.title} className="mb-1 aspect-[3/2] w-full rounded-md object-cover md:mb-2 md:rounded-xl" />
                  )}
                  <span
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[8px] font-bold text-white md:mb-1 md:h-8 md:w-8 md:text-sm"
                    style={{ backgroundColor: activeCategory.color }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {detail.role && (
                    <p className="text-[8px] font-medium text-palette-muted md:text-sm">{detail.role}</p>
                  )}
                  <p className={detail.role ? "text-[11px] font-extrabold leading-tight md:text-2xl" : "text-[10px] font-semibold leading-tight md:text-lg"}>
                    {detail.title}
                  </p>
                  <p className="text-[7px] leading-snug text-palette-muted md:text-sm md:leading-relaxed">
                    {detail.description}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 팔레트 프로그램 */}
      <section className="mx-auto mt-10 max-w-[1100px] 3xl:max-w-[1250px] md:mt-20">
        <h2 className="mb-4 text-base font-bold md:mb-8 md:text-2xl">팔레트 프로그램</h2>
        {/* 시안: 카드 배경 #f7f7f7, 기간은 노란 테두리 흰 알약, 버튼은 노란 테두리 알약. 모바일도 3열(작게) */}
        <ul className="grid grid-cols-3 gap-1.5 md:gap-6">
          {PROGRAMS.map((program) => (
            <li
              key={program.name}
              className="relative overflow-hidden rounded-lg bg-[#f7f7f7] md:rounded-2xl"
              style={{ boxShadow: "0px 4px 10px 0px rgba(0,0,0,0.25)" }}
            >
              <img src={program.image} alt={program.name} className="aspect-[16/10] w-full object-cover" />
              <span className="absolute left-1 top-1 rounded-full border border-[#ffd400] bg-white px-1.5 py-0.5 text-[7px] font-semibold md:left-3 md:top-3 md:border-2 md:px-3 md:py-1 md:text-sm">
                {program.period}
              </span>
              <div className="p-1.5 md:p-5">
                <p className="text-[10px] font-bold leading-tight md:text-xl">{program.name}</p>
                <p className="mt-0.5 text-[7px] font-semibold leading-tight md:text-base">{program.subtitle}</p>
                <p className="mt-1 text-[6px] leading-snug text-palette-muted md:mt-2 md:text-sm md:leading-relaxed">
                  {program.description}
                </p>
                {/* 창작 프로젝트 보기 → PROJECT 목록(해당 프로그램으로 필터). Story 보기는 siteText.json의 storyUrl(희망스튜디오 스토리)로 새 탭 이동, 값이 없으면 비활성 */}
                <div className="mt-1.5 flex flex-wrap gap-1 md:mt-4 md:gap-2">
                  {program.hasProjects && (
                    <Link
                      to={`/project?program=${encodeURIComponent(program.filter ?? "")}`}
                      className="rounded-full border border-[#ffd400] bg-white px-1.5 py-0.5 text-[6px] font-semibold text-[#c9a400] hover:bg-[#fffced] md:px-3 md:py-1 md:text-xs"
                    >
                      창작 프로젝트 보기
                    </Link>
                  )}
                  {program.storyUrl ? (
                    <a
                      href={program.storyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full border border-[#ffd400] bg-white px-1.5 py-0.5 text-[6px] font-semibold text-[#c9a400] hover:bg-[#fffced] md:px-3 md:py-1 md:text-xs"
                    >
                      Story 보기
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      title="관련 스토리가 곧 업로드될 예정이에요"
                      className="rounded-full border border-[#ffd400] bg-white px-1.5 py-0.5 text-[6px] font-semibold text-[#c9a400] opacity-60 md:px-3 md:py-1 md:text-xs"
                    >
                      Story 보기
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* IMPACT - "팔레트가 함께 만든 변화" (2026.10 시안) */}
      <section className="mx-auto mt-10 max-w-[1100px] 3xl:max-w-[1250px] md:mt-20">
        <h2 className="mb-4 text-lg font-bold md:mb-6 md:text-3xl">IMPACT</h2>
        <h3 className="mb-3 text-base font-bold md:mb-5 md:text-2xl">팔레트가 함께 만든 변화</h3>

        <div className="grid grid-cols-5 gap-3 md:gap-6">
          {BIG_STATS.map((stat, i) => (
            <div
              key={stat.label}
              className={`rounded-2xl p-4 md:rounded-3xl md:p-8 ${i === 0 ? "col-span-3" : "col-span-2"}`}
              style={{ background: stat.bg, border: `2px solid ${stat.border}` }}
            >
              <div className="flex items-start justify-between">
                <p className="text-sm font-bold md:text-2xl">{stat.label}</p>
                <Icon src={stat.icon} className="h-10 w-10 object-contain text-2xl md:h-24 md:w-24 md:text-5xl" />
              </div>
              <p className="mt-2 md:mt-6">
                <span className="text-3xl font-extrabold md:text-7xl">
                  <CountUp value={stat.value} />
                </span>
                <span className="ml-1 text-sm font-bold md:text-3xl">{stat.unit}</span>
                {stat.note && <span className="ml-1 text-[10px] text-palette-muted md:text-base">{stat.note}</span>}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-4 gap-y-6 border-y border-palette-border py-4 md:mt-10 md:py-10">
          {SMALL_STATS.map((stat, i) => (
            <div
              key={stat.label}
              className={`flex flex-col items-center text-center ${i > 0 ? "md:border-l md:border-palette-border" : ""}`}
            >
              <Icon src={stat.icon} className="h-9 w-9 object-contain text-3xl md:h-24 md:w-24 md:text-6xl" />
              <p className="mt-2 md:mt-3">
                <span className="text-base font-extrabold md:text-5xl">
                  <CountUp value={stat.value} />
                </span>
                <span className="ml-0.5 text-[9px] font-bold md:ml-1 md:text-xl">{stat.unit}</span>
              </p>
              <p className="mt-0.5 text-[8px] text-palette-muted md:mt-1 md:text-base">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="mb-4 mt-12 flex flex-wrap items-baseline gap-2 md:mb-6 md:mt-16">
          <h3 className="text-base font-bold md:text-2xl">[참여 아동・청소년의 성장]</h3>
          <span className="text-xs text-palette-muted md:text-sm">*5점 만점</span>
        </div>
        <GrowthRow items={CHILD_GROWTH} />
        <div className="mt-6 flex flex-col gap-4 md:mt-8 md:gap-6">
          {CHILD_REVIEWS.map((r) => (
            <ReviewCard key={r.author} {...r} />
          ))}
        </div>

        <div className="mb-4 mt-12 flex flex-wrap items-baseline gap-2 md:mb-6 md:mt-16">
          <h3 className="text-base font-bold md:text-2xl">[청년 멘토(Hope Creator)의 성장]</h3>
          <span className="text-xs text-palette-muted md:text-sm">*5점 만점</span>
        </div>
        <GrowthRow items={MENTOR_GROWTH} />
        <div className="mt-6 flex flex-col gap-4 md:mt-8 md:gap-6">
          {MENTOR_REVIEWS.map((r) => (
            <ReviewCard key={r.author} {...r} />
          ))}
        </div>
      </section>
    </div>
  );
}
