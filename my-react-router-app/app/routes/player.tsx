import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { ShouldRevalidateFunctionArgs } from "react-router";
import type { Route } from "./+types/player";

import LazyImage from "~/components/lazy-image";
import { API_ENDPOINTS } from "~/lib/api";
import type { MovieDetail, TempTvRes } from "~/types";

export function meta({ loaderData }: Route.MetaArgs) {
  const data = loaderData as MovieDetail | undefined;
  const title = data?.movie?.title ? `${data.movie.title}在线观看` : "在线播放";
  return [
    { title: `${title} - 美剧天堂` },
    { name: "description", content: "美剧天堂在线播放" },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) {
    throw new Response(null, { status: 404, statusText: "未找到影片" });
  }

  const res = await fetch(`${API_ENDPOINTS.MOVIE_DETAIL}/${id}`);
  if (!res.ok) {
    throw new Response(null, { status: res.status, statusText: "影片加载失败" });
  }
  const json = (await res.json()) as MovieDetail;
  if (!json?.movie) {
    throw new Response(null, { status: 404, statusText: "未找到影片" });
  }
  return json;
}

export function shouldRevalidate({
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  if (currentUrl.searchParams.get("id") === nextUrl.searchParams.get("id")) {
    return false;
  }
  return defaultShouldRevalidate;
}

function isVideoFile(url: string) {
  return /\.(m3u8|mp4|webm|m4v|mov|ogg)(\?|#|$)/i.test(url);
}

let hlsPromise: Promise<unknown> | null = null;
function loadHls(): Promise<unknown> {
  if (typeof window === "undefined") return Promise.resolve(null);
  const w = window as unknown as { Hls?: unknown };
  if (w.Hls) return Promise.resolve(w.Hls);
  if (hlsPromise) return hlsPromise;
  hlsPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js";
    s.async = true;
    s.onload = () => resolve((window as unknown as { Hls?: unknown }).Hls);
    s.onerror = () => {
      hlsPromise = null;
      reject(new Error("hls.js load failed"));
    };
    document.head.appendChild(s);
  });
  return hlsPromise;
}

function stripTags(html: string) {
  return html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

function VideoPlayer({ url }: { url: string }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isVideoFile(url)) return;
    const video = videoRef.current;
    if (!video) return;

    setError(null);
    setLoading(true);
    let hls: { destroy?: () => void } | null = null;
    let cancelled = false;

    const onWaiting = () => {
      if (!cancelled) setLoading(true);
    };
    const onPlaying = () => {
      if (!cancelled) setLoading(false);
    };
    const onError = () => {
      if (!cancelled) setError("视频加载失败，请尝试切换播放源");
    };
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("playing", onPlaying);
    video.addEventListener("error", onError);

    if (/\.m3u8(\?|#|$)/i.test(url) && !video.canPlayType("application/vnd.apple.mpegurl")) {
      loadHls()
        .then((Hls) => {
          if (cancelled || !Hls) return;
          const HlsAny = Hls as {
            isSupported: () => boolean;
            Events: { MANIFEST_PARSED: string; ERROR: string };
            new (): {
              loadSource: (u: string) => void;
              attachMedia: (v: HTMLVideoElement) => void;
              on: (e: string, cb: (...a: unknown[]) => void) => void;
              destroy: () => void;
            };
          };
          if (HlsAny.isSupported()) {
            const instance = new HlsAny();
            hls = instance;
            instance.loadSource(url);
            instance.attachMedia(video);
            instance.on(HlsAny.Events.MANIFEST_PARSED, () => {
              if (!cancelled) {
                setLoading(false);
                video.play().catch(() => {});
              }
            });
            instance.on(HlsAny.Events.ERROR, (_e, data) => {
              const fatal = (data as { fatal?: boolean })?.fatal;
              if (!cancelled && fatal) {
                setError("视频加载失败，请尝试切换播放源");
              }
            });
          } else {
            setError("当前浏览器不支持播放该视频");
          }
        })
        .catch(() => {
          if (!cancelled) setError("播放器组件加载失败");
        });
    } else {
      video.src = url;
      video.play().catch(() => {});
    }

    return () => {
      cancelled = true;
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("error", onError);
      if (hls) {
        try {
          hls.destroy?.();
        } catch {
          /* noop */
        }
        hls = null;
      }
      video.removeAttribute("src");
      video.load();
    };
  }, [url]);

  if (isVideoFile(url)) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded bg-black">
        <video ref={videoRef} controls playsInline className="h-full w-full bg-black" />
        {loading && !error && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-white/80">
            加载中...
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center text-sm text-white/90">
            <span>{error}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded bg-black">
      <iframe
        src={url}
        className="h-full w-full border-0"
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
        allowFullScreen
        referrerPolicy="no-referrer"
        title="player"
      />
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <li className="py-1 text-xs leading-relaxed text-gray-600 dark:text-gray-300 sm:text-sm">
      <span className="mr-1 text-gray-400 dark:text-gray-500">{label}：</span>
      <span>{value}</span>
    </li>
  );
}

