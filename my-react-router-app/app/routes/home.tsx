import { useEffect, useState } from "react";
import type { Route } from "./+types/home";

import Section from "~/components/section";
import ShowCard from "~/components/show-card";
import {API_ENDPOINTS} from "~/lib/api";
import type {HomePage, TempCategoryPage} from "~/types";
import ShowCard1 from "~/components/show-card1";


export function meta({}: Route.MetaArgs) {
  return [
    { title: "美剧天堂-最新美剧下载-好看的美剧排行榜" },
    { name: "description", content: "美剧天堂提供2026年最新美剧资源下载与在线观看，涵盖魔幻、科幻、灵异、都市、犯罪等各类热门美剧，第一时间更新高清美剧资源。" },
  ];
}

const quickCategories = [
  "魔幻/科幻", "灵异/惊悚", "都市/情感", "犯罪/历史", "选秀/综艺", "动漫/卡通", "电影",
];

const banners = [
  { title: "龙之家族第三季", desc: "坦格利安家族的内战即将爆发", img: "https://cdn.04pic.com/image/6a3994a092e43.jpg" },
  { title: "幻视任务", desc: "白幻视踏上寻找自我的旅程", img: "https://cdn.04pic.com/image/6acfadddb7ca0.jpg" },
  { title: "羊毛战记第三季", desc: "地堡之下的真相逐渐揭开", img: "https://cdn.04pic.com/image/6a46de60f347c.jpg" },
];

const latestUpdates = [
  { title: "古战场传奇：吾血之亲第二季", type: "魔幻/科幻", status: "更新至8集", date: "11-08" },
  { title: "幻视任务", type: "魔幻/科幻", status: "更新至7集", date: "11-08" },
  { title: "小先知", type: "魔幻/科幻", status: "更新至6集", date: "11-07" },
  { title: "方舟一号第三季", type: "魔幻/科幻", status: "更新至12集", date: "11-07" },
  { title: "绿灯军团", type: "魔幻/科幻", status: "更新至8集", date: "11-06" },
  { title: "女巫团学院", type: "魔幻/科幻", status: "更新至21集", date: "11-06" },
  { title: "斯图尔特未能拯救宇宙", type: "魔幻/科幻", status: "更新至10集", date: "11-05" },
  { title: "星际迷航：奇异新世界第四季", type: "魔幻/科幻", status: "更新至10集", date: "11-05" },
  { title: "图书馆员：下一章第二季", type: "魔幻/科幻", status: "更新至12集", date: "11-04" },
  { title: "梦魇绝镇第四季", type: "魔幻/科幻", status: "更新至10集", date: "11-04" },
  { title: "龙之家族第三季", type: "魔幻/科幻", status: "更新至8集", date: "11-03" },
  { title: "基地第三季", type: "魔幻/科幻", status: "更新至10集", date: "11-03" },
];

const rankingShows = [
  { title: "龙之家族第三季", status: "更新至8集" },
  { title: "幻视任务", status: "更新至7集" },
  { title: "羊毛战记第三季", status: "更新至10集" },
  { title: "古战场传奇：吾血之亲第二季", status: "更新至8集" },
  { title: "雪国列车第四季", status: "更新至10集" },
  { title: "梦魇绝镇第四季", status: "更新至10集" },
  { title: "基地第三季", status: "更新至10集" },
  { title: "时光之轮第三季", status: "更新至8集" },
  { title: "女巫团学院", status: "更新至21集" },
  { title: "绿灯军团", status: "更新至8集" },
];

