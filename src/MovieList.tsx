import React from "react";
import { Movie } from "./Movie";
import { MovieRepository } from "./MovieRepository";
import { Theme, withStyles } from "@material-ui/core/styles";
import List from "@material-ui/core/List";
import ListItem from "@material-ui/core/ListItem";
import ListItemText from "@material-ui/core/ListItemText";
import Typography from "@material-ui/core/Typography";
import Divider from "@material-ui/core/Divider";
import { WithStyles } from "@material-ui/styles/withStyles";
import ListItemAvatar from "@material-ui/core/ListItemAvatar";
import { ListItemSecondaryAction } from "@material-ui/core";
import LinearProgress from '@material-ui/core/LinearProgress';

interface Props extends WithStyles<typeof styles> {
  region: string;
};

type State = {
  movies?: Movie[];
  moviesLoaded: number;
};

const styles = (theme: Theme) => ({
  root: {
    width: '100%',
    backgroundColor: theme.palette.background.paper,
  },
  inline: {
    display: 'inline',
  },
});

class MovieList extends React.Component<Props, State> {
  private readonly abortController: AbortController;

  constructor(props: Props) {
    super(props);

    this.state = {
      movies: undefined,
      moviesLoaded: 0
    };

    this.abortController = new AbortController();
  }

  async componentDidMount() {
    const movieRepository = new MovieRepository(this.props.region, this.abortController);

    let movies: Movie[];
    try {
      movies = await movieRepository.fetchTodaysBaseMovies();
      this.setState({
        movies,
        moviesLoaded: 0
      });

      const fetchMovieDetails = movies.map(async movie => {
        await movieRepository.fetchAllDetails(movie);
        this.setState(state => ({
          moviesLoaded: state.moviesLoaded + 1
        }))
      });
      await Promise.all(fetchMovieDetails);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError")
        return; // The op was aborted, which means we're unmounting, so we can safely ignore
      else
        throw e;
    }
  }

  componentWillUnmount() {
    this.abortController.abort();
  }

  render() {
    const classes = this.props.classes;

    return (
      <div className="movie-list">
        {!this.state.movies || this.state.moviesLoaded < this.state.movies.length ? (
          <LinearProgress variant={this.state.movies ? "determinate" : "indeterminate"} value={this.state.movies ? this.state.moviesLoaded / this.state.movies.length * 100 : undefined} />
        ) : (
            <List className={classes.root}>
              {this.state.movies.map((movie, index) => (
                <React.Fragment key={movie.channelId + movie.start + movie.name}>
                  <ListItem
                    alignItems="flex-start"
                    button
                    component="a"
                    rel="noopener noreferrer"
                    target="_blank"
                    href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${movie.name} ${movie.year || ''} Movie Trailer`)}`}
                    >
                    <ListItemAvatar>
                      <>
                        {movie.start.format("hh:mm A")}
                      </>
                    </ListItemAvatar>
                    <ListItemText
                      primary={formatMoviePrimary(movie)}
                      secondary={
                        <React.Fragment>
                          <Typography
                            component="span"
                            variant="body2"
                            className={classes.inline}
                            color="textPrimary"
                          >
                            {movie.summary}
                          </Typography>
                          {` (${movie.channelName})`}
                        </React.Fragment>
                      }
                    />
                    <ListItemSecondaryAction>
                      {movie.imdbRating && `IMDb: ${movie.imdbRating}`}
                      <br />
                      {movie.googleRating && `Google: ${movie.googleRating}`}
                    </ListItemSecondaryAction>
                  </ListItem>
                  {index < this.state.movies!.length - 1 && (<Divider variant="inset" component="li" />)}
                </React.Fragment>
              ))}
            </List>

          )}
      </div>
    );
  }
}

export default withStyles(styles)(MovieList);

function formatMoviePrimary(movie: Movie) {
  let result = movie.name;

  const tags = [
    movie.year,
    movie.contentRating,
    movie.duration.format("h[h] m[m]"),    
  ];

  result += tags
    .filter(tag => tag)
    .map(tag => ` (${tag})`)
    .join(' ');

  return result;
}
