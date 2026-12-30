import React from 'react';
import LandingNav from './LandingNav';
import Snowfall from './Snowfall';
import './LandingPitch.css';
import './ToolPage.css';

// Izbornik i snijeg za javne alate, igre i pravne stranice (.lp-tool).
const PublicPageNav = () => (
  <>
    <Snowfall />
    <LandingNav />
  </>
);

export default PublicPageNav;
