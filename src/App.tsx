import React from 'react';
import logo from './logo.svg';
import './App.css';
import { MovieList } from './MovieList';

const App: React.FC = () => {
  return (
    <div className="App">
      <header className="App-header">
        <img src={logo} className="App-logo" alt="logo" />
        <MovieList region="sydney" />
      </header>
    </div>
  );
}

export default App;
