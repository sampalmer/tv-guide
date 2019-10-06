import React from "react";
import moment, { Moment, Duration } from "moment";

type Props = {
  region: string;
};

type State = {
  isLoading: boolean;
  movies: Movie[];
};

type Movie = {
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

export class MovieList extends React.Component<Props, State> {
  abortController: AbortController;

  constructor(props: Props) {
    super(props);

    this.state = {
      isLoading: true,
      movies: []
    };

    this.abortController = new AbortController();
  }

  async componentDidMount() {
    const movies = await this.fetchMovies();

    const lookupRatings = movies.map(movie =>
      Promise.all([
        this.addDetails(movie),
        this.addRatings(movie),
      ])
    );
    await Promise.all(lookupRatings);

    this.setState({
      isLoading: false,
      movies
    });
  }

  async fetchHtml(url: string) {
    const request = new Request(url);
    request.headers.append("Content-Type", "text/html");

    const response = await fetch(request, { signal: this.abortController.signal });
    const responseText = await response.text();
    const responseDocument = new DOMParser().parseFromString(responseText, "text/html");

    return responseDocument;
  }

  async fetchMovies() {
    const basePageUrl = `https://www.ourguide.com.au/searcher.php?region=${encodeURIComponent(this.props.region)}&type=movie`;
    const ourguideListing = await this.fetchHtml(basePageUrl);
    const movieRows = Array.from(ourguideListing.querySelectorAll("#searchResults tbody tr"));
    
    const allMovies: Movie[] = [];
    let startDate: Moment | null = null;
    for (const row of movieRows) {
      if (row.classList.contains("dateLine")) {
        startDate = moment(row.textContent!.trim(), "dddd Do MMMM", true);
      } else {
        const channelLink = row.querySelector(".channelBox > a");
        const channelHref = channelLink!.attributes.getNamedItem("href");
        const channelUrl = new URL(channelHref!.value, basePageUrl);
        const channelId = channelUrl.searchParams.get("channel");
        
        const channelImageAlt = channelLink!.querySelector("img")!.alt.trim();
        const channelName = /^(.*) Logo$/.exec(channelImageAlt)![1];

        const timeText = row.querySelector(".channelTime")!.textContent;
        const nameElement = row.querySelector(".channelDetails .title .result");
        const name = Array.from(nameElement!.childNodes).filter(node => node.nodeType === Node.TEXT_NODE)[0].textContent;

        if (!startDate)
          throw new Error(`Movie listed before date encountered`);

        const startTime = moment(timeText!.trim(), "h:mm a", true);
        const start = moment(new Date(startDate.year(), startDate.month(), startDate.date(), startTime.hour(), startTime.minute()));

        const ourguideUrlAttribute = nameElement!.attributes.getNamedItem("data");
        const ourguideUrl = new URL(ourguideUrlAttribute!.value);

        allMovies.push({
          channelId,
          channelName,
          start: start,
          name: name!.trim(),
          ourguideUrl,
        } as Movie);
       }
    }

    const now = moment();
    const tomorrow = moment().add(1, "day").startOf("day")

    const todaysMovies = allMovies.filter(movie => movie.start.isSameOrAfter(now) && movie.start.isBefore(tomorrow));
    return todaysMovies;
  }

  async addDetails(movie: Movie) {
    const detailPage = await this.fetchHtml(movie.ourguideUrl.href);
    
    // Duration
    const startText = detailPage.querySelector(".tvShow > .para")!.textContent!.trim();
    const startMatch = /^.*\((\d+) minutes\)$/.exec(startText!);
    const minutesText = startMatch![1];
    const minutes = parseInt(minutesText, 10);
    movie.duration = moment.duration(minutes, "minutes");

    // Summary
    movie.summary = detailPage.querySelectorAll(".tvShow .para")[1].textContent!.trim();

    // Content rating
    movie.contentRating = detailPage.querySelector(".tvShow .ratingImg")!.textContent!.trim();

    // Year
    const tagsLine = detailPage.querySelector(".tvShow .ratingDesc > div:first-child")!.textContent!.trim();
    const tags = tagsLine.split(/,\s*/);
    const yearTag = tags.filter(tag => /\d{4}/.test(tag))[0];
    if (yearTag)
      movie.year = parseInt(yearTag, 10);
  }

  async addRatings(movie: Movie) {
    const googleSearchResult = await this.fetchHtml(`/search?q=${encodeURIComponent(`${movie.name} Movie ${movie.year || ''}`)}`);
    const ratingContainers = Array.from(googleSearchResult.querySelectorAll(".NY3LVe"));
    
    const imdbRatingContainer = ratingContainers.filter(c => c.querySelector(".wDgjf")!.textContent === "IMDb")[0];
    if (imdbRatingContainer) {
      const possibleRating = imdbRatingContainer.querySelector(".IZACzd")!.textContent;
      if (possibleRating)
        movie.imdbRating = possibleRating;
    }

    const googleRatingElement = googleSearchResult.querySelector(".srBp4.Vrkhme");
    if (googleRatingElement) {
      const childNodes = Array.from(googleRatingElement!.childNodes);
      const possibleRating = childNodes.filter(node => node.nodeType === Node.TEXT_NODE)[0].textContent;
      if (possibleRating) {
        const matches = /\d+%/.exec(possibleRating);
        movie.googleRating = matches![0]!;
      }
    }
  }

  componentWillUnmount() {
    this.abortController.abort();
  }

  render() {
    return (
      <div className="movie-list">
        {this.state.isLoading ? (
          <>Loading movies...</>
        ) : (
            <>
              <h1>Movie List for {this.props.region}</h1>
              <table>
                <thead>
                  <tr>
                    <th>Start</th>
                    <th>Movie</th>
                    <th>Year</th>
                    <th>IMDB</th>
                    <th>Google</th>
                    <th>Channel</th>
                  </tr>
                </thead>
                <tbody>
                  {this.state.movies.map(movie =>
                    <tr key={movie.channelId + movie.start + movie.name}>
                      <td>
                        {movie.start.format("hh:mm A")}
                        <br/>
                        {movie.duration.format("h[h] m[m]")}
                        <br/>
                        {movie.contentRating}
                      </td>
                      <td>
                        <a
                          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${movie.name} ${movie.year || ''} Movie Trailer`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {movie.name}
                        </a>
                        <br/>
                        {movie.summary}
                      </td>
                      <td>{movie.year}</td>
                      <td>{movie.imdbRating}</td>
                      <td>{movie.googleRating}</td>
                      <td>{movie.channelName}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </>
          )}
      </div>
    );
  }
}
