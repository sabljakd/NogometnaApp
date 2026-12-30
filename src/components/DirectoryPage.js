import React from 'react';
import Landing from './Landing';
import LandingNav from './LandingNav';
import Snowfall from './Snowfall';
import './LandingPage.css';
import './LandingPitch.css';
import './DirectoryPage.css';

// Samo izgled: teren i izbornik oko javnog popisa timova. Dohvat timova
// ostaje u komponenti Landing.
const DirectoryPage = () => (
  <div className="lp lp-directory">
    <Snowfall />
    <LandingNav />
    <main className="lp-wrap">
      <Landing />
    </main>
  </div>
);

export default DirectoryPage;
