
import type {HomeMovie, TempTvRes} from "~/types";


export interface TempTvResMap {
    [key: string]: TempTvRes[];
}

export interface MovieDetail{
    movie: HomeMovie;
    res?: TempTvResMap | null;
}