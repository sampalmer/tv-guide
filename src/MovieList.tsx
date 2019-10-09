import React from "react";
import { Movie } from "./Movie";
import { MovieRepository } from "./MovieRepository";

type Props = {
  region: string;
};

type State = {
  isLoading: boolean;
  movies: Movie[];
};

export class MovieList extends React.Component<Props, State> {
  private abortController: AbortController;

  constructor(props: Props) {
    super(props);

    this.state = {
      isLoading: true,
      movies: []
    };

    this.abortController = new AbortController();
  }

  async componentDidMount() {
    const movies = await new MovieRepository(this.props.region, this.abortController).fetchTodaysMovies();

    this.setState({
      isLoading: false,
      movies
    });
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
          )}
      </div>
    );
  }
}
