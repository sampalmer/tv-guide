import React from 'react';
import './App.css';
import { MovieList } from './MovieList';

const App: React.FC = () => {
  return (
    <div className="App">
      <header className="App-header">
        <MovieList region="sydney" />
      </header>
    </div>
  );
}

export default App;
