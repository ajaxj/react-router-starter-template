import type {HomeMovie, TempCategory, TempMovie, TempMovieType} from "~/types";


export interface CategoryItem {
    category: TempCategory;
    category_list: TempCategory[];
    movie_list: HomeMovie[];
}

export interface CategoryPage {
    data: CategoryItem[];
}