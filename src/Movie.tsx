import React from "react";
import { Moment, Duration } from "moment";

export type MovieProps = {
    ourguideUrl: URL;
    channelId: string;
    channelName: string;
    start: Moment;
    year?: number;
    name: string;
    summary: string;
    duration: Duration;
    contentRating: string;
    imdbRating?: string;
    googleRating?: string;
}
