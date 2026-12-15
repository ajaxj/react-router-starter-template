import type {Route} from "./+types/category-list";
import {API_ENDPOINTS} from "~/lib/api";
import type {CategoryItem, Tag} from "~/types";
import {useState} from "react";
import {Link, redirect, useSearchParams} from "react-router";
import FilterRow from "~/components/filter-row";
import ShowCard1 from "~/components/show-card1";
import FilterRow1 from "~/components/filter-row1";


const PAGE_SIZE = 60;
const FETCH_ALL_SIZE = 5000;

type CategoryListData = CategoryItem & {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    canonical: string;
    prevHref: string | null;
    nextHref: string | null;
};

function parsePageParam(raw: string | null): number {
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 1) return 1;
    return Math.floor(n);
}

export async function loader({ request, params }: Route.LoaderArgs) {
    const url = new URL(request.url);
    const requestedPage = parsePageParam(url.searchParams.get("page"));

    const res = await fetch(
        `${API_ENDPOINTS.HOME_BY_CATEGORY_MOVIE_LIST_}/${params.name}?size=${FETCH_ALL_SIZE}`,
    );
    const json: CategoryItem = await res.json();

    const allMovies = json.movie_list ?? [];
    const totalItems = allMovies.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
    const currentPage = Math.min(requestedPage, totalPages);

    const normalizedSp = new URLSearchParams(url.searchParams);
    if (currentPage <= 1) normalizedSp.delete("page");
    else normalizedSp.set("page", String(currentPage));
    const normalizedQs = normalizedSp.toString();
    if (normalizedQs !== url.searchParams.toString()) {
        throw redirect(
            normalizedQs ? `${url.pathname}?${normalizedQs}` : url.pathname,
            301,
        );
    }

    const startIdx = (currentPage - 1) * PAGE_SIZE;
    const pagedMovies = allMovies.slice(startIdx, startIdx + PAGE_SIZE);

    const buildPageUrl = (page: number) => {
        const sp = new URLSearchParams(url.searchParams);
        if (page <= 1) sp.delete("page");
        else sp.set("page", String(page));
        const qs = sp.toString();
        return qs ? `${url.origin}${url.pathname}?${qs}` : `${url.origin}${url.pathname}`;
    };

    return {
        ...json,
        movie_list: pagedMovies,
        totalItems,
        totalPages,
        currentPage,
        canonical: buildPageUrl(currentPage),
        prevHref: currentPage > 1 ? buildPageUrl(currentPage - 1) : null,
        nextHref: currentPage < totalPages ? buildPageUrl(currentPage + 1) : null,
    } as CategoryListData;
}

export function meta({ loaderData, params }: Route.MetaArgs): Route.MetaDescriptors {
    const data = loaderData as CategoryListData | undefined;
    const categoryName = data?.category?.name ?? params.name ?? "";
    const page = data?.currentPage ?? 1;
    const totalPages = data?.totalPages ?? 1;
    const totalItems = data?.totalItems ?? 0;

    const descriptors: Route.MetaDescriptors = [
        {
            title:
                page > 1
                    ? `${categoryName} - 第${page}页 - 美剧天堂`
                    : `${categoryName} - 美剧天堂`,
        },
        {
            name: "description",
            content: `美剧天堂${categoryName}分类，第${page}/${totalPages}页，共${totalItems}部高清美剧资源，提供在线观看与下载。`,
        },
    ];
    if (data?.canonical) {
        descriptors.push({ tagName: "link", rel: "canonical", href: data.canonical });
    }
    if (data?.prevHref) {
        descriptors.push({ tagName: "link", rel: "prev", href: data.prevHref });
    }
    if (data?.nextHref) {
        descriptors.push({ tagName: "link", rel: "next", href: data.nextHref });
    }
    return descriptors;
}


const categories = [
    "魔幻/科幻", "灵异/惊悚", "都市/情感", "犯罪/历史", "选秀/综艺", "动漫/卡通", "电影",
];

const genres = [
    "全部", "吸血鬼", "传记", "歌舞", "科幻", "动作", "剧情", "魔幻", "青春", "冒险",
    "悬疑", "奇幻", "暴力", "血腥", "惊悚", "动画", "喜剧", "罪案", "历史", "迷你剧",
    "爱情", "战争", "古装", "医务", "西部", "史诗", "记录", "家庭",
];

const regions = [
    "全部", "美国", "英国", "加拿大", "澳大利亚", "西班牙", "韩国", "法国", "德国",
    "巴西", "意大利", "墨西哥", "俄罗斯", "土耳其", "台湾", "其他",
];

const years = [
    "全部", "2024", "2023", "2022", "2021", "2020", "2019", "2018", "2017", "2016",
    "2015", "2014", "2013", "2012", "90后", "80后", "更早",
];

function buildPageItems(current: number, total: number): (number | "...")[] {
    const items: (number | "...")[] = [1];
    if (total <= 1) return items;

    const delta = 2;
    const left = Math.max(2, current - delta);
    const right = Math.min(total - 1, current + delta);

    if (left > 2) items.push("...");
    for (let i = left; i <= right; i++) items.push(i);
    if (right < total - 1) items.push("...");
    items.push(total);
    return items;
}