export default function Player({ loaderData }: Route.ComponentProps) {
  const data = loaderData as MovieDetail;
  const { movie, res: tvRes } = data;

  const [searchParams, setSearchParams] = useSearchParams();
  const playerRef = useRef<HTMLDivElement | null>(null);

  const sources = Object.keys(tvRes ?? {});

  const activeSrc = (() => {
    const s = searchParams.get("src");
    return s && sources.includes(s) ? s : sources[0] ?? "";
  })();

  const episodes: TempTvRes[] = activeSrc ? tvRes?.[activeSrc] ?? [] : [];

  const activeIdx = (() => {
    const e = searchParams.get("ep");
    const n = e ? Number(e) : NaN;
    return Number.isInteger(n) && n >= 0 && n < episodes.length ? n : 0;
  })();

  const current = episodes[activeIdx];

  const updateEpisode = (src: string, idx: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("id", String(movie.id));
      next.set("src", src);
      next.set("ep", String(idx));
      return next;
    });
  };

  useEffect(() => {
    playerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [activeSrc, activeIdx]);

  const hasPrev = activeIdx > 0;
  const hasNext = activeIdx < episodes.length - 1;

  return (
    <>
      <main className="container mx-auto px-2 pt-3 sm:px-4 sm:pt-4">
        <nav className="text-xs text-gray-500 dark:text-gray-400 sm:text-sm">
          <Link to="/" className="hover:text-[#ef4444] dark:hover:text-red-400">
            首页
          </Link>
          <span className="mx-1">›</span>
          {movie.category?.name ? (
            <>
              <Link
                to={`/category${movie.category.fetch_url ?? ""}`}
                className="hover:text-[#ef4444] dark:hover:text-red-400"
              >
                {movie.category.name}
              </Link>
              <span className="mx-1">›</span>
            </>
          ) : null}
          <span className="text-gray-700 dark:text-gray-200">{movie.title}</span>
        </nav>

        <div
          ref={playerRef}
          className="mt-3 rounded-lg bg-white p-3 shadow-sm dark:bg-gray-800 sm:mt-4 sm:p-4"
        >
          <div className="mb-3 flex items-center justify-between border-b border-gray-100 pb-2 dark:border-gray-700">
            <h1 className="truncate text-base font-bold text-gray-800 dark:text-gray-100 sm:text-xl">
              {movie.title}
              {current?.title ? (
                <span className="ml-2 text-sm font-normal text-gray-500 dark:text-gray-400">
                  {current.title}
                </span>
              ) : null}
            </h1>
            <a
              href="#"
              className="flex-shrink-0 text-xs text-gray-500 hover:text-[#ef4444] dark:text-gray-400 dark:hover:text-red-400"
            >
              报错
            </a>
          </div>

          {current?.play_url ? (
            <VideoPlayer url={current.play_url} />
          ) : (
            <div className="flex aspect-video w-full items-center justify-center rounded bg-black text-sm text-white/80">
              暂无播放地址
            </div>
          )}

          <div className="mt-3 flex items-center justify-between text-xs sm:text-sm">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => hasPrev && updateEpisode(activeSrc, activeIdx - 1)}
              className={`rounded px-3 py-1.5 transition-colors ${
                hasPrev
                  ? "bg-[#f9f9f9] text-gray-700 hover:bg-[#ef4444] hover:text-white dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-red-600"
                  : "cursor-not-allowed bg-gray-100 text-gray-400 dark:bg-gray-700 dark:text-gray-600"
              }`}
            >
              上一集
            </button>
            <span className="text-gray-500 dark:text-gray-400">
              {activeIdx + 1} / {episodes.length}
            </span>
            <button
              type="button"
              disabled={!hasNext}
              onClick={() => hasNext && updateEpisode(activeSrc, activeIdx + 1)}
              className={`rounded px-3 py-1.5 transition-colors ${
                hasNext
                  ? "bg-[#f9f9f9] text-gray-700 hover:bg-[#ef4444] hover:text-white dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-red-600"
                  : "cursor-not-allowed bg-gray-100 text-gray-400 dark:bg-gray-700 dark:text-gray-600"
              }`}
            >
              下一集
            </button>
          </div>
        </div>

        <div className="mt-3 rounded-lg bg-white p-3 shadow-sm dark:bg-gray-800 sm:mt-4 sm:p-4">
          <div className="flex flex-wrap items-center gap-1 border-b border-gray-100 pb-2 dark:border-gray-700">
            <span className="mr-1 text-xs text-gray-400 dark:text-gray-500">播放源：</span>
            {sources.length > 0 ? (
              sources.map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => updateEpisode(src, 0)}
                  className={`rounded px-3 py-1 text-xs transition-colors sm:text-sm ${
                    src === activeSrc
                      ? "bg-[#ef4444] text-white dark:bg-red-600"
                      : "bg-[#f9f9f9] text-gray-600 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                  }`}
                >
                  {src}
                </button>
              ))
            ) : (
              <span className="text-xs text-gray-400 dark:text-gray-500">暂无播放源</span>
            )}
          </div>

          <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
            {episodes.map((ep, i) => {
              const isActive = i === activeIdx;
              return (
                <li key={ep.id}>
                  <button
                    type="button"
                    onClick={() => updateEpisode(activeSrc, i)}
                    className={`block w-full rounded border px-2 py-2 text-center text-xs transition-colors sm:text-sm ${
                      isActive
                        ? "border-[#ef4444] bg-[#fdf2f2] text-[#ef4444] dark:border-red-400 dark:bg-red-900/40 dark:text-red-400"
                        : "border-gray-200 bg-gray-50 text-gray-700 hover:border-[#ef4444] hover:bg-[#fdf2f2] hover:text-[#ef4444] dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 dark:hover:border-red-400 dark:hover:bg-red-900/40 dark:hover:text-red-400"
                    }`}
                  >
                    {ep.title}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-[1fr_280px]">
          <div className="space-y-3 sm:space-y-4">
            <div className="rounded-lg bg-white p-3 shadow-sm dark:bg-gray-800 sm:p-4">
              <div className="mb-3 flex items-center border-b border-gray-100 pb-2 dark:border-gray-700">
                <span className="mr-2 inline-block h-4 w-1 rounded bg-[#ef4444] dark:bg-red-500" />
                <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100 sm:text-lg">
                  剧情简介
                </h2>
              </div>
              <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300 sm:text-sm sm:leading-7">
                {movie.content ? stripTags(movie.content) : "暂无简介"}
              </p>
            </div>
          </div>

          <aside className="space-y-3 sm:space-y-4">
            <div className="rounded-lg bg-white p-3 shadow-sm dark:bg-gray-800 sm:p-4">
              <div className="flex gap-3">
                <div className="w-[100px] flex-shrink-0 sm:w-[110px]">
                  <LazyImage
                    src={movie.img}
                    alt={movie.title}
                    className="aspect-[5/7] w-full rounded-lg shadow"
                  />
                </div>
                <ul className="min-w-0 flex-1 space-y-0.5">
                  <InfoRow label="状态" value={movie.info || movie.status} />
                  <InfoRow label="主演" value={movie.actors} />
                  <InfoRow label="导演" value={movie.director} />
                  <InfoRow label="年份" value={movie.years} />
                  <InfoRow label="电视台" value={movie.tv_station} />
                  <InfoRow label="字幕组" value={movie.subtitle_group} />
                  <InfoRow label="原名" value={movie.original_name} />
                </ul>
              </div>
              <div className="mt-3 border-t border-gray-100 pt-3 dark:border-gray-700">
                <Link
                  to={`/movie/${movie.id}`}
                  className="block w-full rounded bg-[#ef4444] py-2 text-center text-xs text-white transition-colors hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700 sm:text-sm"
                >
                  返回影片详情
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className="fixed bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded bg-white text-xs text-gray-700 shadow-[0_1px_4px_rgba(0,0,0,0.1)] hover:bg-[#ef4444] hover:text-white dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-red-600 sm:bottom-[50px] sm:right-[50px] sm:h-[50px] sm:w-[50px] sm:text-lg"
        aria-label="回到顶部"
      >
        Top
      </button>
    </>
  );
}