const hotShows = [
  { title: "龙之家族第三季", status: "更新至8集", type: "魔幻/科幻", img: "https://cdn.04pic.com/image/6a3994a092e43.jpg" },
  { title: "幻视任务", status: "更新至7集", type: "魔幻/科幻", img: "https://cdn.04pic.com/image/6acfadddb7ca0.jpg" },
  { title: "羊毛战记第三季", status: "更新至10集", type: "魔幻/科幻", img: "https://cdn.04pic.com/image/6a46de60f347c.jpg" },
  { title: "古战场传奇：吾血之亲第二季", status: "更新至8集", type: "魔幻/科幻", img: "https://cdn.04pic.com/image/6aad6be8be4b3.jpg" },
  { title: "最后生还者第二季", status: "更新至7集", type: "灵异/惊悚", img: "https://cdn.04pic.com/image/66d4b0a90e2c3.jpg" },
  { title: "怪奇物语第五季", status: "更新至8集", type: "灵异/惊悚", img: "https://cdn.04pic.com/image/67f8b81e8c5da.jpg" },
];


export async function loader({ params }: Route.LoaderArgs) {
  const res = await fetch(`${API_ENDPOINTS.HOME_MOVIE_LIST}`);
  const json: HomePage = await res.json();


  //延时3秒
  // await new Promise(resolve => setTimeout(resolve, 3000));
  return json as HomePage;
}




export default function Home({loaderData,}: Route.ComponentProps) {
  const { data } = loaderData;

  // console.log(data)
  const [bannerIndex, setBannerIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setBannerIndex((i) => (i + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const currentBanner = banners[bannerIndex];

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
<>
      <main className="container mx-auto px-2 pt-3 sm:px-4 sm:pt-4">




        <div className="mt-3 grid grid-cols-1 gap-3 sm:mt-4 lg:grid-cols-[1fr_280px]">
          {/* Main content */}
          <div className="space-y-3 sm:space-y-4">

            {/*<Section title="热门推荐">*/}
            {/*  <ul className="grid grid-cols-3 gap-0 sm:grid-cols-4 md:grid-cols-5">*/}
            {/*    {movie_list.map((show) => (*/}
            {/*      <ShowCard1 key={show.title} show={show} />*/}
            {/*    ))}*/}
            {/*  </ul>*/}
            {/*</Section>*/}



            {/* Category Sections */}
            {data.map((section) => (
              <Section key={section.category.id} title={section.category.name} href={`/category${section.category.fetch_url}`}>
                <ul className="grid grid-cols-3 gap-0 sm:grid-cols-4 md:grid-cols-5">
                  {section.movie_list.map((show) => (
                    <ShowCard1 key={show.id} show={show} />
                  ))}
                </ul>
              </Section>
            ))}
          </div>

          {/* Sidebar */}
          <aside className="space-y-3 sm:space-y-4">
            <Section title="本周排行">
              <ul className="space-y-1">
                {rankingShows.map((show, i) => (
                  <li key={show.title} className="flex items-center gap-2 text-xs sm:text-sm">
                    <em
                      className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded text-[10px] text-white ${
                        i < 3 ? "bg-[#ef4444] dark:bg-red-600" : "bg-gray-400 dark:bg-gray-500"
                      }`}
                    >
                      {i + 1}
                    </em>
                    <a
                      href="#"
                      className="min-w-0 flex-1 truncate text-gray-700 hover:text-[#ef4444] dark:text-gray-200 dark:hover:text-red-400"
                      title={show.title}
                    >
                      {show.title}
                    </a>
                    <span className="flex-shrink-0 text-gray-400 dark:text-gray-500">{show.status}</span>
                  </li>
                ))}
              </ul>
            </Section>

            <Section title="热门推荐">
              <ul className="grid grid-cols-3 gap-0 sm:grid-cols-3 lg:grid-cols-1">
                {hotShows.map((show) => (
                  <ShowCard key={show.title} show={show} showPlayButton={false} />
                ))}
              </ul>
            </Section>
          </aside>
        </div>
      </main>



      <button
        onClick={handleScrollTop}
        className="fixed bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded bg-white text-sm text-gray-700 shadow-[0_1px_4px_rgba(0,0,0,0.1)] hover:bg-[#ef4444] hover:text-white dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-red-600 sm:bottom-[50px] sm:right-[50px] sm:h-[50px] sm:w-[50px] sm:text-lg"
        aria-label="回到顶部"
      >
        Top
      </button>
    </>
  );
}