export default function CategoryList({loaderData,
                                         actionData,
                                         params,
                                         matches,
                                     }: Route.ComponentProps) {
    const data = loaderData as CategoryListData;

    const [sortTab, setSortTab] = useState<"latest" | "hot">("latest");
    const [searchParams] = useSearchParams();

    const currentPage = data.currentPage;
    const totalPages = data.totalPages;
    const totalItems = data.totalItems;

    const pageHref = (page: number) => {
        const sp = new URLSearchParams(searchParams);
        if (page <= 1) sp.delete("page");
        else sp.set("page", String(page));
        const qs = sp.toString();
        return qs ? `/category/${params.name}?${qs}` : `/category/${params.name}`;
    };

    const pageItems = buildPageItems(currentPage, totalPages);

    const handleScrollTop = () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const tags: Tag[] = [{ id: 0, name: "全部" }, ...(data.category?.tags ?? [])];

    const pageBtnClass = (active: boolean, disabled: boolean) =>
        `mx-0.5 rounded px-2.5 py-1.5 text-xs transition-colors sm:mx-1 sm:px-3.5 sm:text-sm ${
            active
                ? "bg-[#ef4444] text-white dark:bg-red-600"
                : disabled
                    ? "cursor-not-allowed bg-[#f9f9f9] text-gray-300 dark:bg-gray-700 dark:text-gray-600"
                    : "bg-[#f9f9f9] text-gray-600 hover:bg-[#ef4444] hover:text-white dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-red-600"
        }`;


    return (
        <>
            <main className="container mx-auto px-2 pt-3 sm:px-4 sm:pt-4">
                <div className="rounded-lg bg-white p-3 shadow-sm dark:bg-gray-800 sm:p-4">
                    <FilterRow label="分类" items={categories} activeIndex={0} />
                    <FilterRow1 label="类型" items={tags} activeIndex={0} />
                    <FilterRow label="地区" items={regions} activeIndex={0} />
                    <FilterRow label="年代" items={years} activeIndex={0} />
                </div>

                <div className="mt-3 rounded-lg bg-white p-3 shadow-sm dark:bg-gray-800 sm:mt-4 sm:p-4">
                    <div className="flex justify-center border-b border-gray-100 pb-3 dark:border-gray-700">
                        <button
                            onClick={() => setSortTab("latest")}
                            className={`px-2.5 text-base leading-[30px] transition-colors ${
                                sortTab === "latest"
                                    ? "text-[#ef4444] dark:text-red-400"
                                    : "text-gray-600 hover:text-[#ef4444] dark:text-gray-300 dark:hover:text-red-400"
                            }`}
                        >
                            最新
                        </button>
                        <button
                            onClick={() => setSortTab("hot")}
                            className={`px-2.5 text-base leading-[30px] transition-colors ${
                                sortTab === "hot"
                                    ? "text-[#ef4444] dark:text-red-400"
                                    : "text-gray-600 hover:text-[#ef4444] dark:text-gray-300 dark:hover:text-red-400"
                            }`}
                        >
                            热门
                        </button>
                    </div>

                    <ul className="grid grid-cols-3 gap-0 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                        {data.movie_list.map((show: import("~/types/home/home").HomeMovie) => (
                            <ShowCard1 key={show.id} show={show} />
                        ))}
                    </ul>

                    <div className="mt-4 mb-4 flex flex-wrap items-center justify-center gap-1 text-center sm:mt-5 sm:mb-5 sm:gap-0">
            <span className="hidden w-full text-xs text-gray-500 dark:text-gray-400 sm:mb-2 sm:w-auto sm:mr-2 sm:text-sm">
              共{totalItems}部 {currentPage}/{totalPages}
            </span>
                        {currentPage === 1 ? (
                            <span className={pageBtnClass(false, true)}>首页</span>
                        ) : (
                            <Link to={pageHref(1)} className={pageBtnClass(false, false)}>首页</Link>
                        )}
                        {currentPage === 1 ? (
                            <span className={pageBtnClass(false, true)}>上一页</span>
                        ) : (
                            <Link to={pageHref(currentPage - 1)} className={pageBtnClass(false, false)}>上一页</Link>
                        )}
                        {pageItems.map((item, idx) =>
                            item === "..." ? (
                                <span
                                    key={`ellipsis-${idx}`}
                                    className="mx-0.5 px-1 text-xs text-gray-400 dark:text-gray-500 sm:mx-1 sm:text-sm"
                                >
                                    ...
                                </span>
                            ) : item === currentPage ? (
                                <span
                                    key={item}
                                    className={pageBtnClass(true, false)}
                                    aria-current="page"
                                >
                                    {item}
                                </span>
                            ) : (
                                <Link
                                    key={item}
                                    to={pageHref(item)}
                                    className={pageBtnClass(false, false)}
                                >
                                    {item}
                                </Link>
                            ),
                        )}
                        {currentPage === totalPages ? (
                            <span className={pageBtnClass(false, true)}>下一页</span>
                        ) : (
                            <Link to={pageHref(currentPage + 1)} className={pageBtnClass(false, false)}>下一页</Link>
                        )}
                        {currentPage === totalPages ? (
                            <span className={pageBtnClass(false, true)}>尾页</span>
                        ) : (
                            <Link to={pageHref(totalPages)} className={pageBtnClass(false, false)}>尾页</Link>
                        )}
                    </div>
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